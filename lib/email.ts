import "server-only";
import nodemailer from "nodemailer";
import { appUrl } from "./stripe";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendGuidelineEmail(to: string, brandName: string, token: string, tierName: string) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
  const link = `${appUrl()}/g/${token}`;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.warn("[email] SMTP not configured - skipping email. Link:", link);
    return;
  }
  const port = Number(SMTP_PORT || 465);
  const transport = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  const name = esc(brandName);
  await transport.sendMail({
    from: EMAIL_FROM || SMTP_USER,
    to,
    subject: `Your ${brandName} brand guideline is ready`,
    text: `Your ${tierName} for ${brandName} is ready.\n\nOpen it here (keep this link private):\n${link}\n\n- Bat Media`,
    html: `<div style="background:#050505;color:#f2f1ee;padding:40px;font-family:Helvetica,Arial,sans-serif">
      <p style="color:#8a8a87;font-size:13px;margin:0 0 24px">BAT MEDIA · BRAND KIT</p>
      <h1 style="font-weight:400;font-size:32px;margin:0 0 16px">${name} is ready.</h1>
      <p style="color:#bbb;line-height:1.6">Your ${esc(tierName)} is unlocked. Open it any time from this private link and download the PDF.</p>
      <p style="margin:32px 0"><a href="${link}" style="background:#f2f1ee;color:#050505;padding:16px 28px;border-radius:999px;text-decoration:none">Open your brand guideline</a></p>
      <p style="color:#8a8a87;font-size:12px">Keep this link private. Anyone with it can view your guideline.</p></div>`,
  });
}
