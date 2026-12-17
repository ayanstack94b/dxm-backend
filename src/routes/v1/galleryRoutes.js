import express from "express";
import authMiddleware from "../../middleware/authMiddleware.js";

import { uploadGallery, validateGalleryImageContents } from "../../middleware/uploadMiddleware.js";

import {
  getPublicGallery,
  getPublishedGalleryEvents,
  uploadGalleryPhotos,
  deleteGalleryPhoto,
} from "../../controllers/galleryController.js";

const router = express.Router();

// Public Gallery route
router.get("/", getPublicGallery);

// Protected admin routes
router.use("/admin", authMiddleware);

// Get published Events for Admin dropdown
router.get("/admin/events", getPublishedGalleryEvents);

// Bulk upload Gallery photographs
router.post(
  "/admin/upload-images",
  uploadGallery.array("images", 15),
  validateGalleryImageContents,
  uploadGalleryPhotos,
);

// Delete an individual Gallery photograph
router.delete("/admin/:id", deleteGalleryPhoto);

export default router;
