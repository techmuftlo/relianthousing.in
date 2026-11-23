import type { LoaderFunctionArgs } from "react-router";
import { getEventById } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  const auth = verifyAdminToken(request);
  if (!auth.valid) {
    return corsError(auth.error || "Unauthorized", 401, request);
  }

  try {
    const id = params.id || "";
    const event = await getEventById(id);
    if (!event) {
      return corsError("Event not found", 404, request);
    }
    return corsResponse({ success: true, data: event }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch event", 500, request);
  }
}
