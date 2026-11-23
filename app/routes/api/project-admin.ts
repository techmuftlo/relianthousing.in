import type { LoaderFunctionArgs } from "react-router";
import { getProjectById } from "../../lib/db.server";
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
    const project = await getProjectById(id);
    if (!project) {
      return corsError("Project not found", 404, request);
    }
    return corsResponse({ success: true, data: project }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch project", 500, request);
  }
}
