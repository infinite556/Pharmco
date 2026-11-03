import dotenv from "dotenv";
import { validateEmailConfig, verifySmtpConnection, sendEmail } from "../services/emailService.js";

dotenv.config();

if (process.env.NODE_ENV === "production") {
  throw new Error("The email diagnostic script must not run in production.");
}

const recipient = process.env.SMTP_TEST_RECIPIENT;
if (!recipient) throw new Error("SMTP_TEST_RECIPIENT must be configured.");
validateEmailConfig();
await verifySmtpConnection();
await sendEmail({
  to: recipient,
  subject: "SMTP diagnostic email",
  text: "Gmail SMTP configuration was accepted by the server.",
  html: "<p>Gmail SMTP configuration was accepted by the server.</p>",
});
console.log("SMTP connection verified and diagnostic message accepted.");
