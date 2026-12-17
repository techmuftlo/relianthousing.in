import { getPendingNotificationIds } from "./db.server";
import { deliverSavedLead } from "./crmDispatch.server";
import { createNotificationWorker } from "./notificationWorker";

const worker = createNotificationWorker({
  pendingIds: getPendingNotificationIds,
  deliver: deliverSavedLead,
  onError(error, target, leadId) {
    const code = (error as { code?: unknown })?.code;
    console.error(JSON.stringify({
      event: "notification.worker.error",
      target,
      leadId,
      code: typeof code === "string" && /^[A-Z0-9_]{1,64}$/.test(code) ? code : "INTERNAL_ERROR",
    }));
  },
});

// On Node/Dokploy the server continues running after the HTTP response.
// Pending jobs are durable and scanned again after process restarts.
export function wakeNotificationWorker() {
  worker.wake();
}
