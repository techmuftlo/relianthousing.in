import nodemailer from "nodemailer";

const getTransporter = () => {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 465,
      secure: process.env.SMTP_SECURE === "true" || Number(process.env.SMTP_PORT) === 465,
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
};

const escapeHtml = (value: unknown) => String(value)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

export const sendFormMail = async (formName: string, data: Record<string, any>) => {
  const transporter = getTransporter();
  if (!transporter) {
    throw Object.assign(new Error("SMTP credentials are not configured"), { code: "SMTP_NOT_CONFIGURED" });
  }

    const ignoredKeys = new Set([
      "gclid", "glcid", "GCLID", "GLCID", "gad_source", "gadSource",
      "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
      "UTM_SOURCE", "UTM_MEDIUM", "UTM_CAMPAIGN", "UTM_TERM", "UTM_CONTENT", "UTM_ID",
      "referrer", "REFERRER", "landingPage", "landingURL", "landing_url", "LANDING_URL",
      "DATE", "TIME", "DATETIME", "date", "time", "submittedAt", "timestamp", "submissionDate", "submissionTime"
    ]);

    const fieldsHtml = Object.entries(data)
      .filter(
        ([key, val]) =>
          !ignoredKeys.has(key) &&
          val !== undefined &&
          val !== null &&
          String(val).trim() !== ""
      )
      .map(([key, value]) => {
        const formattedKey = key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
        const strVal = String(value).trim();
        const isHttpUrl = /^https?:\/\/\S+$/i.test(strVal);
        const renderedValue = isHttpUrl
          ? `<a href="${escapeHtml(strVal)}" target="_blank" rel="noopener noreferrer" style="color: #DD2A1B; text-decoration: underline; word-break: break-all;">${
              key.toLowerCase().includes("resume") ? "View / Download Resume" : escapeHtml(strVal)
            }</a>`
          : escapeHtml(value);
        return `
          <tr>
            <td style="padding: 10px 14px; font-weight: 600; color: #444444; background-color: #f9f9fa; border-bottom: 1px solid #eeeeee; width: 35%;">
              ${escapeHtml(formattedKey)}
            </td>
            <td style="padding: 10px 14px; color: #111111; border-bottom: 1px solid #eeeeee;">
              ${renderedValue}
            </td>
          </tr>
        `;
      })
      .join("");

    const isVendorRegistration = formName.trim().toLowerCase() === "vendor-registration";
    const vendorNotificationEmail = process.env.VENDOR_NOTIFICATION_EMAIL?.trim();
    if (isVendorRegistration && !vendorNotificationEmail) {
      throw Object.assign(new Error("VENDOR_NOTIFICATION_EMAIL is not configured"), { code: "SMTP_VENDOR_NOT_CONFIGURED" });
    }
    const toEmail = isVendorRegistration
      ? vendorNotificationEmail!
      : process.env.NOTIFICATION_EMAIL || process.env.SMTP_TO || "info@relianthousing.in";
    const senderUser = process.env.SMTP_USER;
    const rawClientEmail = data.email || data.EMAIL;
    const clientEmail = typeof rawClientEmail === "string" &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawClientEmail)
      ? rawClientEmail
      : undefined;
    const subjectName = String(data.name || data.firstName || "Inquiry")
      .replace(/[\r\n]+/g, " ")
      .slice(0, 120);

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 12px; overflow: hidden; background: #ffffff;">
        <div style="background-color: #DD2A1B; padding: 20px 24px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 0.5px;">Reliant Housing — New Lead Submission</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.9;">Form: <strong>${escapeHtml(formName)}</strong></p>
        </div>

        <div style="padding: 24px;">
          <p style="margin: 0 0 16px 0; font-size: 14px; color: #333333;">
            A new lead inquiry was submitted on the website. Details are below:
          </p>

          <table style="width: 100%; border-collapse: collapse; font-size: 14px; border: 1px solid #eeeeee; border-radius: 8px; overflow: hidden;">
            <tbody>
              ${fieldsHtml}
            </tbody>
          </table>

          <div style="margin-top: 24px; padding: 14px; background: #fdf2f2; border-left: 4px solid #DD2A1B; border-radius: 4px; font-size: 12px; color: #666666;">
            <strong>Submission Info:</strong> Received on ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
          </div>
        </div>

        <div style="background: #f7f7f8; padding: 14px 24px; text-align: center; font-size: 12px; color: #888888; border-top: 1px solid #eeeeee;">
          This is an automated notification from <a href="https://relianthousing.in" style="color: #DD2A1B; text-decoration: none;">relianthousing.in</a>
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"Reliant Housing Website" <${senderUser}>`,
      to: toEmail,
      subject: `[New Lead] ${formName} - ${subjectName}`,
      html,
      ...(clientEmail ? { replyTo: clientEmail } : {}),
    };

  const info = await transporter.sendMail(mailOptions);
  if (!info.accepted?.length) {
    throw new Error(`SMTP did not accept the notification for "${formName}"`);
  }
  console.log(`Form notification email sent for "${formName}". MessageId: ${info.messageId}`);
};

