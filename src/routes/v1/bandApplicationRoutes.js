import { Router } from "express";

import {
  createBandApplication,
  getApplications,
  updateApplicationStatus,
} from "../../controllers/bandApplicationController.js";

import authMiddleware from "../../middleware/authMiddleware.js";

const router = Router();

// Public band application submission
router.post("/", createBandApplication);

// Protected admin routes
router.get("/", authMiddleware, getApplications);

router.patch("/:applicationId/status", authMiddleware, updateApplicationStatus);

export default router;
