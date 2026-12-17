import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getProjectBySlug, updateProject, deleteProject } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";
import { parseProjectPayload } from "../../lib/multipart.server";
import { UploadValidationError } from "../../lib/upload.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  try {
    const slug = params.slug || "";
    const project = await getProjectBySlug(slug);
    if (!project) {
      return corsError("Project not found", 404, request);
    }
    return corsResponse({ success: true, data: project }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch project", 500, request);
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  const idOrSlug = params.slug || "";

  if (request.method === "PUT") {
    const auth = verifyAdminToken(request);
    if (!auth.valid) {
      return corsError(auth.error || "Unauthorized", 401, request);
    }

    try {
      const data = await parseProjectPayload(request);
      const project = await updateProject(idOrSlug, data);
      if (!project) {
        return corsError("Project not found", 404, request);
      }
      return corsResponse({ success: true, data: project }, { status: 200 }, request);
    } catch (err: any) {
      if (err instanceof UploadValidationError) {
        return corsError(err.message, err.status, request);
      }
      console.error("Update project error:", err);
      return corsError(err.message || "Failed to update project", 500, request);
    }
  }

  if (request.method === "DELETE") {
    const auth = verifyAdminToken(request);
    if (!auth.valid) {
      return corsError(auth.error || "Unauthorized", 401, request);
    }

    try {
      const ok = await deleteProject(idOrSlug);
      return corsResponse({ success: ok }, { status: 200 }, request);
    } catch (err: any) {
      return corsError(err.message || "Failed to delete project", 500, request);
    }
  }

  return corsError("Method not allowed", 405, request);
}
