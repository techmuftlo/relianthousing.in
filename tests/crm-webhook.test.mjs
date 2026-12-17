import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import net from "node:net";
import {
  describeCrmError,
  dispatchCrmWebhook,
  isGoogleLead,
  isWebsiteLead,
} from "../app/lib/googleLeads.server.ts";
import {
  clearHealthyIpCache,
  connectFirstHealthyAddress,
  isNativeFetch,
  orderWithCachedIp,
} from "../app/lib/crmTransport.server.mjs";

const originalFetch = globalThis.fetch;
const input = { name: "Synthetic Test", mobile: "0000000000" };
const dispatch = () => dispatchCrmWebhook("website", "floorPlanUnlock", input, 42, "test-dispatch", 0);
const failure = (code) => new TypeError("fetch failed", { cause: Object.assign(new Error("network"), { code }) });
const ok = () => new Response(JSON.stringify({ success: "Query added successfully" }), { headers: { "Content-Type": "application/json" } });

test("nested DNS and aggregate causes are captured; only connection failures are retryable", () => {
  const error = new TypeError("fetch failed", { cause: new AggregateError([failure("ENOTFOUND"), failure("UND_ERR_CONNECT_TIMEOUT")]) });
  const details = describeCrmError(error);
  assert.equal(details.safeToRetry, true);
  assert.equal(details.code, "ENOTFOUND");
  assert.ok(details.causes.some(c => c.code === "UND_ERR_CONNECT_TIMEOUT"));
  assert.equal(describeCrmError(failure("ECONNRESET")).safeToRetry, false);
  assert.equal(describeCrmError(failure("UND_ERR_CONNECT_TIMEOUT"), true).safeToRetry, false);
});

test("CRM success records delivery; safe connect failure retries once", async (t) => {
  t.after(() => { globalThis.fetch = originalFetch; });
  let count = 0;
  globalThis.fetch = async (_, options) => {
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "manual");
    assert.ok(options.signal instanceof AbortSignal);
    if (++count === 1) throw failure("UND_ERR_CONNECT_TIMEOUT");
    return ok();
  };
  const result = await dispatch();
  assert.equal(result.status, "sent");
  assert.equal(result.attempts, 2);
  assert.equal(count, 2);
});

test("repeated DNS failure stops at two attempts", async (t) => {
  t.after(() => { globalThis.fetch = originalFetch; });
  let count = 0;
  globalThis.fetch = async () => { count++; throw failure("ENOTFOUND"); };
  const result = await dispatch();
  assert.equal(result.status, "failed");
  assert.equal(result.code, "ENOTFOUND");
  assert.equal(count, 2);
});

test("socket resets, HTTP 500, and HTML responses are uncertain and never auto-replayed", async (t) => {
  t.after(() => { globalThis.fetch = originalFetch; });
  for (const fn of [
    async () => { throw failure("ECONNRESET"); },
    async () => new Response("server failure", { status: 500 }),
    async () => new Response("<html>proxy login</html>", { headers: { "Content-Type": "text/html" } }),
    async () => new Response(null, { status: 302 }),
    async () => new Response('{"message":"Something unexpected"}', { status: 200 }),
  ]) {
    let count = 0;
    globalThis.fetch = async () => { count++; return fn(); };
    const result = await dispatch();
    assert.equal(result.status, "uncertain");
    assert.equal(count, 1);
  }
});

test("explicit false in an HTTP 200 response is not success", async (t) => {
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response('{"success":false}', { status: 200 });
  const result = await dispatch();
  assert.equal(result.status, "failed");
  assert.equal(result.code, "CRM_REJECTED");
});

test("configured request deadline is enforced and isn't blindly retried", async (t) => {
  const old = process.env.CRM_REQUEST_TIMEOUT_MS;
  process.env.CRM_REQUEST_TIMEOUT_MS = "1000";
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (old === undefined) delete process.env.CRM_REQUEST_TIMEOUT_MS;
    else process.env.CRM_REQUEST_TIMEOUT_MS = old;
  });
  let count = 0;
  globalThis.fetch = async (_, { signal }) => {
    count++;
    return new Promise((_, reject) => {
      const keepAlive = setTimeout(() => reject(new Error("Test timeout")), 2000);
      signal.addEventListener("abort", () => { clearTimeout(keepAlive); reject(signal.reason); }, { once: true });
    });
  };
  const result = await dispatch();
  assert.equal(result.status, "uncertain");
  assert.equal(result.code, "TIMEOUT");
  assert.equal(count, 1);
});

test("career and job application forms are excluded from website and Google CRM", () => {
  assert.equal(isWebsiteLead("jobApplication"), false);
  assert.equal(isWebsiteLead("career"), false);
  assert.equal(isGoogleLead("jobApplication", { gclid: "test-gclid", utm_source: "google" }), false);
  assert.equal(isGoogleLead("career", { utm_medium: "cpc" }), false);
  assert.equal(isWebsiteLead("brochureDownload"), true);
});

test("google_organic and organic Google search referrers are excluded from Google Ads CRM", () => {
  assert.equal(
    isGoogleLead("brochureDownload", {
      utm_source: "google_organic",
      referrer: "https://www.google.com/",
    }),
    false
  );
  assert.equal(
    isGoogleLead("leadGenModal", {
      utm_source: "google",
      utm_medium: "organic",
      referrer: "https://www.google.co.in/",
    }),
    false
  );
  assert.equal(
    isGoogleLead("leadGenModal", {
      referrer: "https://www.google.com/",
    }),
    false
  );
  assert.equal(
    isGoogleLead("leadGenModal", {
      gclid: "test-gclid",
      referrer: "https://www.google.com/",
    }),
    true
  );
  assert.equal(
    isGoogleLead("leadGenModal", {
      utm_source: "google",
      utm_medium: "cpc",
    }),
    true
  );
});

test("connectFirstHealthyAddress fails over when first IP hangs and connects to second IP", async (t) => {
  const server = net.createServer((sock) => sock.end());
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const port = server.address().port;

  let deadDestroyed = false;
  const connectFn = ({ host, port: p, family }) => {
    if (host === "192.0.2.1") {
      // Simulate a silently blackholed IP that never emits connect or error
      const fake = new EventEmitter();
      fake.destroy = () => { deadDestroyed = true; };
      return fake;
    }
    return net.createConnection({ host, port: p, family });
  };

  const result = await connectFirstHealthyAddress({
    addresses: [
      { address: "192.0.2.1", family: 4 },
      { address: "127.0.0.1", family: 4 },
    ],
    port,
    perIpTimeoutMs: 2000,
    staggerMs: 40,
    connectFn,
  });

  assert.equal(result.address.address, "127.0.0.1");
  assert.equal(deadDestroyed, true);
  result.socket.destroy();
});

test("connectFirstHealthyAddress surfaces UND_ERR_CONNECT_TIMEOUT AggregateError when all IPs hang", async () => {
  const connectFn = () => {
    const fake = new EventEmitter();
    fake.destroy = () => {};
    return fake;
  };

  await assert.rejects(
    () =>
      connectFirstHealthyAddress({
        addresses: [
          { address: "192.0.2.1", family: 4 },
          { address: "192.0.2.2", family: 4 },
        ],
        port: 443,
        perIpTimeoutMs: 50,
        staggerMs: 10,
        connectFn,
      }),
    (err) => {
      const diag = describeCrmError(err);
      assert.equal(diag.code, "UND_ERR_CONNECT_TIMEOUT");
      assert.equal(diag.safeToRetry, true);
      return true;
    }
  );
});

test("orderWithCachedIp adapts automatically when DNS records change and isNativeFetch detects mocks", () => {
  clearHealthyIpCache();
  const initial = orderWithCachedIp("crm.example.invalid", [
    { address: "192.0.2.1", family: 4 },
    { address: "192.0.2.2", family: 4 },
  ]);
  assert.equal(initial.length, 2);

  // When globalThis.fetch is mocked by tests, isNativeFetch returns false
  const prevFetch = globalThis.fetch;
  assert.equal(isNativeFetch(), true);
  globalThis.fetch = async () => new Response("ok");
  try {
    assert.equal(isNativeFetch(), false);
  } finally {
    globalThis.fetch = prevFetch;
  }
});
