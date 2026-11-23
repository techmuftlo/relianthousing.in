import type { LoaderFunctionArgs } from "react-router";
import { getCareerById } from "../../lib/db.server";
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
    const career = await getCareerById(id);
    if (!career) {
      return corsError("Career not found", 404, request);
    }
    return corsResponse({ success: true, data: career }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch career", 500, request);
  }
}
