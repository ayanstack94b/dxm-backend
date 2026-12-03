import { Router } from "express";

import { getPublicEvents, getPublicEventBySlug } from "../../controllers/eventController.js";

const router = Router();

// Get published events
router.get("/", getPublicEvents);

// Get one published event by slug
router.get("/:slug", getPublicEventBySlug);

export default router;
