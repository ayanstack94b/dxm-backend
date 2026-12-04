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
  console.log("Admin found:", Boolean(admin));
  console.log("Admin active:", admin?.isActive);
  if (!admin || !admin.isActive) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, admin.password);
  console.log("Password valid:", isPasswordValid);
  if (!isPasswordValid) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  admin.lastLogin = new Date();
  await admin.save();

  const token = jwt.sign({ adminId: admin._id.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

  return {
    token,
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
    },
  };
};
