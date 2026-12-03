import { Router } from "express";

import {
  searchBandSuggestions,
  getAllBands,
  getBand,
  updateBand,
  deleteBand,
} from "../../controllers/bandDirectoryController.js";
import validateObjectId from "../../middleware/validateObjectId.js";
const router = Router();

// Band autocomplete
router.get("/search", searchBandSuggestions);

// Get all bands
router.get("/", getAllBands);

// Get a single band
router.get("/:id", validateObjectId, getBand);


// Update a band
router.patch("/:id", validateObjectId, updateBand);

// Delete a band
router.delete("/:id", validateObjectId, deleteBand);

export default router;
