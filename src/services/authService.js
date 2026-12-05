import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import env from "../config/env.js";
import crypto from "crypto";
import { sendPasswordResetEmail, sendEmailVerificationEmail } from "./emailService.js";


// Admin login
export const loginAdmin = async (email, password) => {
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    const error = new Error("Email and password are required.");
    error.statusCode = 400;
    throw error;
  }

  const admin = await Admin.findOne({
    email: email.trim().toLowerCase(),
  }).select("+password");

  if (!admin || !admin.isActive) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, admin.password);

  if (!isPasswordValid) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  admin.lastLogin = new Date();
  await admin.save();

  const token = jwt.sign(
    {
      adminId: admin._id.toString(),
      tokenVersion: admin.tokenVersion,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  );

  return {
    token,
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
    },
  };
};

// Change admin password
export const changeAdminPassword = async (adminId, currentPassword, newPassword) => {
  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    typeof newPassword !== "string" ||
    newPassword.length < 8
  ) {
    const error = new Error(
      "Current password and a new password of at least 8 characters are required.",
    );
    error.statusCode = 400;
    throw error;
  }

  const admin = await Admin.findById(adminId).select("+password");

  if (!admin || !admin.isActive) {
    const error = new Error("Admin account not found.");
    error.statusCode = 404;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(currentPassword, admin.password);

  if (!isPasswordValid) {
    const error = new Error("Current password is incorrect.");
    error.statusCode = 401;
    throw error;
  }

  const isSamePassword = await bcrypt.compare(newPassword, admin.password);

  if (isSamePassword) {
    const error = new Error("New password must be different from the current password.");
    error.statusCode = 400;
    throw error;
  }

  admin.password = await bcrypt.hash(newPassword, 12);
  admin.tokenVersion += 1;

  await admin.save();

  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
  };
};

// Change admin email

export const changeAdminEmail = async (adminId, currentPassword, newEmail) => {
  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    typeof newEmail !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())
  ) {
    const error = new Error("A valid current password and new email are required.");
    error.statusCode = 400;
    throw error;
  }

  const admin = await Admin.findById(adminId).select("+password");

  if (!admin || !admin.isActive) {
    const error = new Error("Admin account not found.");
    error.statusCode = 404;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(currentPassword, admin.password);

  if (!isPasswordValid) {
    const error = new Error("Current password is incorrect.");
    error.statusCode = 401;
    throw error;
  }

  const normalizedEmail = newEmail.trim().toLowerCase();

  if (normalizedEmail === admin.email) {
    const error = new Error("New email must be different from the current email.");
    error.statusCode = 400;
    throw error;
  }

  const existingAdmin = await Admin.findOne({
    email: normalizedEmail,
    _id: { $ne: adminId },
  });

  if (existingAdmin) {
    const error = new Error("This email is already in use.");
    error.statusCode = 409;
    throw error;
  }

  const verificationToken = crypto.randomBytes(32).toString("hex");

  admin.pendingEmail = normalizedEmail;
  admin.emailVerificationToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");
  admin.emailVerificationExpires = new Date(Date.now() + 15 * 60 * 1000);

  await admin.save();

  const verificationUrl = new URL("/verify-email", env.adminFrontendUrl);

  verificationUrl.searchParams.set("token", verificationToken);

  try {
    await sendEmailVerificationEmail(normalizedEmail, verificationUrl.toString());
  } catch (error) {
    admin.pendingEmail = null;
    admin.emailVerificationToken = null;
    admin.emailVerificationExpires = null;
    await admin.save();

    throw error;
  }

  return {
    message: "Verification email sent. Your current email remains unchanged until verification.",
  };
};



export const verifyAdminEmail = async (token) => {
  if (typeof token !== "string" || !token.trim()) {
    const error = new Error("A valid email verification token is required.");
    error.statusCode = 400;
    throw error;
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const admin = await Admin.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: new Date() },
    isActive: true,
  }).select("+emailVerificationToken +emailVerificationExpires");

  if (!admin || !admin.pendingEmail) {
    const error = new Error("Invalid or expired email verification link.");
    error.statusCode = 400;
    throw error;
  }

  const existingAdmin = await Admin.findOne({
    email: admin.pendingEmail,
    _id: { $ne: admin._id },
  });

  if (existingAdmin) {
    const error = new Error("This email is already in use.");
    error.statusCode = 409;
    throw error;
  }

  admin.email = admin.pendingEmail;
  admin.pendingEmail = null;
  admin.emailVerificationToken = null;
  admin.emailVerificationExpires = null;
  admin.tokenVersion += 1;

  await admin.save();

  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
  };
};




export const createPasswordResetToken = async (email) => {
  if (typeof email !== "string" || !email.trim()) {
    const error = new Error("Email is required.");
    error.statusCode = 400;
    throw error;
  }

  const admin = await Admin.findOne({
    email: email.trim().toLowerCase(),
    isActive: true,
  });

  // Generic result prevents revealing whether an account exists.
  if (!admin) {
    return null;
  }

  const resetToken = crypto.randomBytes(32).toString("hex");

  admin.passwordResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");

  admin.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);

  await admin.save();

  return resetToken;
};




export const requestPasswordReset = async (email) => {
  const resetToken = await createPasswordResetToken(email);

  // Always allow the controller to return a generic response.
  if (!resetToken) {
    return;
  }

  const resetUrl = new URL("/reset-password", env.adminFrontendUrl);

  resetUrl.searchParams.set("token", resetToken);

  try {
    await sendPasswordResetEmail(email.trim().toLowerCase(), resetUrl.toString());
  } catch (error) {
    // Remove the unused token if email delivery fails.
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    await Admin.findOneAndUpdate(
      { passwordResetToken: hashedToken },
      {
        $set: {
          passwordResetToken: null,
          passwordResetExpires: null,
        },
      },
    );

    throw error;
  }
};



export const resetAdminPassword = async (token, newPassword) => {
  if (
    typeof token !== "string" ||
    !token.trim() ||
    typeof newPassword !== "string" ||
    newPassword.length < 8
  ) {
    const error = new Error(
      "A valid reset token and password of at least 8 characters are required.",
    );
    error.statusCode = 400;
    throw error;
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const admin = await Admin.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
    isActive: true,
  }).select("+password +passwordResetToken +passwordResetExpires");

  if (!admin) {
    const error = new Error("Invalid or expired password reset link.");
    error.statusCode = 400;
    throw error;
  }

  const isSamePassword = await bcrypt.compare(newPassword, admin.password);

  if (isSamePassword) {
    const error = new Error("New password must be different from the current password.");
    error.statusCode = 400;
    throw error;
  }

  admin.password = await bcrypt.hash(newPassword, 12);
  admin.tokenVersion += 1;
  admin.passwordResetToken = null;
  admin.passwordResetExpires = null;

  await admin.save();
};


