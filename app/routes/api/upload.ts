import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";
import { checkRateLimit, getClientIp } from "../../lib/rateLimit.server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".pdf"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

function validateMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;

  // PDF (%PDF)
  if (ext === ".pdf") {
    return (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    );
  }

  // PNG (\x89PNG)
  if (ext === ".png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  // JPEG (FF D8 FF)
  if (ext === ".jpg" || ext === ".jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  // GIF (GIF8)
  if (ext === ".gif") {
    return (
      buffer[0] === 0x47 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x38
    );
  }

  // WebP (RIFF....WEBP)
  if (ext === ".webp") {
    return (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer.length >= 12 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    );
  }

  return false;
}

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
    const file = (formData.get("image") ||
      formData.get("file") ||
      formData.get("upload")) as File | null;

    if (!file || typeof file === "string" || file.size === 0) {
      return corsError("No file uploaded", 400, request, { success: 0 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return corsError(
        `File size exceeds maximum limit of 10MB (${(file.size / (1024 * 1024)).toFixed(1)}MB)`,
        400,
        request,
        { success: 0 }
      );
    }

    const rawExt = path.extname(file.name || "").toLowerCase();
    const mime = (file.type || "").toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(rawExt)) {
      return corsError(
        `File extension '${rawExt}' is not permitted. Allowed: ${Array.from(ALLOWED_EXTENSIONS).join(", ")}`,
        400,
        request,
        { success: 0 }
      );
    }

    if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
      return corsError(
        `MIME type '${mime}' is not permitted.`,
        400,
        request,
        { success: 0 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (!validateMagicBytes(buffer, rawExt)) {
      return corsError(
        "File signature does not match its declared extension.",
        400,
        request,
        { success: 0 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    // Cryptographically secure filename to prevent path traversal & collisions
    const randomHex = crypto.randomBytes(8).toString("hex");
    const safeName = `${Date.now()}-${randomHex}${rawExt}`;
    const targetPath = path.resolve(uploadDir, safeName);

    // Path traversal assertion
    if (!targetPath.startsWith(path.resolve(uploadDir))) {
      return corsError("Invalid file path resolution", 400, request, { success: 0 });
    }

    await fs.writeFile(targetPath, buffer);

    return corsResponse(
      {
        success: 1,
        file: {
          url: `/uploads/${safeName}`,
        },
      },
      { status: 200 },
      request
    );
  } catch (err: any) {
    console.error("Upload error:", err);
    return corsError("Failed to process upload", 500, request, { success: 0 });
  }
}
