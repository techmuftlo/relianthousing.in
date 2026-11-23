import nodemailer from "nodemailer";

const getTransporter = () => {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    console.warn("⚠️ SMTP credentials not configured (SMTP_USER or SMTP_PASS missing). Email will not be sent.");
    return null;
  }

  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 465,
      secure: process.env.SMTP_SECURE === "true" || Number(process.env.SMTP_PORT) === 465,
      auth: { user, pass },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    tls: {
      rejectUnauthorized: false,
    },
  });
};

export const sendFormMail = async (formName: string, data: Record<string, any>) => {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      return;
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
        return `
          <tr>
            <td style="padding: 10px 14px; font-weight: 600; color: #444444; background-color: #f9f9fa; border-bottom: 1px solid #eeeeee; width: 35%;">
              ${formattedKey}
            </td>
            <td style="padding: 10px 14px; color: #111111; border-bottom: 1px solid #eeeeee;">
              ${String(value)}
            </td>
          </tr>
        `;
      })
      .join("");

    const toEmail = process.env.NOTIFICATION_EMAIL || process.env.SMTP_TO || "info@relianthousing.in";
    const senderUser = process.env.SMTP_USER;
    const clientEmail = data.email || data.EMAIL || undefined;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 12px; overflow: hidden; background: #ffffff;">
        <div style="background-color: #DD2A1B; padding: 20px 24px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 0.5px;">Reliant Housing — New Lead Submission</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.9;">Form: <strong>${formName}</strong></p>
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
      subject: `[New Lead] ${formName} - ${data.name || data.firstName || "Inquiry"}`,
      html,
      ...(clientEmail ? { replyTo: clientEmail } : {}),
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Form notification email sent for "${formName}". MessageId: ${info.messageId}`);
  } catch (error) {
    console.error("❌ Email sending failed in sendFormMail:", error);
  }
};

