import express from "express";

import eventRoutes from "./eventRoutes.js";
import bandDirectoryRoutes from "./bandDirectoryRoutes.js";
import adminEventRoutes from "./adminEventRoutes.js";
import bandApplicationRoutes from "./bandApplicationRoutes.js";
import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";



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

// Admin event management — register before the public slug route
router.use("/events/admin", adminEventRoutes);

// Public event routes
router.use("/events", eventRoutes);

// Band directory management
router.use("/bands", bandDirectoryRoutes);

// Public band application submissions
router.use("/applications", bandApplicationRoutes);

// Admin dashboard
router.use("/dashboard", dashboardRoutes);

export default router;
