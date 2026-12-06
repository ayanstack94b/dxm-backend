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

    const [scheme, token, ...extraParts] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token || extraParts.length > 0) {
      const error = new Error("Invalid authentication header.");
      error.statusCode = 401;
      throw error;
    }

    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded.adminId !== "string" ||
      !Number.isInteger(decoded.tokenVersion) ||
      decoded.tokenVersion < 0
    ) {
    const error = new Error("Invalid authentication token.");
    error.statusCode = 401;
    throw error;
  }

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
