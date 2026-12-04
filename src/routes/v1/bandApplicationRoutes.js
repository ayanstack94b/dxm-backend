import { Router } from "express";

import { createBandApplication } from "../../controllers/bandApplicationController.js";

const router = Router();

// Public band application submission
router.post("/", createBandApplication);

export default router;
