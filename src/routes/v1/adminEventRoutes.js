import { Router } from "express";

import {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
} from "../../controllers/eventController.js";

import validateObjectId from "../../middleware/validateObjectId.js";
import authMiddleware from "../../middleware/authMiddleware.js";


const router = Router();
router.use(authMiddleware);

// Get all events, including drafts and archived events
router.get("/", getEvents);

// Get a single event by ID
router.get("/:id", validateObjectId, getEventById);

// Create a Gig or Tour
router.post("/", createEvent);

// Update an event
router.patch("/:id", validateObjectId, updateEvent);

// Delete an event
router.delete("/:id", validateObjectId, deleteEvent);

export default router;
