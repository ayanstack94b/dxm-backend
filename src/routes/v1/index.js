import express from "express";

import eventRoutes from "./eventRoutes.js";
import bandDirectoryRoutes from "./bandDirectoryRoutes.js";

const router = express.Router();

// Health check
router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "DXM India API is running",
  });
});

// Event management
router.use("/events", eventRoutes);

// Band directory management
router.use("/bands", bandDirectoryRoutes);

export default router;
