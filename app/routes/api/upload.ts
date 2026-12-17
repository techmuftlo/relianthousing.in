import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";
import { checkRateLimit, getClientIp } from "../../lib/rateLimit.server";
import { isFileEntry, saveUploadedFile, UploadValidationError } from "../../lib/upload.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;
  return corsError("Method not allowed", 405, request);
}

export async function action({ request }: ActionFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  if (request.method !== "POST") {
    return corsError("Method not allowed", 405, request, { success: 0 });
  }

  const auth = verifyAdminToken(request);
  if (!auth.valid) {
    return corsError(auth.error || "Unauthorized", 401, request, { success: 0 });
  }

  const clientIp = getClientIp(request);
  const rate = checkRateLimit(`upload:${clientIp}`, 30, 10 * 60 * 1000);
  if (rate.limited) {
    return corsError(
      `Upload rate limit exceeded. Try again in ${rate.resetSeconds}s`,
      429,
      request,
      { success: 0 }
    );
  }

  try {
    const formData = await request.formData();
    const rawFile =
      formData.get("image") || formData.get("file") || formData.get("upload");

    if (!isFileEntry(rawFile) || rawFile.size === 0) {
      return corsError("No file uploaded", 400, request, { success: 0 });
    }

    const url = await saveUploadedFile(rawFile, {
      folder: "blogs/images",
      kind: "image_or_pdf",
    });

    return corsResponse(
      {
        success: 1,
        file: {
          url,
        },
      },
      { status: 200 },
      request
    );
  } catch (err: any) {
    if (err instanceof UploadValidationError) {
      return corsError(err.message, err.status, request, { success: 0 });
    }
    console.error("Upload error:", err);
    return corsError("Failed to process upload", 500, request, { success: 0 });
  }
}
