import { randomUUID } from "node:crypto";
import { claimCrmDelivery, finishCrmDelivery } from "./db.server";
import { dispatchCrmWebhook, isGoogleLead, isWebsiteLead } from "./googleLeads.server";
import { sendFormMail } from "./sendFormMail.server";
import type { CrmDelivery, NotificationTarget, CrmDeliveryState } from "./crmDelivery";

export function initialCrmDelivery(formName: string, data: Record<string, any>): CrmDelivery {
  const updatedAt = new Date().toISOString();
  return {
    website: { status: isWebsiteLead(formName) ? "pending" : "skipped", attempts: 0, updatedAt },
    google: { status: isGoogleLead(formName, data) ? "pending" : "skipped", attempts: 0, updatedAt },
    email: { status: "pending", attempts: 0, updatedAt },
  };
}

export async function deliverSavedLead(id: number, target: NotificationTarget, verifiedMissing = false) {
  const dispatchId = randomUUID();
  const lead = await claimCrmDelivery(id, target, dispatchId, verifiedMissing);
  if (!lead) return null;
  const previousAttempts = lead.crmDelivery[target]?.attempts || 0;
  const result = target === "email"
    ? await deliverEmail(lead.formName, lead.data, id, dispatchId, previousAttempts)
    : await dispatchCrmWebhook(target, lead.formName, lead.data, id, dispatchId, previousAttempts);
  try {
    await finishCrmDelivery(id, target, dispatchId, result);
  } catch (error) {
    // Delivery may have succeeded even if its database update failed.
    console.error(JSON.stringify({ event: "crm.delivery.persistence_failed", leadId: id, target, dispatchId, deliveryStatus: result.status, code: (error as { code?: string })?.code }));
    throw error;
  }
  return result;
}


async function deliverEmail(formName: string, data: Record<string, any>, leadId: number, dispatchId: string, previousAttempts: number): Promise<CrmDeliveryState> {
  const started = Date.now();
  const context = { leadId, dispatchId, target: "email", attempt: previousAttempts + 1 };
  console.log(JSON.stringify({ event: "notification.email.started", ...context }));
  const state = () => ({ attempts: previousAttempts + 1, dispatchId, updatedAt: new Date().toISOString(), durationMs: Date.now() - started });
  try {
    await sendFormMail(formName, data);
    const result: CrmDeliveryState = { status: "sent", ...state() };
    console.log(JSON.stringify({ event: "notification.email.delivered", ...context, ...result }));
    return result;
  } catch (error) {
    const rawCode = (error as { code?: unknown })?.code;
    const code = typeof rawCode === "string" && /^[A-Z0-9_]{1,64}$/.test(rawCode) ? rawCode : "SMTP_FAILED";
    const rawResponse = (error as { responseCode?: unknown })?.responseCode;
    const smtpResponseCode = typeof rawResponse === "number" ? rawResponse : undefined;
    const definitelyFailed = ["SMTP_NOT_CONFIGURED", "SMTP_VENDOR_NOT_CONFIGURED", "EAUTH", "EENVELOPE", "EDNS"].includes(code);
    const result: CrmDeliveryState = {
      status: definitelyFailed ? "failed" : "uncertain",
      code,
      detail: definitelyFailed ? "SMTP configuration, authentication, or envelope error." : "Email delivery could not be confirmed; check email before retrying.",
      ...state(),
    };
    // Log only structured diagnostics, not addresses, message contents or credentials.
    console.error(JSON.stringify({ event: "notification.email.failed", ...context, ...result, smtpResponseCode }));
    return result;
  }
}
