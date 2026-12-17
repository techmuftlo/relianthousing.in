import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getAllEvents, createEvent } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";
import { parseEventPayload } from "../../lib/multipart.server";
import { UploadValidationError } from "../../lib/upload.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  try {
    const data = await getAllEvents();
    return corsResponse({ success: true, data }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch events", 500, request);
  }
}

export async function action({ request }: ActionFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  if (request.method !== "POST") {
    return corsError("Method not allowed", 405, request);
  }

  const auth = verifyAdminToken(request);
  if (!auth.valid) {
    return corsError(auth.error || "Unauthorized", 401, request);
  }

  try {
    const data = await parseEventPayload(request, { isUpdate: false });
    const event = await createEvent(data);
    return corsResponse({ success: true, data: event }, { status: 201 }, request);
  } catch (err: any) {
    if (err instanceof UploadValidationError) {
      return corsError(err.message, err.status, request);
    }
    console.error("Create event error:", err);
    return corsError(err.message || "Failed to create event", 500, request);
  }
}
