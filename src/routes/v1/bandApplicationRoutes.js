import { Router } from "express";

import {
  createBandApplication,
  getApplications,
  updateApplicationStatus,
} from "../../controllers/bandApplicationController.js";

import authMiddleware from "../../middleware/authMiddleware.js";
import { uploadImage } from "../../services/cloudinaryService.js";
import upload, { validateImageContent } from "../../middleware/uploadMiddleware.js";


const router = Router();

// Public band application submission
router.post("/", createBandApplication);



// Protected band logo upload
router.post(
  "/upload-logo",
  authMiddleware,
  upload.single("logo"),
  validateImageContent,
  async (req, res, next) => {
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
  },
);




// Protected admin routes
router.get("/", authMiddleware, getApplications);

router.patch("/:applicationId/status", authMiddleware, updateApplicationStatus);

export default router;
