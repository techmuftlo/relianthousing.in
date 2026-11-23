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

export const isGoogleLead = (formName = "", data: Record<string, any> = {}) => {
  if (/blog/i.test(formName) || /comment/i.test(formName)) {
    return false;
  }

  const gclid = data.gclid || data.glcid || data.GCLID || data.GLCID;
  if (gclid && String(gclid).trim().length > 0) return true;

  const gadSource = data.gad_source || data.gadSource;
  if (gadSource && String(gadSource).trim().length > 0) return true;

  const gbraid = data.gbraid || data.wbraid;
  if (gbraid && String(gbraid).trim().length > 0) return true;

  const utmSource = String(data.utm_source || "").toLowerCase();
  const utmMedium = String(data.utm_medium || "").toLowerCase();
  const referrer = String(data.referrer || "").toLowerCase();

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

  if (referrer.includes("google.") || referrer.includes("googleads")) {
    return true;
  }

  return false;
};

export const sendWebsiteLeadToCRM = async (formName: string, data: Record<string, any> = {}) => {
  try {
    if (/blog/i.test(formName) || /comment/i.test(formName)) {
      return { sent: false, reason: "Blog form ignored" };
    }

    const payload = extractLeadFields(formName, data);

    console.log(
      `[Website CRM Webhook] Recording lead for form "${formName}" (${payload.NAME} / ${payload.MOBILE}) to ${WEBSITE_CRM_WEBHOOK_URL}`
    );

    const response = await fetch(WEBSITE_CRM_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = responseText;
    }

    if (!response.ok) {
      console.error(
        `[Website CRM Webhook Error] Status ${response.status}:`,
        responseData
      );
      return { sent: false, status: response.status, response: responseData };
    }

    console.log(`[Website CRM Webhook Success] Lead recorded successfully:`, responseData);
    return { sent: true, status: response.status, response: responseData };
  } catch (err: any) {
    console.error(`[Website CRM Webhook Error] Failed to send lead:`, err.message);
    return { sent: false, error: err.message };
  }
};

export const sendGoogleLeadIfApplicable = async (formName: string, data: Record<string, any> = {}) => {
  try {
    if (!isGoogleLead(formName, data)) {
      return { sent: false, reason: "Not a Google Ads / Google lead" };
    }

    const payload = extractLeadFields(formName, data);

    console.log(
      `[Google Lead Webhook] Dispatching lead for form "${formName}" to ${GOOGLE_CRM_WEBHOOK_URL}`
    );

    const response = await fetch(GOOGLE_CRM_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = responseText;
    }

    if (!response.ok) {
      console.error(
        `[Google Lead Webhook Error] Status ${response.status}:`,
        responseData
      );
      return { sent: false, status: response.status, response: responseData };
    }

    console.log(`[Google Lead Webhook Success] Google lead submitted successfully:`, responseData);
    return { sent: true, status: response.status, response: responseData };
  } catch (err: any) {
    console.error(`[Google Lead Webhook Error] Failed to send Google lead:`, err.message);
    return { sent: false, error: err.message };
  }
};

