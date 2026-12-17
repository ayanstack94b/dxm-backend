import {
  getPublicGallery as fetchPublicGallery,
  getPublishedGalleryEvents as fetchPublishedGalleryEvents,
  createGalleryPhotos,
  createStandaloneGalleryPhotos,
  deleteGalleryPhoto as deleteGalleryPhotoService,
} from "../services/galleryService.js";

import { uploadImage, deleteImage } from "../services/cloudinaryService.js";

// Get public Gallery photographs
export const getPublicGallery = async (req, res, next) => {
  try {
    const result = await fetchPublicGallery(req.query);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// Get published Events for Admin Gallery dropdown
export const getPublishedGalleryEvents = async (req, res, next) => {
  try {
    const events = await fetchPublishedGalleryEvents();

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    next(error);
  }
};

// Upload multiple Gallery photographs
export const uploadGalleryPhotos = async (req, res, next) => {
  const uploadedImages = [];

  try {
    if (!req.files || req.files.length === 0) {
      const error = new Error("Please select at least one photograph.");
      error.statusCode = 400;
      throw error;
    }

    const { eventId, photoDate } = req.body;

    // Upload images to Cloudinary
    for (const file of req.files) {
      const image = await uploadImage(file.buffer, "dxm/gallery");
      uploadedImages.push(image);
    }

    // Create Gallery database records
    let photos;

    if (eventId) {
      photos = await createGalleryPhotos(eventId, uploadedImages);
    } else {
      photos = await createStandaloneGalleryPhotos(uploadedImages, photoDate);
    }

    return res.status(201).json({
      success: true,
      message: `${photos.length} photographs uploaded successfully.`,
      count: photos.length,
      photos,
    });
  } catch (error) {
    // Clean up Cloudinary images if database creation fails
    for (const image of uploadedImages) {
      try {
        await deleteImage(image.publicId);
      } catch (cleanupError) {
        console.error("Gallery upload cleanup failed:", cleanupError.message);
      }
    }

    next(error);
  }
};

// Delete an individual Gallery photograph
export const deleteGalleryPhoto = async (req, res, next) => {
  try {
    const result = await deleteGalleryPhotoService(req.params.id);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
