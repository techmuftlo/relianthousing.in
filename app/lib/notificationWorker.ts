import type { NotificationTarget } from "./crmDelivery";

const targets: NotificationTarget[] = ["website", "google", "email"];

interface WorkerOptions {
  pendingIds: (target: NotificationTarget, limit: number) => Promise<number[]>;
  deliver: (id: number, target: NotificationTarget) => Promise<unknown>;
  onError: (error: unknown, target: NotificationTarget, id?: number) => void;
  pollMs?: number;
  batchSize?: number;
}

// Each destination has its own bounded loop, so even a stalled CRM cannot hold up email.
export function createNotificationWorker(options: WorkerOptions) {
  const pollMs = options.pollMs ?? 2000;
  const batchSize = options.batchSize ?? 3;
  let stopped = true;
  const loops = new Map(targets.map(target => [target, { timer: undefined as ReturnType<typeof setTimeout> | undefined, running: false }]));

  function schedule(target: NotificationTarget, delay: number) {
    const loop = loops.get(target)!;
    if (stopped || loop.running) return;
    if (loop.timer) clearTimeout(loop.timer);
    loop.timer = setTimeout(() => {
      loop.timer = undefined;
      void drain(target);
    }, delay);
    loop.timer.unref?.();
  }

  async function drain(target: NotificationTarget) {
    const loop = loops.get(target)!;
    if (stopped || loop.running) return;
    loop.running = true;
    let delay = pollMs;
    try {
      const ids = await options.pendingIds(target, batchSize);
      const results = await Promise.allSettled(ids.map(async id => options.deliver(id, target)));
      results.forEach((result, i) => {
        if (result.status === "rejected") options.onError(result.reason, target, ids[i]);
      });
      // Drain a full backlog promptly, but back off on database/dispatch errors.
      if (ids.length === batchSize && results.every(result => result.status === "fulfilled")) delay = 0;
    } catch (error) {
      options.onError(error, target);
    } finally {
      loop.running = false;
      schedule(target, delay);
    }
  }

  return {
    wake() {
      stopped = false;
      targets.forEach(target => schedule(target, 0));
    },
    stop() {
      stopped = true;
      loops.forEach(loop => {
        if (loop.timer) clearTimeout(loop.timer);
        loop.timer = undefined;
      });
    },
  };
}
