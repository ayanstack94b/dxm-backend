import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import env from "../config/env.js";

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
    newPassword.length < 4
  ) {
    const error = new Error(
      "Current password and a new password of at least 4 characters are required.",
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

  const existingAdmin = await Admin.findOne({
    email: normalizedEmail,
    _id: { $ne: adminId },
  });

  if (existingAdmin) {
    const error = new Error("This email is already in use.");
    error.statusCode = 409;
    throw error;
  }

  admin.email = normalizedEmail;
  admin.tokenVersion += 1;

  await admin.save();

  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
  };
};
