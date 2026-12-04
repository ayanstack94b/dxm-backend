import { Router } from "express";
import authMiddleware from "../../middleware/authMiddleware.js";
import {
  searchBandSuggestions,
  getAllBands,
  getBand,
  updateBand,
  deleteBand,
} from "../../controllers/bandDirectoryController.js";
import validateObjectId from "../../middleware/validateObjectId.js";
const router = Router();

// Public band autocomplete
router.get("/search", searchBandSuggestions);

// Protected admin routes
router.get("/", authMiddleware, getAllBands);

router.get("/:id", authMiddleware, validateObjectId, getBand);

router.patch("/:id", authMiddleware, validateObjectId, updateBand);

router.delete("/:id", authMiddleware, validateObjectId, deleteBand);

export default router;