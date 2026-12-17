import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { verifyAdminToken } from "../../lib/auth.server";
import { corsError, corsResponse, handleCorsPreflight, isOriginAllowed } from "../../lib/cors.server";
import { getFormResponseById } from "../../lib/db.server";
import { deliverSavedLead } from "../../lib/crmDispatch.server";
import { isGoogleLead, isWebsiteLead } from "../../lib/googleLeads.server";

export async function loader({ request }: LoaderFunctionArgs) {
  return handleCorsPreflight(request) || corsError("Method not allowed", 405, request);
}

export async function action({ request, params }: ActionFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;
  if (request.method !== "POST") return corsError("Method not allowed", 405, request);
  if (!isOriginAllowed(request.headers.get("origin"))) return corsError("Forbidden origin", 403, request);
  if (!verifyAdminToken(request).valid) return corsError("Unauthorized", 401, request);

  const id = Number(params.id);
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) return corsError("Invalid lead ID", 400, request);
  const body = await request.json().catch(() => null);
  const target = body?.target;
  if (target !== "website" && target !== "google" && target !== "email") return corsError("Invalid notification target", 400, request);
  if (body?.verifiedMissing !== true) return corsError("Verify that the selected notification was not received before retrying", 400, request);

  try {
    const lead = await getFormResponseById(id);
    if (!lead) return corsError("Lead not found", 404, request);
    const applicable = target === "email" || (target === "website" ? isWebsiteLead(lead.formName) : isGoogleLead(lead.formName, lead.data));
    if (!applicable) return corsError("This lead is not applicable to the selected notification destination", 400, request);
    const state = await deliverSavedLead(id, target, true);
    if (!state) return corsError("Delivery is already successful, skipped, or in progress", 409, request);
    return corsResponse({ success: state.status === "sent", state }, { status: 200 }, request);
  } catch (error) {
    console.error(JSON.stringify({ event: "crm.retry.internal_error", leadId: id, target, code: (error as { code?: string })?.code }));
    return corsError("Unable to complete retry. Check the destination before attempting again.", 500, request);
  }
}
