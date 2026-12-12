/**
 * Transactional email. Sends real mail when SMTP is configured; otherwise logs
 * the verification/reset URL in dev.
 */
import nodemailer, { type Transporter } from "nodemailer";
import { env, features } from "../config/env";
import { logger } from "./logger";

const transporter: Transporter | null = features.smtp
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

interface Mail {
  to: string;
  subject: string;
  heading: string;
  bodyLines: string[];
  cta: { label: string; url: string };
}

function renderHtml(mail: Mail): string {
  const paragraphs = mail.bodyLines
    .map((line) => `<p style="margin:0 0 12px;color:#3f4254;font-size:15px;line-height:1.6;">${line}</p>`)
    .join("");
  return `<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f4f4fb;font-family:Inter,Segoe UI,Arial,sans-serif;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:36px;border:1px solid #e7e7f2;">
    <div style="font-weight:800;font-size:18px;color:#171928;margin-bottom:24px;">
      <span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:linear-gradient(135deg,#6E62FF,#37C8FF);margin-right:8px;"></span>FlowBoard
    </div>
    <h1 style="margin:0 0 16px;font-size:21px;color:#171928;">${mail.heading}</h1>
    ${paragraphs}
    <a href="${mail.cta.url}" style="display:inline-block;margin-top:12px;background:#6E62FF;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 24px;border-radius:10px;">${mail.cta.label}</a>
    <p style="margin:24px 0 0;color:#9a9cb0;font-size:12px;">If you didn't request this, you can safely ignore this email.</p>
  </div></body></html>`;
}

async function send(mail: Mail): Promise<void> {
  if (!transporter) {
    logger.info(`[dev mail] to=${mail.to} subject="${mail.subject}" cta=${mail.cta.url}`);
    return;
  }
  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: mail.to,
    subject: mail.subject,
    text: `${mail.heading}\n\n${mail.bodyLines.join("\n")}\n\n${mail.cta.label}: ${mail.cta.url}`,
    html: renderHtml(mail),
  });
}

export const mailer = {
  async verification(to: string, name: string, token: string): Promise<void> {
    await send({
      to,
      subject: "Verify your FlowBoard email",
      heading: `Welcome to FlowBoard, ${name}!`,
      bodyLines: [
        "Confirm your email address to unlock everything FlowBoard has to offer.",
        "This link is valid for 24 hours.",
      ],
      cta: { label: "Verify email", url: `${env.WEB_URL}/verify-email?token=${token}` },
    });
  },

  async passwordReset(to: string, name: string, token: string): Promise<void> {
    await send({
      to,
      subject: "Reset your FlowBoard password",
      heading: `Hi ${name}, let's get you back in`,
      bodyLines: [
        "We received a request to reset your password.",
        "This link is valid for 1 hour and can be used once.",
      ],
      cta: { label: "Reset password", url: `${env.WEB_URL}/reset-password?token=${token}` },
    });
  },
};
