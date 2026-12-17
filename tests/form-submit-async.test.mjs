// Run against the production SSR build. All external services are mocked.
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import pg from "pg";
import nodemailer from "nodemailer";

async function until(predicate) {
  const deadline = Date.now() + 2000;
  while (!predicate()) {
    assert.ok(Date.now() < deadline, "condition did not become true");
    await sleep(5);
  }
}

test("vendor form waits for durable insert, returns 201 before slow CRM/mail, then records both outcomes", async () => {
  process.env.RECAPTCHA_SECRET_KEY = "synthetic-test-secret";
  process.env.SMTP_USER = "synthetic@example.invalid";
  process.env.SMTP_PASS = "synthetic";
  process.env.VENDOR_NOTIFICATION_EMAIL = "vendor@example.invalid";
  process.env.WEBSITE_CRM_WEBHOOK_URL = "https://example.invalid/crm";
  delete process.env.NOTIFICATION_WORKER_ENABLED;

  let insertStarted = false;
  let releaseInsert;
  const insertGate = new Promise(resolve => { releaseInsert = resolve; });
  let releaseCrm, releaseEmail;
  const crmGate = new Promise(resolve => { releaseCrm = resolve; });
  const emailGate = new Promise(resolve => { releaseEmail = resolve; });
  let crmStarted = false, emailStarted = false, failInsert = false;
  let row;

  globalThis.fetch = async url => {
    if (String(url).includes("/recaptcha/api/siteverify")) {
      return new Response(JSON.stringify({ success: true, score: 0.9, action: "registration" }));
    }
    assert.equal(String(url), "https://example.invalid/crm");
    crmStarted = true;
    await crmGate;
    return new Response(JSON.stringify({ success: "Query added successfully" }));
  };
  nodemailer.createTransport = () => ({
    async sendMail() {
      emailStarted = true;
      await emailGate;
      return { accepted: ["vendor@example.invalid"], messageId: "synthetic" };
    },
  });
  pg.Pool.prototype.query = async function (sql, params = []) {
    if (sql.includes("CREATE TABLE IF NOT EXISTS")) return { rows: [] };
    if (sql.includes("INSERT INTO form_responses")) {
      insertStarted = true;
      await insertGate;
      if (failInsert) throw new Error("Synthetic DB failure");
      row = { id: 1, form_name: params[0], data: JSON.parse(params[1]), crm_delivery: JSON.parse(params[2]), created_at: new Date() };
      return { rows: [structuredClone(row)] };
    }
    if (sql.includes("SELECT id FROM form_responses")) {
      const target = Object.keys(JSON.parse(params[0]))[0];
      return { rows: row?.crm_delivery[target]?.status === "pending" ? [{ id: 1 }] : [] };
    }
    if (sql.includes("jsonb_build_object")) {
      const [, target, dispatchId] = params;
      if (row?.crm_delivery[target]?.status !== "pending") return { rows: [] };
      row.crm_delivery[target] = { status: "sending", attempts: 0, dispatchId, updatedAt: new Date().toISOString() };
      return { rows: [structuredClone(row)] };
    }
    if (sql.includes("SET crm_delivery = jsonb_set")) {
      const [, target, dispatchId, json] = params;
      assert.equal(row.crm_delivery[target].dispatchId, dispatchId);
      row.crm_delivery[target] = JSON.parse(json);
      return { rowCount: 1, rows: [{ id: 1 }] };
    }
    throw new Error("Unexpected SQL in test");
  };

  const { routes } = await import("../build/server/index.js");
  const action = routes["routes/api/form-submit"].module.action;
  const request = () => new Request("http://localhost/api/forms/submit", {
    method: "POST",
    headers: { "content-type": "application/json", "x-recaptcha-token": "synthetic" },
    body: JSON.stringify({ formName: "vendor-registration", data: { firstName: "Synthetic", phone: "0000000000" } }),
  });
  let completed = false;
  const resultPromise = action({ request: request() }).then(result => { completed = true; return result; });
  await until(() => insertStarted);
  assert.equal(completed, false, "must wait until lead is saved");
  releaseInsert();
  await until(() => completed);
  const result = await resultPromise;
  assert.equal(result.status, 201);
  assert.deepEqual((await result.json()).notifications, { websiteCRM: "pending", googleCRM: "skipped", email: "pending" });
  assert.ok(row);
  await until(() => crmStarted && emailStarted);
  assert.equal(row.crm_delivery.website.status, "sending");
  assert.equal(row.crm_delivery.email.status, "sending");
  releaseCrm();
  releaseEmail();
  await until(() => row.crm_delivery.website.status === "sent" && row.crm_delivery.email.status === "sent");

  failInsert = true;
  const failed = await action({ request: request() });
  assert.equal(failed.status, 500, "database failure must not show success");
});
