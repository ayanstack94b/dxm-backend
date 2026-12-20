import { Router } from "express";
import {
  submitSubscription,
  listSubscriptions,
  changeSubscriptionStatus,
  removeSubscription,
} from "../controllers/subscription.controller.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

// PUBLIC: Subscribe to newsletter
router.post("/", submitSubscription);

// ADMIN: All routes below require authentication.
router.use("/admin", authMiddleware);

// ADMIN: Get subscribers
router.get("/admin", listSubscriptions);

// ADMIN: Update subscription status
router.patch("/admin/:id/status", changeSubscriptionStatus);

// ADMIN: Delete subscription
router.delete("/admin/:id", removeSubscription);

export default router;
