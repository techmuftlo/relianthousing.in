import type { LoaderFunctionArgs } from "react-router";
import { getFormResponses } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  const auth = verifyAdminToken(request);
  if (!auth.valid) {
    return corsError(auth.error || "Unauthorized", 401, request);
  }

  try {
    const url = new URL(request.url);
    const formName = url.searchParams.get("formName") || undefined;
    const responses = await getFormResponses(formName);
    return corsResponse(
      {
        success: true,
        count: responses.length,
        data: responses,
      },
      { status: 200 },
      request
    );
  } catch (err: any) {
    return corsError(err.message || "Failed to fetch form responses", 500, request);
  }
}
