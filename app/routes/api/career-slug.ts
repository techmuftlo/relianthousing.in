import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getCareerBySlug, deleteCareer } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  try {
    const slug = params.slug || "";
    const career = await getCareerBySlug(slug);
    if (!career) {
      return corsError("Career not found", 404, request);
    }
    return corsResponse({ success: true, data: career }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch career", 500, request);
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
      const ok = await deleteCareer(idOrSlug);
      return corsResponse({ success: ok }, { status: 200 }, request);
    } catch (err: any) {
      return corsError(err.message || "Failed to delete career", 500, request);
    }
  }

  return corsError("Method not allowed", 405, request);
}
