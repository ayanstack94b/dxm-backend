import express from "express";
import authMiddleware from "../../middleware/authMiddleware.js";
import upload, { validateImageContent } from "../../middleware/uploadMiddleware.js";

import {
  getPublicBanners,
  getAllBanners,
  getBannerById,
  uploadBannerImage,
  createBanner,
  updateBanner,
  deleteBanner,
} from "../../controllers/bannerController.js";

const router = express.Router();

// Public route
router.get("/", getPublicBanners);

// Protected admin routes
router.use("/admin", authMiddleware);

router.get("/admin", getAllBanners);
router.get("/admin/:id", getBannerById);

router.post(
  "/admin/upload-image",
  upload.single("banner"),
  validateImageContent,
  uploadBannerImage,
);

router.post("/admin", createBanner);
router.patch("/admin/:id", updateBanner);
router.delete("/admin/:id", deleteBanner);

export default router;
