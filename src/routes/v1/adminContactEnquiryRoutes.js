import { Router } from "express";
import {
  listContactEnquiries,
  getContactEnquiry,
  changeContactEnquiryStatus,
  archiveEnquiry,
} from "../../controllers/contactEnquiryController.js";
import authMiddleware from "../../middleware/authMiddleware.js";

const router = Router();

// All routes below require admin authentication.
router.use(authMiddleware);

// GET all enquiries with pagination, filters and search
router.get("/", listContactEnquiries);

// GET one enquiry (automatically marks new enquiries as read)
router.get("/:id", getContactEnquiry);

// UPDATE enquiry status
router.patch("/:id/status", changeContactEnquiryStatus);

// ARCHIVE an enquiry
router.patch("/:id/archive", archiveEnquiry);

export default router;
