import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getBlogBySlug, updateBlog, deleteBlog } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";
import { parseBlogPayload } from "../../lib/multipart.server";
import { UploadValidationError } from "../../lib/upload.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  try {
    const slug = params.slug || "";
    const blog = await getBlogBySlug(slug, true);
    if (!blog) {
      return corsError("Blog not found", 404, request);
    }
    return corsResponse({ success: true, data: blog }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch blog", 500, request);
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
      const data = await parseBlogPayload(request);
      const blog = await updateBlog(idOrSlug, data);
      if (!blog) {
        return corsError("Blog not found", 404, request);
      }
      return corsResponse({ success: true, data: blog }, { status: 200 }, request);
    } catch (err: any) {
      if (err instanceof UploadValidationError) {
        return corsError(err.message, err.status, request);
      }
      console.error("Update blog error:", err);
      return corsError(err.message || "Failed to update blog", 500, request);
    }
  }

  if (request.method === "DELETE") {
    const auth = verifyAdminToken(request);
    if (!auth.valid) {
      return corsError(auth.error || "Unauthorized", 401, request);
    }

    try {
      const ok = await deleteBlog(idOrSlug);
      return corsResponse({ success: ok }, { status: 200 }, request);
    } catch (err: any) {
      return corsError(err.message || "Failed to delete blog", 500, request);
    }
  }

  return corsError("Method not allowed", 405, request);
}
