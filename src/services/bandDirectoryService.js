import BandDirectory from "../models/BandDirectory.js";
import { deleteImage } from "./cloudinaryService.js";
// Escape special regex characters in search input
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Normalise band names
const normalizeBandName = (name) => name.trim().replace(/\s+/g, " ").toLowerCase();

// Validate BandDirectory update payload
const validateBandUpdateData = (updateData) => {
  if (!updateData || typeof updateData !== "object" || Array.isArray(updateData)) {
    const error = new Error("Invalid band update data.");
    error.statusCode = 400;
    throw error;
  }

  const allowedFields = ["name", "linkUrl", "logo"];

  const invalidFields = Object.keys(updateData).filter((field) => !allowedFields.includes(field));

  if (invalidFields.length > 0) {
    const error = new Error(`These fields cannot be updated: ${invalidFields.join(", ")}`);
    error.statusCode = 400;
    throw error;
  }

  if (Object.keys(updateData).length === 0) {
    const error = new Error("At least one field must be provided for update.");
    error.statusCode = 400;
    throw error;
  }

  if ("logo" in updateData && updateData.logo !== null) {
    const logo = updateData.logo;

    if (typeof logo !== "object" || Array.isArray(logo)) {
      const error = new Error("Logo must be a valid object or null.");
      error.statusCode = 400;
      throw error;
    }

    const allowedLogoFields = ["url", "publicId"];

    const invalidLogoFields = Object.keys(logo).filter(
      (field) => !allowedLogoFields.includes(field),
    );

    if (invalidLogoFields.length > 0) {
      const error = new Error(`Invalid fields in logo: ${invalidLogoFields.join(", ")}`);
      error.statusCode = 400;
      throw error;
    }

    if (
      typeof logo.url !== "string" ||
      !logo.url.trim() ||
      typeof logo.publicId !== "string" ||
      !logo.publicId.trim()
    ) {
      const error = new Error("Logo must contain both a valid URL and public ID.");
      error.statusCode = 400;
      throw error;
    }
  }
};

// Search bands for autocomplete
export const searchBands = async (query) => {
  const searchTerm = query?.trim();

  if (!searchTerm || searchTerm.length < 2) {
    return [];
  }

  return BandDirectory.find({
    name: {
      $regex: escapeRegex(searchTerm),
      $options: "i",
    },
  })
    .select("name linkUrl logo")
    .sort({ name: 1 })
    .limit(10)
    .lean();
};

// Get all directory entries
export const getAllBands = async () => {
  return BandDirectory.find().sort({ name: 1 }).lean();
};

// Get one band by ID
export const getBandById = async (bandId) => {
  const band = await BandDirectory.findById(bandId);

  if (!band) {
    const error = new Error("Band not found");
    error.statusCode = 404;
    throw error;
  }

  return band;
};

// Edit a directory entry
export const updateBand = async (bandId, updateData) => {
  validateBandUpdateData(updateData);

  const allowedFields = ["name", "linkUrl", "logo"];
  const updates = {};

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      updates[field] = updateData[field];
    }
  }

  if (updates.name) {
    updates.name = updates.name.trim().replace(/\s+/g, " ");
    updates.normalizedName = normalizeBandName(updates.name);
  }

  try {
    const updatedBand = await BandDirectory.findByIdAndUpdate(
      bandId,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedBand) {
      const error = new Error("Band not found");
      error.statusCode = 404;
      throw error;
    }

    return updatedBand;
  } catch (error) {
    if (error.code === 11000) {
      const duplicateError = new Error("A band with this name already exists in BandDirectory.");
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};

// Delete a directory entry
export const deleteBand = async (bandId) => {
  const deletedBand = await BandDirectory.findByIdAndDelete(bandId);

  if (!deletedBand) {
    const error = new Error("Band not found");
    error.statusCode = 404;
    throw error;
  }

  // Delete associated logo from Cloudinary
  if (deletedBand.logo?.publicId) {
    try {
      await deleteImage(deletedBand.logo.publicId);
    } catch (error) {
      console.error(
        "Failed to delete band logo from Cloudinary:",
        error.message,
      );
    }
  }

  return deletedBand;
};
