import { Router } from "express";

import {createEvent,getEvents,getEventById,updateEvent,deleteEvent} from "../../controllers/eventController.js";
import validateObjectId from "../../middleware/validateObjectId.js";
import authMiddleware from "../../middleware/authMiddleware.js";
import { uploadImage } from "../../services/cloudinaryService.js";
import upload, { validateImageContent } from "../../middleware/uploadMiddleware.js";



const router = Router();
router.use(authMiddleware);

// Get all events, including drafts and archived events
router.get("/", getEvents);


// Upload event poster
router.post(
  "/upload-poster",
  upload.single("poster"),
  validateImageContent,
  async (req, res, next) => {
    try {
      if (!req.file) {
        const error = new Error("Event poster is required.");
        error.statusCode = 400;
        throw error;
      }

      const image = await uploadImage(req.file.buffer, "dxm/events");

      res.status(200).json({
        success: true,
        message: "Event poster uploaded successfully.",
        image,
      });
    } catch (error) {
      next(error);
    }
  },
);



// Get a single event by ID
router.get("/:id", validateObjectId, getEventById);

// Create a Gig or Tour
router.post("/", createEvent);

// Update an event
router.patch("/:id", validateObjectId, updateEvent);

// Delete an event
router.delete("/:id", validateObjectId, deleteEvent);

export default router;
