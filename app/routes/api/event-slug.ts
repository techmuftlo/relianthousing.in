import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getEventBySlug, deleteEvent } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  try {
    const slug = params.slug || "";
    const event = await getEventBySlug(slug);
    if (!event) {
      return corsError("Event not found", 404, request);
    }
    return corsResponse({ success: true, data: event }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch event", 500, request);
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  const idOrSlug = params.slug || "";

  if (request.method === "DELETE") {
    const auth = verifyAdminToken(request);
    if (!auth.valid) {
      return corsError(auth.error || "Unauthorized", 401, request);
    }

    try {
      const ok = await deleteEvent(idOrSlug);
      return corsResponse({ success: ok }, { status: 200 }, request);
    } catch (err: any) {
      return corsError(err.message || "Failed to delete event", 500, request);
    }
  }

  return corsError("Method not allowed", 405, request);
}
