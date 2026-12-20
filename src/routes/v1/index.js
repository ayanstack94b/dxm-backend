import express from "express";
import eventRoutes from "./eventRoutes.js";
import bandDirectoryRoutes from "./bandDirectoryRoutes.js";
import adminEventRoutes from "./adminEventRoutes.js";
import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import bannerRoutes from "./bannerRoutes.js";
import galleryRoutes from "./galleryRoutes.js";
import bandApplicationRoutes from "./bandApplicationRoutes.js";
import adminBandApplicationRoutes from "./adminBandApplicationRoutes.js";
import contactEnquiryRoutes from "./contactEnquiryRoutes.js";
import adminContactEnquiryRoutes from "./adminContactEnquiryRoutes.js";
import subscriptionRoutes from "../subscription.routes.js";


const router = express.Router();

// Health check
router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "DXM India API is running",
  });
});

// Authentication
router.use("/auth", authRoutes);

// Band application management — protected admin routes first
router.use("/band-applications/admin", adminBandApplicationRoutes);

// Public band application submission
router.use("/band-applications", bandApplicationRoutes);

// Contact enquiry management — protected admin routes first
router.use("/contact-enquiries/admin", adminContactEnquiryRoutes);

// Public contact enquiry submission
router.use("/contact-enquiries", contactEnquiryRoutes);

// Newsletter subscriptions
router.use("/subscriptions", subscriptionRoutes);

// Admin event management — register before the public slug route
router.use("/events/admin", adminEventRoutes);

// Public event routes
router.use("/events", eventRoutes);

// Band directory management
router.use("/bands", bandDirectoryRoutes);

// Admin dashboard
router.use("/dashboard", dashboardRoutes);

// Banner management
router.use("/banners", bannerRoutes);

// Gallery management
router.use("/gallery", galleryRoutes);

export default router;
