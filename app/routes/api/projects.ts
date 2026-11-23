import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getAllProjects, createProject } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  try {
    const data = await getAllProjects();
    return corsResponse({ success: true, data }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch projects", 500, request);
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
    const contentType = request.headers.get("content-type") || "";
    let data: any = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      for (const [key, value] of formData.entries()) {
        if (typeof value === "string") {
          try {
            data[key] = JSON.parse(value);
          } catch {
            data[key] = value;
          }
        }
      }
    } else {
      data = await request.json();
    }

    const project = await createProject(data);
    return corsResponse({ success: true, data: project }, { status: 201 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to create project", 500, request);
  }
}
