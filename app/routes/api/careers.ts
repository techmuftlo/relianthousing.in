import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getAllCareers, createCareer } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  try {
    const data = await getAllCareers();
    return corsResponse({ success: true, count: data.length, data }, { status: 200 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch careers", 500, request);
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
    const data = await request.json();
    const career = await createCareer(data);
    return corsResponse({ success: true, data: career }, { status: 201 }, request);
  } catch (err: any) {
    return corsError(err.message || "Failed to create career", 500, request);
  }
}
