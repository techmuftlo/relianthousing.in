import type { LoaderFunctionArgs } from "react-router";
import { getFormResponses } from "../../lib/db.server";
import { getCorsHeaders, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";
import exceljs from "exceljs";

function sanitizeExcelCell(val: any): string {
  if (val === null || val === undefined) return "";
  const str = String(val).trim();
  // Neutralize CSV / formula injection (OWASP CSV Injection defense)
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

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

    const workbook = new exceljs.Workbook();
    const worksheet = workbook.addWorksheet("Form Responses");

    worksheet.columns = [
      { header: "Date", key: "date", width: 20 },
      { header: "Form Type", key: "formType", width: 25 },
      { header: "Name", key: "name", width: 25 },
      { header: "Email", key: "email", width: 30 },
      { header: "Phone", key: "phone", width: 20 },
      { header: "Project", key: "project", width: 25 },
      { header: "Budget", key: "budget", width: 15 },
      { header: "Message / Inquiry", key: "message", width: 40 },
      { header: "GCLID", key: "gclid", width: 35 },
      { header: "UTM Source", key: "utmSource", width: 20 },
      { header: "UTM Campaign", key: "utmCampaign", width: 25 },
      { header: "Resume / Document URL", key: "resume", width: 40 },
      { header: "Other Details", key: "other", width: 50 },
    ];

    responses.forEach((r) => {
      if (!r) return;
      const data = r.data || {};
      const lowerData: Record<string, any> = {};
      Object.keys(data).forEach((k) => {
        lowerData[k.toLowerCase()] = data[k];
      });

      const name =
        lowerData.name ||
        lowerData.name_ ||
        (lowerData.firstname ? `${lowerData.firstname} ${lowerData.lastname || ""}`.trim() : "") ||
        data.NAME ||
        data.Name ||
        "";
      const phone =
        lowerData.phone || lowerData.mobile || data.PHONE || data.Phone || data.MOBILE || "";
      const email = lowerData.email || data.EMAIL || data.Email || "";
      const project =
        lowerData.project || lowerData.projecttitle || data.PROJECT || data.PROJECTTITLE || "";
      const budget = lowerData.budget || data.BUDGET || data.Budget || "";
      const message =
        lowerData.message ||
        lowerData.inquiry ||
        lowerData.requirement ||
        data.MESSAGE ||
        data.INQUIRY ||
        "";
      const gclid = lowerData.gclid || lowerData.glcid || data.GCLID || data.GLCID || "";
      const utmSource = lowerData.utm_source || data.utm_source || "";
      const utmCampaign = lowerData.utm_campaign || data.utm_campaign || "";
      const resume = lowerData.resume || lowerData.file || data.RESUME || data.FILE || "";

      const knownKeys = new Set([
        "name", "name_", "firstname", "lastname", "phone", "mobile", "email",
        "project", "projecttitle", "budget", "message", "inquiry", "requirement",
        "gclid", "glcid", "utm_source", "utm_campaign", "resume", "file",
        "submissiondate", "submissiontime", "submittedat", "timestamp",
        "NAME", "Name", "PHONE", "Phone", "MOBILE", "EMAIL", "Email",
        "PROJECT", "PROJECTTITLE", "BUDGET", "MESSAGE", "INQUIRY", "GCLID", "GLCID",
        "RESUME", "FILE"
      ]);

      const otherParts: string[] = [];
      Object.keys(data).forEach((k) => {
        if (!knownKeys.has(k) && !knownKeys.has(k.toLowerCase()) && data[k]) {
          otherParts.push(`${k}: ${data[k]}`);
        }
      });

      worksheet.addRow({
        date: sanitizeExcelCell(r.createdAt || ""),
        formType: sanitizeExcelCell(r.formName || ""),
        name: sanitizeExcelCell(name),
        email: sanitizeExcelCell(email),
        phone: sanitizeExcelCell(phone),
        project: sanitizeExcelCell(project),
        budget: sanitizeExcelCell(budget),
        message: sanitizeExcelCell(message),
        gclid: sanitizeExcelCell(gclid),
        utmSource: sanitizeExcelCell(utmSource),
        utmCampaign: sanitizeExcelCell(utmCampaign),
        resume: sanitizeExcelCell(resume),
        other: sanitizeExcelCell(otherParts.join(" | ")),
      });
    });

    worksheet.getRow(1).font = { bold: true };

    const buffer = await workbook.xlsx.writeBuffer();
    const dateStr = new Date().toISOString().split("T")[0];

    const cors = getCorsHeaders(request);
    const headers = new Headers({
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="form_responses_${dateStr}.xlsx"`,
      ...cors,
    });

    return new Response(buffer, { headers });
  } catch (err: any) {
    console.error("Export responses error:", err);
    return corsError("Failed to export form responses", 500, request);
  }
}
