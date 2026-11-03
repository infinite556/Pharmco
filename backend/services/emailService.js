import nodemailer from "nodemailer";
import fs from "node:fs";

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be configured`);
  return value;
};

export const validateEmailConfig = () => {
  const port = Number(required("SMTP_PORT"));
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid TCP port");
  }
  required("SMTP_HOST");
  required("SMTP_USER");
  required("SMTP_PASS");
  required("EMAIL_FROM");
  return port;
};

let transporter;
const smtpTlsOptions = () => {
  const certificatePath = process.env.SMTP_TLS_CA_PATH;
  if (!certificatePath) return { rejectUnauthorized: true };
  try {
    return {
      rejectUnauthorized: true,
      ca: fs.readFileSync(certificatePath, "utf8"),
    };
  } catch {
    throw new Error("SMTP_TLS_CA_PATH could not be read");
  }
};
const getTransporter = () => {
  if (transporter) return transporter;
  const port = validateEmailConfig();
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
    requireTLS: port === 587,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    tls: smtpTlsOptions(),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  return transporter;
};

const appName = () => process.env.APP_NAME || "Pharmco";
const button = (url, label) =>
  `<p style="margin:28px 0"><a href="${url}" style="display:inline-block;padding:14px 22px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;font-weight:700">${label}</a></p>`;
const layout = (title, body) =>
  `<!doctype html><html><body style="margin:0;background:#f3f4f6;font-family:Arial,sans-serif;color:#1f2937"><main style="max-width:600px;margin:28px auto;background:#fff;padding:36px;border-radius:8px"><h1 style="margin-top:0">${appName()}</h1><h2>${title}</h2>${body}<hr style="border:0;border-top:1px solid #e5e7eb;margin:28px 0"/><p style="font-size:12px;color:#6b7280">For your security, do not forward this email.</p></main></body></html>`;

export const passwordResetMessage = ({ to, resetUrl }) => ({
  to,
  subject: `${appName()} password reset`,
  text: `A password reset was requested for your ${appName()} account. Reset it within 15 minutes: ${resetUrl}\n\nIf you did not request this, ignore this email.`,
  html: layout(
    "Reset your password",
    `<p>We received a request to reset your password.</p>${button(resetUrl, "Reset Password")}<p>This link expires in <strong>15 minutes</strong>.</p><p>If you did not request this, you can safely ignore this email.</p><p style="word-break:break-all">${resetUrl}</p>`,
  ),
});

export const verificationMessage = ({ to, verificationUrl }) => ({
  to,
  subject: `Verify your ${appName()} email`,
  text: `Welcome to ${appName()}. Verify your email within 24 hours: ${verificationUrl}\n\nIf you did not create this account, ignore this email.`,
  html: layout(
    "Welcome! Verify your email",
    `<p>Thanks for creating an account. Please verify your email address to complete setup.</p>${button(verificationUrl, "Verify Email")}<p>This link expires in <strong>24 hours</strong>.</p><p>If you did not create an account, ignore this email.</p><p style="word-break:break-all">${verificationUrl}</p>`,
  ),
});

export const sendEmail = async (message) => {
  const result = await getTransporter().sendMail({
    from: required("EMAIL_FROM"),
    ...message,
  });
  return result.messageId;
};

export const sendPasswordResetEmail = (payload) =>
  sendEmail(passwordResetMessage(payload));
export const sendEmailVerificationEmail = (payload) =>
  sendEmail(verificationMessage(payload));
export const verifySmtpConnection = () => getTransporter().verify();
