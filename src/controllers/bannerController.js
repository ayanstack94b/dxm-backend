import {
  getPublicBanners as fetchPublicBanners,
  getAllBanners as fetchAllBanners,
  getBannerById as fetchBannerById,
  uploadBannerImage as uploadImage,
  createBanner as createBannerService,
  updateBanner as updateBannerService,
  deleteBanner as deleteBannerService,
} from "../services/bannerService.js";

// Get published banners for the public website
export const getPublicBanners = async (req, res, next) => {
  try {
    const category = req.query.category || "events";

    if (!["events", "gallery"].includes(category)) {
      const error = new Error("Invalid banner category.");
      error.statusCode = 400;
      throw error;
    }

    const banners = await fetchPublicBanners(category);

    res.status(200).json({
      success: true,
      count: banners.length,
      banners,
    });
  } catch (error) {
    next(error);
  }
};

// Get all banners for admin dashboard
export const getAllBanners = async (req, res, next) => {
  try {
    const category = req.query.category || "events";

    if (!["events", "gallery"].includes(category)) {
      const error = new Error("Invalid banner category.");
      error.statusCode = 400;
      throw error;
    }

    const banners = await fetchAllBanners(category);

    res.status(200).json({
      success: true,
      count: banners.length,
      banners,
    });
  } catch (error) {
    next(error);
  }
};

// Get a single banner
export const getBannerById = async (req, res, next) => {
  try {
    const banner = await fetchBannerById(req.params.id);

    res.status(200).json({
      success: true,
      banner,
    });
  } catch (error) {
    next(error);
  }
};

// Upload banner image
export const uploadBannerImage = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Please select a banner image.");
      error.statusCode = 400;
      throw error;
    }

    const image = await uploadImage(req.file.buffer);

    res.status(200).json({
      success: true,
      message: "Banner image uploaded successfully.",
      image,
    });
  } catch (error) {
    next(error);
  }
};

// Create a banner
export const createBanner = async (req, res, next) => {
  try {
    const banner = await createBannerService(req.body);

    res.status(201).json({
      success: true,
      message: "Banner created successfully.",
      banner,
    });
  } catch (error) {
    next(error);
  }
};

// Update a banner
export const updateBanner = async (req, res, next) => {
  try {
    const banner = await updateBannerService(req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: "Banner updated successfully.",
      banner,
    });
  } catch (error) {
    next(error);
  }
};

// Permanently delete a banner
export const deleteBanner = async (req, res, next) => {
  try {
    await deleteBannerService(req.params.id);

    res.status(200).json({
      success: true,
      message: "Banner deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
