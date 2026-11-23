import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { createFormResponse } from "../../lib/db.server";
import { sendFormMail } from "../../lib/sendFormMail.server";
import {
  sendWebsiteLeadToCRM,
  sendGoogleLeadIfApplicable,
} from "../../lib/googleLeads.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { checkRateLimit, getClientIp } from "../../lib/rateLimit.server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const MAX_RESUME_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_RESUME_EXTS = new Set([".pdf", ".doc", ".docx"]);
const ALLOWED_RESUME_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
]);

function validateResumeMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;
  // PDF (%PDF)
  if (ext === ".pdf") {
    return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
  }
  // DOC (Compound File Binary / OLE: D0 CF 11 E0)
  if (ext === ".doc") {
    return buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0;
  }
  // DOCX (ZIP archive / PK: 50 4B 03 04)
  if (ext === ".docx") {
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  return true;
}

function sanitizeValue(val: any): any {
  if (typeof val === "string") {
    return val
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/on\w+\s*=/gi, "")
      .slice(0, 3000)
      .trim();
  }
  if (Array.isArray(val)) {
    return val.slice(0, 100).map(sanitizeValue);
  }
  if (val && typeof val === "object") {
    const clean: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.length > 100) continue;
      clean[k] = sanitizeValue(v);
    }
    return clean;
  }
  return val;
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
    return corsError("Method not allowed", 405, request);
  }

  const clientIp = getClientIp(request);
  // Rate limit: max 15 submissions per 10 minutes per IP
  const rate = checkRateLimit(`form:${clientIp}`, 15, 10 * 60 * 1000);
  if (rate.limited) {
    return corsError(
      `Submission limit reached. Please wait ${rate.resetSeconds}s before submitting again.`,
      429,
      request
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let formName = "";
    let data: any = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      formName = (formData.get("formName") as string) || "General Enquiry";

      const dataField = formData.get("data");
      if (typeof dataField === "string") {
        try {
          data = JSON.parse(dataField);
        } catch {
          data = {};
        }
      }

      // Handle resume file upload safely
      const resumeFile = formData.get("resume") as File | null;
      if (resumeFile && typeof resumeFile !== "string" && resumeFile.size > 0) {
        if (resumeFile.size > MAX_RESUME_SIZE) {
          return corsError("Resume file size must not exceed 5MB", 400, request);
        }

        const rawExt = path.extname(resumeFile.name || "").toLowerCase();
        const mime = (resumeFile.type || "").toLowerCase();

        if (!ALLOWED_RESUME_EXTS.has(rawExt)) {
          return corsError(
            `Resume extension '${rawExt}' is not permitted. Allowed: .pdf, .doc, .docx`,
            400,
            request
          );
        }

        if (mime && !ALLOWED_RESUME_MIMES.has(mime)) {
          return corsError("Invalid file type for resume", 400, request);
        }

        const bytes = await resumeFile.arrayBuffer();
        const buffer = Buffer.from(bytes);

        if (!validateResumeMagicBytes(buffer, rawExt)) {
          return corsError("Invalid resume file signature", 400, request);
        }

        const uploadDir = path.join(process.cwd(), "public", "uploads", "forms");
        await fs.mkdir(uploadDir, { recursive: true });

        const randomHex = crypto.randomBytes(8).toString("hex");
        const safeFileName = `${Date.now()}-${randomHex}${rawExt}`;
        const targetPath = path.resolve(uploadDir, safeFileName);

        if (!targetPath.startsWith(path.resolve(uploadDir))) {
          return corsError("Invalid file path resolution", 400, request);
        }

        await fs.writeFile(targetPath, buffer);
        data.resume = `/uploads/forms/${safeFileName}`;
      }
    } else {
      const body = await request.json().catch(() => ({}));
      formName = body.formName || "General Enquiry";
      data = body.data || body;
    }

    // Sanitize input payload
    data = sanitizeValue(data);
    formName = String(formName).slice(0, 100).trim();

    // Validate phone number length (max 15 characters, at least 7 digits)
    const rawPhone =
      data.phone ||
      data.mobile ||
      data.PHONE ||
      data.Phone ||
      data.MOBILE;

    if (rawPhone) {
      const cleanPhone = String(rawPhone).replace(/\D/g, "");
      if (cleanPhone.length > 15) {
        return corsError("Phone number cannot exceed 15 digits", 400, request);
      }
    }

    // Attach submission timestamps if not present
    const now = new Date();
    if (!data.submittedAt) data.submittedAt = now.toISOString();
    if (!data.submissionDate) {
      data.submissionDate = now.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
      });
    }
    if (!data.submissionTime) {
      data.submissionTime = now.toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
      });
    }

    // Save into PostgreSQL
    const response = await createFormResponse(formName, data);

    // Asynchronous CRM, Google Leads, and Email forwarding (non-blocking)
    Promise.allSettled([
      sendWebsiteLeadToCRM(formName, data),
      sendGoogleLeadIfApplicable(formName, data),
      sendFormMail(formName, data),
    ]).catch((e) => console.error("Notification dispatch error:", e));

    return corsResponse(
      {
        success: true,
        message: "Form submitted successfully",
        response,
      },
      { status: 201 },
      request
    );
  } catch (err: any) {
    console.error("Form submission error:", err);
    return corsError("Failed to submit form. Please try again.", 500, request);
  }
}
