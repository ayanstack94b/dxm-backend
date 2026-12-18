import { Router } from "express";

import {
  getApplications,
  getApplicationById,
  updateApplicationStatus,
} from "../../controllers/bandApplicationController.js";

import authMiddleware from "../../middleware/authMiddleware.js";
import { uploadImage } from "../../services/cloudinaryService.js";
import upload, { validateImageContent } from "../../middleware/uploadMiddleware.js";

const router = Router();

// All routes in this file require admin authentication
router.use(authMiddleware);

// Get all band applications
router.get("/", getApplications);

// Get a single band application
router.get("/:applicationId", getApplicationById);

// Update application status
router.patch("/:applicationId/status", updateApplicationStatus);

// Protected band logo upload (legacy endpoint)
router.post("/upload-logo", upload.single("logo"), validateImageContent, async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Band logo is required.");
      error.statusCode = 400;
      throw error;
    }

    const image = await uploadImage(req.file.buffer, "dxm/band-logos");

    res.status(200).json({
      success: true,
      message: "Band logo uploaded successfully.",
      image,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
