import { Router } from "express";

import {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
} from "../../controllers/eventController.js";
import validateObjectId from "../../middleware/validateObjectId.js";

const router = Router();

// Create a Gig or Tour
router.post("/", createEvent);

// Get events with filters and pagination
router.get("/", getEvents);

// Get a single event
router.get("/:id", validateObjectId, getEventById);

// Update an event
router.patch("/:id", validateObjectId, updateEvent);

// Delete an event
router.delete("/:id", validateObjectId, deleteEvent);

export default router;
