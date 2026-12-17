import crypto from "crypto";
import path from "path";

export type UploadKind = "image" | "pdf" | "image_or_pdf" | "resume";

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_PDF_SIZE = 50 * 1024 * 1024; // 50MB
export const MAX_RESUME_SIZE = 50 * 1024 * 1024; // 50MB

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const PDF_EXTENSIONS = new Set([".pdf"]);
const PDF_MIME_TYPES = new Set(["application/pdf"]);

const RESUME_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);
const RESUME_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export class UploadValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "UploadValidationError";
    this.status = status;
  }
}

export function isFileEntry(value: unknown): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as File).arrayBuffer === "function" &&
    typeof (value as File).size === "number"
  );
}

export function validateMagicBytes(buffer: Buffer, ext: string): boolean {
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

  // DOC (Compound File Binary / OLE: D0 CF 11 E0)
  if (ext === ".doc") {
    return (
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0
    );
  }

  // DOCX (ZIP archive / PK: 50 4B 03 04)
  if (ext === ".docx") {
    return (
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04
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

function getAllowedConfig(kind: UploadKind) {
  if (kind === "image") {
    return {
      extensions: IMAGE_EXTENSIONS,
      mimeTypes: IMAGE_MIME_TYPES,
      maxSize: MAX_IMAGE_SIZE,
    };
  }
  if (kind === "pdf") {
    return {
      extensions: PDF_EXTENSIONS,
      mimeTypes: PDF_MIME_TYPES,
      maxSize: MAX_PDF_SIZE,
    };
  }
  if (kind === "resume") {
    return {
      extensions: RESUME_EXTENSIONS,
      mimeTypes: RESUME_MIME_TYPES,
      maxSize: MAX_RESUME_SIZE,
    };
  }
  return {
    extensions: new Set([...IMAGE_EXTENSIONS, ...PDF_EXTENSIONS]),
    mimeTypes: new Set([...IMAGE_MIME_TYPES, ...PDF_MIME_TYPES]),
    maxSize: MAX_PDF_SIZE,
  };
}

function inferExtFromMime(mime: string): string {
  switch (mime) {
    case "image/jpeg":
    case "image/jpg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "image/gif":
      return ".gif";
    case "application/pdf":
      return ".pdf";
    case "application/msword":
      return ".doc";
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return ".docx";
    default:
      return "";
  }
}

function getContentTypeForExt(ext: string, fallbackMime?: string): string {
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".pdf":
      return "application/pdf";
    case ".doc":
      return "application/msword";
    case ".docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    default:
      return fallbackMime || "application/octet-stream";
  }
}

function sanitizeFolder(folder: string): string {
  return folder
    .split("/")
    .map((segment) => segment.replace(/[^a-zA-Z0-9_-]/g, ""))
    .filter(Boolean)
    .join("/");
}

function requireS3Config() {
  const region = (process.env.AWS_REGION || "").trim();
  const bucket = (process.env.AWS_BUCKET_NAME || "").trim();
  const accessKeyId = (
    process.env.AWS_ACCESS_KEYS ||
    process.env.AWS_ACCESS_KEY_ID ||
    ""
  ).trim();
  const secretAccessKey = (
    process.env.AWS_SECRET_KEYS ||
    process.env.AWS_SECRET_ACCESS_KEY ||
    ""
  ).trim();

  if (!region || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "S3 storage is not configured (missing AWS_REGION, AWS_BUCKET_NAME, AWS_ACCESS_KEYS, or AWS_SECRET_KEYS)"
    );
  }

  return { region, bucket, accessKeyId, secretAccessKey };
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data).digest();
}

function encodeS3Key(key: string): string {
  return key
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
}

async function putObjectToS3(options: {
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  key: string;
  buffer: Buffer;
  contentType: string;
  withAcl: boolean;
}): Promise<{ ok: boolean; status: number; body: string; url: string }> {
  const { region, bucket, accessKeyId, secretAccessKey, key, buffer, contentType, withAcl } = options;
  const host = `${bucket}.s3.${region}.amazonaws.com`;
  const encodedKey = encodeS3Key(key);
  const url = `https://${host}/${encodedKey}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(buffer);

  const headerEntries: Array<[string, string]> = [
    ["content-type", contentType],
    ["host", host],
    ...(withAcl ? ([["x-amz-acl", "public-read"]] as Array<[string, string]>) : []),
    ["x-amz-content-sha256", payloadHash],
    ["x-amz-date", amzDate],
  ];
  headerEntries.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalHeaders = headerEntries.map(([k, v]) => `${k}:${v}\n`).join("");
  const signedHeaders = headerEntries.map(([k]) => k).join(";");

  const canonicalRequest = [
    "PUT",
    `/${encodedKey}`,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = hmacSha256(kSigning, stringToSign).toString("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: authorization,
  };
  if (withAcl) {
    headers["x-amz-acl"] = "public-read";
  }

  const response = await fetch(url, {
    method: "PUT",
    headers,
    body: new Uint8Array(buffer),
  });

  const body = await response.text().catch(() => "");
  return { ok: response.ok, status: response.status, body, url };
}

async function uploadBufferToS3(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const cfg = requireS3Config();

  let res = await putObjectToS3({
    ...cfg,
    key,
    buffer,
    contentType,
    withAcl: true,
  });

  // Buckets with "Bucket owner enforced" or Block Public ACLs reject x-amz-acl headers
  if (
    !res.ok &&
    ((res.status === 400 && res.body.includes("AccessControlListNotSupported")) ||
      (res.status === 403 && res.body.includes("AccessDenied")))
  ) {
    res = await putObjectToS3({
      ...cfg,
      key,
      buffer,
      contentType,
      withAcl: false,
    });
  }

  if (!res.ok) {
    throw new Error(`S3 upload failed (${res.status}): ${res.body.slice(0, 300)}`);
  }

  return res.url;
}

export async function saveUploadedFile(
  file: File,
  options: { folder?: string; kind?: UploadKind } = {}
): Promise<string> {
  const kind = options.kind || "image_or_pdf";
  const folder = sanitizeFolder(options.folder || "");
  const { extensions, mimeTypes, maxSize } = getAllowedConfig(kind);

  if (!file || file.size === 0) {
    throw new UploadValidationError("No file uploaded", 400);
  }

  if (file.size > maxSize) {
    throw new UploadValidationError(
      `File size exceeds maximum limit of ${Math.round(maxSize / (1024 * 1024))}MB (${(
        file.size /
        (1024 * 1024)
      ).toFixed(1)}MB)`,
      400
    );
  }

  const mime = (file.type || "").toLowerCase();
  const rawExt = path.extname(file.name || "").toLowerCase() || inferExtFromMime(mime);

  if (!extensions.has(rawExt)) {
    throw new UploadValidationError(
      `File extension '${rawExt}' is not permitted. Allowed: ${Array.from(extensions).join(", ")}`,
      400
    );
  }

  if (mime && mime !== "application/octet-stream" && !mimeTypes.has(mime)) {
    throw new UploadValidationError(`MIME type '${mime}' is not permitted.`, 400);
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  if (!validateMagicBytes(buffer, rawExt)) {
    throw new UploadValidationError("File signature does not match its declared extension.", 400);
  }

  const randomHex = crypto.randomBytes(8).toString("hex");
  const safeName = `${Date.now()}-${randomHex}${rawExt}`;
  const contentType = getContentTypeForExt(rawExt, mime);
  const s3Key = folder ? `${folder}/${safeName}` : safeName;

  return uploadBufferToS3(s3Key, buffer, contentType);
}
