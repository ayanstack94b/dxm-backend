import mongoose from "mongoose";
import Banner from "../models/Banner.js";
import { uploadImage, deleteImage } from "./cloudinaryService.js";

// Get published banners for the public website by category
export const getPublicBanners = async (category = "events") => {
  return Banner.find({
    category,
    status: "published",
  })
    .sort({ displayOrder: 1, createdAt: -1 })
    .select("-__v")
    .lean();
};

// Get all banners for admin dashboard by category
export const getAllBanners = async (category = "events") => {
  return Banner.find({ category }).sort({ displayOrder: 1, createdAt: -1 }).select("-__v").lean();
};

// Get a single banner by ID
export const getBannerById = async (bannerId) => {
  if (!mongoose.Types.ObjectId.isValid(bannerId)) {
    const error = new Error("Invalid banner ID.");
    error.statusCode = 400;
    throw error;
  }

  const banner = await Banner.findById(bannerId).select("-__v").lean();

  if (!banner) {
    const error = new Error("Banner not found.");
    error.statusCode = 404;
    throw error;
  }

  return banner;
};

// Upload banner image to Cloudinary
export const uploadBannerImage = async (fileBuffer) => {
  return uploadImage(fileBuffer, "dxm/banners");
};

// Create a banner
export const createBanner = async (bannerData) => {
  const banner = await Banner.create(bannerData);

  return banner.toObject();
};

// Update a banner
export const updateBanner = async (bannerId, updateData) => {
  const banner = await Banner.findById(bannerId);

  if (!banner) {
    const error = new Error("Banner not found.");
    error.statusCode = 404;
    throw error;
  }

  let oldImagePublicId = null;

  if (updateData.image && updateData.image.publicId !== banner.image?.publicId) {
    oldImagePublicId = banner.image?.publicId || null;
  }

  const { category, ...rest } = updateData;

  Object.assign(banner, rest);

  if (category !== undefined) {
    banner.category = category;
  }

  const updatedBanner = await banner.save();

  if (oldImagePublicId) {
    await deleteImage(oldImagePublicId);
  }

  return updatedBanner.toObject();
};

// Permanently delete a banner and its Cloudinary image
export const deleteBanner = async (bannerId) => {
  const banner = await Banner.findById(bannerId);

  if (!banner) {
    const error = new Error("Banner not found.");
    error.statusCode = 404;
    throw error;
  }

  await Banner.deleteOne({ _id: bannerId });

  if (banner.image?.publicId) {
    try {
      await deleteImage(banner.image.publicId);
    } catch (error) {
      console.error("Failed to delete banner image from Cloudinary:", error);
    }
  }

  return { deleted: true };
};
