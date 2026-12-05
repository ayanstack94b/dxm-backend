import { Resend } from "resend";
import env from "../config/env.js";

const resend = new Resend(env.resendApiKey);

export const sendPasswordResetEmail = async (email, resetUrl) => {
  if (!env.resendApiKey) {
    throw new Error("Resend API key is not configured.");
  }

  const { data, error } = await resend.emails.send({
    from: "DXM India <onboarding@resend.dev>",
    to: [email],
    subject: "Reset your DXM Admin password",
    html: `
      <h2>Password Reset Request</h2>
      <p>We received a request to reset your DXM Admin password.</p>
      <p>Click the link below to set a new password:</p>
      <a href="${resetUrl}">Reset Password</a>
      <p>This link will expire in 15 minutes.</p>
      <p>If you did not request this, ignore this email.</p>
    `,
  });

  if (error) {
    throw new Error(`Password reset email failed: ${error.message}`);
  }

  return data;
};
