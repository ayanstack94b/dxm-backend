import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import env from "../config/env.js";

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const error = new Error("Authentication required.");
      error.statusCode = 401;
      throw error;
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, env.jwtSecret);

    const admin = await Admin.findById(decoded.adminId).select("-password");

    if (!admin || !admin.isActive || decoded.tokenVersion !== admin.tokenVersion) {
      const error = new Error("Admin account not found or inactive.");
      error.statusCode = 401;
      throw error;
    }

    req.admin = admin;

    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      error.statusCode = 401;
      error.message = "Invalid or expired authentication token.";
    }

    next(error);
  }
};

export default authMiddleware;
