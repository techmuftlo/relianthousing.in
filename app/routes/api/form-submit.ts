import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { createFormResponse } from "../../lib/db.server";
import { sendFormMail } from "../../lib/sendFormMail.server";
import {
  isGoogleLead,
  isWebsiteLead,
} from "../../lib/googleLeads.server";
import { initialCrmDelivery, deliverSavedLead } from "../../lib/crmDispatch.server";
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

async function verifyRecaptcha(
  secret: string,
  token: string | null | undefined,
  remoteIp?: string
): Promise<boolean> {
  if (!secret || !token) {
    console.warn("reCAPTCHA check skipped/failed: missing secret or token", {
      hasSecret: Boolean(secret),
      hasToken: Boolean(token),
    });
    return false;
  }

  try {
    const params: Record<string, string> = { secret, response: token };
    if (remoteIp && remoteIp !== "127.0.0.1") {
      params.remoteip = remoteIp;
    }
    const body = new URLSearchParams(params);
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.error("reCAPTCHA siteverify HTTP error:", response.status);
      return false;
    }

    const result = (await response.json()) as {
      success?: boolean;
      score?: number;
      action?: string;
      hostname?: string;
      "error-codes"?: string[];
    };

    const validAction =
      !result.action || /^[a-z][a-z0-9_]{0,49}$/i.test(result.action);
    const validScore =
      typeof result.score !== "number" || result.score >= 0.5;

    if (!result.success || !validScore || !validAction) {
      console.warn("reCAPTCHA verification rejected:", {
        success: result.success,
        score: result.score,
        action: result.action,
        hostname: result.hostname,
        errorCodes: result["error-codes"],
      });
      return false;
    }

    return true;
  } catch (error) {
    console.error("reCAPTCHA verification error:", error);
    return false;
  }
}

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

  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    console.error("RECAPTCHA_SECRET_KEY is not configured");
    return corsError("Form protection is temporarily unavailable", 503, request);
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    const headerToken = request.headers.get("x-recaptcha-token");
    let recaptchaToken = headerToken;
    let formName = "";
    let data: any = {};
    let resumeFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      formName = (formData.get("formName") as string) || "General Enquiry";

      if (!recaptchaToken) {
        const bodyToken = formData.get("recaptchaToken");
        if (typeof bodyToken === "string") {
          recaptchaToken = bodyToken;
        }
      }

      const dataField = formData.get("data");
      if (typeof dataField === "string") {
        try {
          data = JSON.parse(dataField);
        } catch {
          data = {};
        }
      }

      const uploadedResume = formData.get("resume") as File | null;
      if (uploadedResume && typeof uploadedResume !== "string" && uploadedResume.size > 0) {
        resumeFile = uploadedResume;
      }
    } else {
      const body = await request.json().catch(() => ({}));
      formName = body.formName || "General Enquiry";
      data = body.data || body;
      if (!recaptchaToken && typeof body.recaptchaToken === "string") {
        recaptchaToken = body.recaptchaToken;
      }
    }

    if (!(await verifyRecaptcha(secret, recaptchaToken, clientIp))) {
      return corsError("reCAPTCHA verification failed. Please refresh and try again.", 403, request);
    }

    // Handle resume file upload safely AFTER reCAPTCHA passes
    if (resumeFile) {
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
    const delivery = initialCrmDelivery(formName, data);
    const response = await createFormResponse(formName, data, delivery);
    if (!response) throw new Error("Form was not saved");

    // Finish dispatching before returning so serverless hosts do not stop the
    // request while CRM or SMTP work is still running.
    const notificationResults = await Promise.allSettled([
      isWebsiteLead(formName) ? deliverSavedLead(response.id, "website") : Promise.resolve(null),
      isGoogleLead(formName, data) ? deliverSavedLead(response.id, "google") : Promise.resolve(null),
      sendFormMail(formName, data),
    ]);
    const [websiteCrmResult, googleLeadResult, emailResult] = notificationResults;
    const websiteCrmSent = websiteCrmResult.status === "fulfilled" && websiteCrmResult.value?.status === "sent";
    const googleLeadApplicable = isGoogleLead(formName, data);
    const googleLeadSent = !googleLeadApplicable ||
      (googleLeadResult.status === "fulfilled" && googleLeadResult.value?.status === "sent");
    const emailSent = emailResult.status === "fulfilled";

    for (const [target, result] of [["website", websiteCrmResult], ["google", googleLeadResult]] as const) {
      if (result.status === "rejected") {
        console.error(JSON.stringify({ event: "crm.delivery.internal_error", leadId: response.id, target, code: result.reason?.code }));
      }
    }
    if (!emailSent) {
      console.error("Email dispatch failed", emailResult.status === "rejected" ? emailResult.reason : "Unknown email dispatch failure");
    }

    return corsResponse(
      {
        success: true,
        message: "Form submitted successfully",
        response: { _id: response._id, id: response.id, formName: response.formName, data: response.data, createdAt: response.createdAt },
        notifications: {
          websiteCRM: websiteCrmSent,
          googleCRM: googleLeadSent,
          email: emailSent,
        },
      },
      { status: 201 },
      request
    );
  } catch (err: any) {
    console.error("Form submission error:", err);
    return corsError("Failed to submit form. Please try again.", 500, request);
  }
}
