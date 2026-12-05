import { Router } from "express";

import { login, changePassword, changeEmail } from "../../controllers/authController.js";

import authMiddleware from "../../middleware/authMiddleware.js";
import loginRateLimiter from "../../middleware/loginRateLimiter.js";

const router = Router();

// Public login
router.post("/login", loginRateLimiter, login);

// Protected credential management
router.patch("/change-password", authMiddleware, changePassword);
router.patch("/change-email", authMiddleware, changeEmail);

export default router;
