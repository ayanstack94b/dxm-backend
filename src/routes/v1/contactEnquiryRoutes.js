import { Router } from "express";
import { submitContactEnquiry } from "../../controllers/contactEnquiryController.js";
import contactEnquiryRateLimiter from "../../middleware/contactEnquiryRateLimiter.js";

const router = Router();

router.post("/", contactEnquiryRateLimiter, submitContactEnquiry);

export default router;
