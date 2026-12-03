import {
  searchBands,
  getAllBands as getAllBandsService,
  getBandById,
  updateBand as updateBandService,
  deleteBand as deleteBandService,
} from "../services/bandDirectoryService.js";

// Search bands for autocomplete
export const searchBandSuggestions = async (req, res, next) => {
  try {
    const { q } = req.query;

    const bands = await searchBands(q);

    res.status(200).json({
      success: true,
      count: bands.length,
      data: bands,
    });
  } catch (error) {
    next(error);
  }
};

// Get all bands
export const getAllBands = async (req, res, next) => {
  try {
    const bands = await getAllBandsService();

    res.status(200).json({
      success: true,
      count: bands.length,
      data: bands,
    });
  } catch (error) {
    next(error);
  }
};

// Get a single band
export const getBand = async (req, res, next) => {
  try {
    const band = await getBandById(req.params.id);

    res.status(200).json({
      success: true,
      data: band,
    });
  } catch (error) {
    next(error);
  }
};

// Update a band
export const updateBand = async (req, res, next) => {
  try {
    const band = await updateBandService(req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: "Band updated successfully",
      data: band,
    });
  } catch (error) {
    next(error);
  }
};

// Delete a band
export const deleteBand = async (req, res, next) => {
  try {
    await deleteBandService(req.params.id);

    res.status(200).json({
      success: true,
      message: "Band deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
