import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getBlogs, createBlog } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";
import { parseBlogPayload } from "../../lib/multipart.server";
import { UploadValidationError } from "../../lib/upload.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  try {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("page")) || 1;
    const limit = Number(url.searchParams.get("limit")) || 10;
    const search = url.searchParams.get("search") || "";
    const category = url.searchParams.get("category") || "";
    const tag = url.searchParams.get("tag") || "";
    const status = url.searchParams.get("status") || "";

    const result = await getBlogs({ page, limit, search, category, tag, status });
    return corsResponse(
      {
        success: true,
        page: result.page,
        totalPages: result.totalPages,
        totalBlogs: result.totalBlogs,
        data: result.data,
      },
      { status: 200 },
      request
    );
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch blogs", 500, request);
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
    const data = await parseBlogPayload(request);
    const blog = await createBlog(data);
    return corsResponse({ success: true, data: blog }, { status: 201 }, request);
  } catch (err: any) {
    if (err instanceof UploadValidationError) {
      return corsError(err.message, err.status, request);
    }
    console.error("Create blog error:", err);
    return corsError(err.message || "Failed to create blog", 500, request);
  }
}
