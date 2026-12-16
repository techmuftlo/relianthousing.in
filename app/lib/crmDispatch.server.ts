import { randomUUID } from "node:crypto";
import { claimCrmDelivery, finishCrmDelivery } from "./db.server";
import { dispatchCrmWebhook, isGoogleLead, isWebsiteLead } from "./googleLeads.server";
import type { CrmDelivery, CrmTarget } from "./crmDelivery";

export function initialCrmDelivery(formName: string, data: Record<string, any>): CrmDelivery {
  const updatedAt = new Date().toISOString();
  return {
    website: { status: isWebsiteLead(formName) ? "pending" : "skipped", attempts: 0, updatedAt },
    google: { status: isGoogleLead(formName, data) ? "pending" : "skipped", attempts: 0, updatedAt },
  };
}

export async function deliverSavedLead(id: number, target: CrmTarget, verifiedMissing = false) {
  const dispatchId = randomUUID();
  const lead = await claimCrmDelivery(id, target, dispatchId, verifiedMissing);
  if (!lead) return null;
  const previousAttempts = lead.crmDelivery[target]?.attempts || 0;
  const result = await dispatchCrmWebhook(target, lead.formName, lead.data, id, dispatchId, previousAttempts);
  try {
    await finishCrmDelivery(id, target, dispatchId, result);
  } catch (error) {
    // Delivery may have succeeded even if its database update failed.
    console.error(JSON.stringify({ event: "crm.delivery.persistence_failed", leadId: id, target, dispatchId, deliveryStatus: result.status, code: (error as { code?: string })?.code }));
    throw error;
  }
  return result;
}
