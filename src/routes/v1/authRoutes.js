import { Router } from "express";

import {
  login,
  changePassword,
  changeEmail,
  forgotPassword,
  resetPassword,
  verifyEmail,
} from "../../controllers/authController.js";

import authMiddleware from "../../middleware/authMiddleware.js";
import loginRateLimiter from "../../middleware/loginRateLimiter.js";
import passwordResetRateLimiter from "../../middleware/passwordResetRateLimiter.js";

const router = Router();

// Public authentication
router.post("/login", loginRateLimiter, login);
router.post("/forgot-password", passwordResetRateLimiter, forgotPassword);
router.post("/reset-password", passwordResetRateLimiter, resetPassword);
router.post("/verify-email", passwordResetRateLimiter, verifyEmail);

// Protected credential management
router.patch("/change-password", authMiddleware, changePassword);
router.patch("/change-email", authMiddleware, changeEmail);

export default router;
