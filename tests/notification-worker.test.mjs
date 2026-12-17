import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { createNotificationWorker } from "../app/lib/notificationWorker.ts";

async function until(predicate) {
  const deadline = Date.now() + 1500;
  while (!predicate()) {
    assert.ok(Date.now() < deadline, "worker did not complete within deadline");
    await sleep(5);
  }
}

test("waking the worker is synchronous, and a blocked CRM does not block email or Google CRM", async (t) => {
  const pending = { website: [1], google: [1], email: [1] };
  const delivered = [];
  let release;
  const slow = new Promise(resolve => { release = resolve; });
  const worker = createNotificationWorker({
    pollMs: 10,
    pendingIds: async target => pending[target].splice(0),
    deliver: async (id, target) => {
      if (target === "website") await slow;
      delivered.push(target);
    },
    onError: error => { throw error; },
  });
  t.after(() => { worker.stop(); release(); });
  assert.equal(worker.wake(), undefined);
  assert.deepEqual(delivered, []);
  await until(() => delivered.includes("email") && delivered.includes("google"));
  assert.ok(!delivered.includes("website"));
  release();
  await until(() => delivered.includes("website"));
});

test("worker discovers durable pending jobs on startup and drains bounded batches", async (t) => {
  const pending = { website: [1, 2, 3, 4, 5], google: [], email: [] };
  let running = 0;
  let maxRunning = 0;
  const seen = [];
  const worker = createNotificationWorker({
    batchSize: 2, pollMs: 10,
    pendingIds: async (target, limit) => pending[target].splice(0, limit),
    deliver: async id => {
      running++;
      maxRunning = Math.max(maxRunning, running);
      await sleep(10);
      seen.push(id);
      running--;
    },
    onError: error => { throw error; },
  });
  t.after(() => worker.stop());
  worker.wake();
  await until(() => seen.length === 5);
  assert.equal(maxRunning, 2);
  assert.deepEqual(seen.sort(), [1, 2, 3, 4, 5]);
});

test("a transient queue read error is logged and recovered on next poll", async (t) => {
  const seen = [];
  let shouldFail = true;
  let queued = true;
  const errors = [];
  const worker = createNotificationWorker({
    pollMs: 10,
    pendingIds: async target => {
      if (target !== "website") return [];
      if (shouldFail) { shouldFail = false; throw new Error("DB unavailable"); }
      if (!queued) return [];
      queued = false;
      return [3];
    },
    deliver: async id => { seen.push(id); },
    onError: (error, target) => { errors.push([error.message, target]); },
  });
  t.after(() => worker.stop());
  worker.wake();
  await until(() => seen.includes(3));
  assert.deepEqual(errors, [["DB unavailable", "website"]]);
});

test("multiple wakeups do not overlap the same destination loop", async (t) => {
  let running = 0;
  let max = 0;
  let scans = 0;
  const worker = createNotificationWorker({
    pollMs: 15,
    pendingIds: async target => {
      if (target !== "website") return [];
      running++;
      max = Math.max(max, running);
      scans++;
      await sleep(30);
      running--;
      return [];
    },
    deliver: async () => {},
    onError: error => { throw error; },
  });
  t.after(() => worker.stop());
  worker.wake();
  await until(() => running === 1);
  for (let i = 0; i < 10; i++) worker.wake();
  await until(() => scans >= 2);
  assert.equal(max, 1);
});
