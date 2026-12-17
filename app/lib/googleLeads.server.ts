import type { CrmTarget, CrmDeliveryState } from "./crmDelivery";
import { setTimeout as sleep } from "node:timers/promises";
import { isNativeFetch, postJsonHttpsWithFailover, type HttpPostResult } from "./crmTransport.server.mjs";

/**
 * Service to record leads in CRM:
 * 1. Primary Website CRM Webhook: https://crm.relianthousing.in/enquirytool/api/websiteform/leads/create
 * 2. Google Ads Leads Webhook: https://crm.relianthousing.in/enquirytool/api/google/leads/create (Only if from Google Ads/Google)
 */

const WEBSITE_CRM_WEBHOOK_URL =
  process.env.WEBSITE_CRM_WEBHOOK_URL ||
  "https://crm.relianthousing.in/enquirytool/api/websiteform/leads/create";

const GOOGLE_CRM_WEBHOOK_URL =
  process.env.GOOGLE_CRM_WEBHOOK_URL ||
  "https://crm.relianthousing.in/enquirytool/api/google/leads/create";

const extractLeadFields = (formName = "", data: Record<string, any> = {}) => {
  const rawName =
    data.NAME ||
    data.Name ||
    data.name ||
    (data.firstName || data.firstname
      ? `${data.firstName || data.firstname || ""} ${
          data.lastName || data.lastname || ""
        }`.trim()
      : "");

  const rawMobile =
    data.MOBILE ||
    data.Mobile ||
    data.mobile ||
    data.phone ||
    data.Phone ||
    data.PHONE ||
    "";

  const rawEmail = data.EMAIL || data.Email || data.email || "";

  const rawProject =
    data.PROJECT ||
    data.Project ||
    data.project ||
    data.projectTitle ||
    data.projecttitle ||
    "";

  const rawBudget = data.BUDGET || data.Budget || data.budget || "";

  const rawRequirement =
    data.REQUIREMENT ||
    data.Requirement ||
    data.requirement ||
    data.service ||
    data.jobRole ||
    "";

  const rawMessage =
    data.MESSAGE ||
    data.Message ||
    data.message ||
    data.inquiry ||
    data.Inquiry ||
    data.description ||
    "";

  const payload: Record<string, any> = {
    NAME: rawName,
    MOBILE: rawMobile,
    EMAIL: rawEmail,
    PROJECT: rawProject,
    FORM_NAME: formName,
  };

  if (rawBudget) payload.BUDGET = rawBudget;
  if (rawRequirement) payload.REQUIREMENT = rawRequirement;
  if (rawMessage) payload.MESSAGE = rawMessage;
  if (data.resume) payload.RESUME = data.resume;

  const ignoredKeys = new Set([
    "name", "Name", "NAME", "firstName", "firstname", "lastName", "lastname",
    "phone", "Phone", "PHONE", "mobile", "Mobile", "MOBILE",
    "email", "Email", "EMAIL", "project", "Project", "PROJECT", "projectTitle", "projecttitle",
    "budget", "Budget", "BUDGET", "requirement", "Requirement", "REQUIREMENT", "service", "jobRole",
    "message", "Message", "MESSAGE", "inquiry", "Inquiry", "description",
    "formName", "FORM_NAME", "gclid", "glcid", "GCLID", "GLCID", "gad_source", "gadSource",
    "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
    "UTM_SOURCE", "UTM_MEDIUM", "UTM_CAMPAIGN", "UTM_TERM", "UTM_CONTENT", "UTM_ID",
    "referrer", "REFERRER", "landingPage", "landingURL", "landing_url", "LANDING_URL",
    "DATE", "TIME", "DATETIME", "date", "time", "submittedAt", "timestamp", "submissionDate", "submissionTime",
    "resume", "RESUME"
  ]);

  for (const [key, value] of Object.entries(data)) {
    if (
      !ignoredKeys.has(key) &&
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      payload[key] = value;
    }
  }

  return payload;
};

const isNonCrmForm = (formName = "") => /blog|comment|job|career/i.test(formName);

export const isGoogleLead = (formName = "", data: Record<string, any> = {}) => {
  if (isNonCrmForm(formName)) {
    return false;
  }

  const gclid = data.gclid || data.glcid || data.GCLID || data.GLCID;
  if (gclid && String(gclid).trim().length > 0) return true;

  const gadSource = data.gad_source || data.gadSource;
  if (gadSource && String(gadSource).trim().length > 0) return true;

  const gbraid = data.gbraid || data.wbraid;
  if (gbraid && String(gbraid).trim().length > 0) return true;

  const utmSource = String(data.utm_source || "").toLowerCase().trim();
  const utmMedium = String(data.utm_medium || "").toLowerCase().trim();
  const referrer = String(data.referrer || "").toLowerCase().trim();

  if (utmSource === "google_organic" || utmMedium === "organic") {
    return false;
  }

  if (
    utmSource.includes("google") ||
    utmSource.includes("adwords") ||
    utmSource.includes("gads") ||
    utmMedium.includes("cpc") ||
    utmMedium.includes("ppc") ||
    utmMedium.includes("paidsearch") ||
    utmMedium.includes("googleads")
  ) {
    return true;
  }

  if (referrer.includes("googleads")) {
    return true;
  }

  return false;
};


export const isWebsiteLead = (formName: string) => !isNonCrmForm(formName);

const safeConnectCodes = new Set([
  "ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ENETUNREACH", "EHOSTUNREACH",
  "UND_ERR_CONNECT_TIMEOUT",
]);

const explanations: Record<string, string> = {
  ENOTFOUND: "CRM hostname could not be resolved (DNS).",
  EAI_AGAIN: "Temporary DNS resolution failure.",
  ECONNREFUSED: "CRM server refused the connection.",
  ENETUNREACH: "Network unreachable from the backend.",
  EHOSTUNREACH: "CRM host unreachable from the backend.",
  UND_ERR_CONNECT_TIMEOUT: "Timed out while establishing a connection to CRM.",
  ECONNRESET: "Connection reset; CRM may have received the request.",
  ETIMEDOUT: "Network timeout; CRM may have received the request.",
  UND_ERR_SOCKET: "Socket closed; CRM may have received the request.",
  UND_ERR_HEADERS_TIMEOUT: "CRM did not return headers before the timeout.",
  UND_ERR_BODY_TIMEOUT: "CRM response body timed out.",
  TIMEOUT: "CRM request exceeded its configured deadline; delivery is unknown.",
  CERT_HAS_EXPIRED: "CRM TLS certificate has expired.",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "Unable to verify the CRM TLS certificate chain.",
  DEPTH_ZERO_SELF_SIGNED_CERT: "CRM presented a self-signed TLS certificate.",
  ERR_TLS_CERT_ALTNAME_INVALID: "CRM TLS certificate does not match the hostname.",
  INVALID_ENDPOINT: "CRM webhook URL is invalid or not HTTPS.",
  UNEXPECTED_RESPONSE: "CRM returned a response that could not confirm delivery.",
  CRM_REJECTED: "CRM returned an explicit failure response.",
  FETCH_FAILED: "CRM request failed; inspect the structured cause details.",
};

function timeoutMs() {
  const configured = Number(process.env.CRM_REQUEST_TIMEOUT_MS || 12000);
  return Number.isFinite(configured) ? Math.min(30000, Math.max(1000, configured)) : 12000;
}

// Traverse nested causes and AggregateError (e.g. multiple IPv4/IPv6 connection attempts).
// Only record network metadata, never request payloads, raw response bodies or tokens.
export function describeCrmError(error: unknown, timedOut = false) {
  const causes: Array<Record<string, string | number>> = [];
  const seen = new Set<unknown>();
  function visit(value: unknown) {
    if (!value || typeof value !== "object" || seen.has(value) || causes.length >= 12) return;
    seen.add(value);
    const err = value as Record<string, unknown>;
    const item: Record<string, string | number> = {};
    for (const key of ["name", "code", "errno", "syscall", "hostname", "address", "port"]) {
      const v = err[key];
      if (typeof v === "number" || (typeof v === "string" && /^[a-zA-Z0-9_.:% -]{1,120}$/.test(v))) item[key] = v;
    }
    if (Object.keys(item).length) causes.push(item);
    visit(err.cause);
    if (Array.isArray(err.errors)) err.errors.forEach(visit);
  }
  visit(error);
  const codes = causes.map(c => c.code).filter((code): code is string => typeof code === "string");
  const code = timedOut ? "TIMEOUT" : codes.find(c => explanations[c]) || codes[0] || "FETCH_FAILED";
  // Retry only when every reported error code is a known pre-request connection failure.
  const safeToRetry = !timedOut && codes.length > 0 && codes.every(c => safeConnectCodes.has(c));
  return { code, detail: explanations[code] || explanations.FETCH_FAILED, causes, safeToRetry };
}

type AttemptResult = Omit<CrmDeliveryState, "attempts" | "updatedAt" | "dispatchId"> & { safeToRetry?: boolean };

function log(level: "log" | "warn" | "error", event: string, details: Record<string, unknown>) {
  console[level](JSON.stringify({ event, timestamp: new Date().toISOString(), ...details }));
}

async function postCrmJson(endpoint: URL, payload: string, signal: AbortSignal): Promise<HttpPostResult> {
  if (isNativeFetch()) {
    return postJsonHttpsWithFailover(endpoint, payload, signal);
  }
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: payload,
    signal,
    // Never forward the CRM POST (and lead PII) to a redirected host.
    redirect: "manual",
  });
  return {
    status: response.status,
    ok: response.ok,
    contentType: response.headers.get("content-type")?.split(";")[0],
    text: await response.text(),
  };
}

async function attemptCrm(target: CrmTarget, formName: string, data: Record<string, any>, leadId: number, dispatchId: string, attempt: number): Promise<AttemptResult> {
  const started = Date.now();
  const deadline = timeoutMs();
  const context = { target, leadId, dispatchId, attempt, timeoutMs: deadline };
  const url = target === "website" ? WEBSITE_CRM_WEBHOOK_URL : GOOGLE_CRM_WEBHOOK_URL;
  let endpoint: URL;
  try {
    endpoint = new URL(url);
    if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password) throw new Error("Invalid endpoint");
  } catch {
    log("error", "crm.webhook.configuration_error", { ...context, code: "INVALID_ENDPOINT" });
    return { status: "failed", code: "INVALID_ENDPOINT", detail: explanations.INVALID_ENDPOINT, durationMs: Date.now() - started };
  }
  const endpointInfo = { host: endpoint.hostname, path: endpoint.pathname };
  const signal = AbortSignal.timeout(deadline);
  let httpStatus: number | undefined;
  log("log", "crm.webhook.started", { ...context, ...endpointInfo });
  try {
    const response = await postCrmJson(endpoint, JSON.stringify(extractLeadFields(formName, data)), signal);
    httpStatus = response.status;
    const responseText = response.text;
    let body: any;
    try { body = JSON.parse(responseText); } catch { body = undefined; }
    const durationMs = Date.now() - started;
    const explicitFailure = body && typeof body === "object" && (
      body.success === false || body.status === false ||
      (typeof body.status === "string" && /^(error|failed|failure)$/i.test(body.status)) ||
      Boolean(body.error) || (typeof body.success === "string" && /^(false|error|failed|failure)$/i.test(body.success))
    );
    const affirmative = (value: unknown) => typeof value === "string" &&
      /^(?:ok|success|true|(?:query|lead|enquiry|inquiry)(?: (?:added|created|recorded|submitted|saved))?(?: successfully)?)\.?$/i.test(value.trim());
    const explicitSuccess = response.status === 204 || (
      body && typeof body === "object" && !Array.isArray(body) &&
      (body.success === true || body.status === true || affirmative(body.success) ||
       affirmative(body.status) || affirmative(body.message))
    ) || (body === undefined && affirmative(responseText));
    const responseMeta = {
      ...context, ...endpointInfo, httpStatus, durationMs,
      contentType: response.contentType,
      responseBytes: Buffer.byteLength(responseText),
      responseKind: body === undefined ? "non-json" : "json",
      explicitFailure: Boolean(explicitFailure),
      explicitSuccess: Boolean(explicitSuccess),
    };
    if (!response.ok || explicitFailure) {
      const code = !response.ok ? `HTTP_${httpStatus}` : "CRM_REJECTED";
      const detail = !response.ok ? `CRM returned HTTP ${httpStatus}.` : explanations.CRM_REJECTED;
      log("error", "crm.webhook.rejected", { ...responseMeta, code, detail });
      return { status: httpStatus >= 500 || (httpStatus >= 300 && httpStatus < 400) ? "uncertain" : "failed", code, detail, httpStatus, durationMs };
    }
    // A proxy login/error page or generic JSON 2xx is not proof of delivery.
    if (!explicitSuccess) {
      log("warn", "crm.webhook.unconfirmed", { ...responseMeta, code: "UNEXPECTED_RESPONSE" });
      return { status: "uncertain", code: "UNEXPECTED_RESPONSE", detail: explanations.UNEXPECTED_RESPONSE, httpStatus, durationMs };
    }
    log("log", "crm.webhook.delivered", responseMeta);
    return { status: "sent", httpStatus, durationMs };
  } catch (error) {
    const diagnostic = describeCrmError(error, signal.aborted);
    const durationMs = Date.now() - started;
    const safeToRetry = httpStatus === undefined && diagnostic.safeToRetry;
    log("error", "crm.webhook.failed", { ...context, ...endpointInfo, ...diagnostic, safeToRetry, httpStatus, durationMs });
    return { status: safeToRetry ? "failed" : "uncertain", code: diagnostic.code, detail: diagnostic.detail, safeToRetry, httpStatus, durationMs };
  }
}

// A single retry is safe only for pre-request failures. Never blindly replay ambiguous POSTs.
export async function dispatchCrmWebhook(target: CrmTarget, formName: string, data: Record<string, any>, leadId: number, dispatchId: string, previousAttempts: number): Promise<CrmDeliveryState> {
  let attempts = 1;
  let result = await attemptCrm(target, formName, data, leadId, dispatchId, previousAttempts + attempts);
  if (result.safeToRetry) {
    log("warn", "crm.webhook.retry_scheduled", { target, leadId, dispatchId, code: result.code, delayMs: 750 });
    await sleep(750);
    attempts++;
    result = await attemptCrm(target, formName, data, leadId, dispatchId, previousAttempts + attempts);
  }
  const { safeToRetry: _safeToRetry, ...state } = result;
  return { ...state, attempts: previousAttempts + attempts, updatedAt: new Date().toISOString(), dispatchId };
}
