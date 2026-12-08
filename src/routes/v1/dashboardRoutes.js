import { Router } from "express";

import authMiddleware from "../../middleware/authMiddleware.js";
import { getDashboardOverview } from "../../controllers/dashboardController.js";

const router = Router();

// Protect all dashboard routes
router.use(authMiddleware);

// Get admin dashboard overview
router.get("/overview", getDashboardOverview);

export default router;
