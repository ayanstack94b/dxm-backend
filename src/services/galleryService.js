import mongoose from "mongoose";
import Event from "../models/Event.js";
import Gallery from "../models/Gallery.js";
import { deleteImage } from "./cloudinaryService.js";


const MAX_PHOTOS_PER_EVENT = 15;

// Validate the selected event
const getGalleryEvent = async (eventId) => {
  if (!mongoose.isValidObjectId(eventId)) {
    const error = new Error("Please select a valid event.");
    error.statusCode = 400;
    throw error;
  }

  const event = await Event.findById(eventId).lean();

  if (!event) {
    const error = new Error("The selected event could not be found.");
    error.statusCode = 404;
    throw error;
  }

  return event;
};

// Atomically reserve Gallery photo capacity
const reserveEventPhotoCapacity = async (eventId, photoCount, session) => {
  if (!Number.isInteger(photoCount) || photoCount < 1 || photoCount > MAX_PHOTOS_PER_EVENT) {
    const error = new Error("Please select between 1 and 15 photographs.");
    error.statusCode = 400;
    throw error;
  }

  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: "published",
      $expr: {
        $lte: [
          {
            $add: [{ $ifNull: ["$galleryPhotoCount", 0] }, photoCount],
          },
          MAX_PHOTOS_PER_EVENT,
        ],
      },
    },
    {
      $inc: {
        galleryPhotoCount: photoCount,
      },
    },
    {
      new: true,
      session,
    },
  ).lean();

 if (!event) {
   const existingEvent = await Event.findById(eventId).select("status").session(session).lean();

   if (!existingEvent) {
     const error = new Error("The selected event could not be found.");
     error.statusCode = 404;
     throw error;
   }

   if (existingEvent.status !== "published") {
     const error = new Error("Only published events can have Gallery photographs.");
     error.statusCode = 400;
     throw error;
   }

   const error = new Error(
     "This event has reached its limit of 15 photographs. No additional photographs can be uploaded.",
   );
   error.statusCode = 409;
   throw error;
 }

  return event;
};

const createGalleryPhotos = async (eventId, images) => {
  if (!Array.isArray(images) || images.length < 1 || images.length > 15) {
    const error = new Error("Please select between 1 and 15 photographs.");
    error.statusCode = 400;
    throw error;
  }

  for (const image of images) {
    if (!image?.url || !image?.publicId) {
      const error = new Error("One or more uploaded photographs are missing image information.");
      error.statusCode = 400;
      throw error;
    }
  }

  const session = await mongoose.startSession();

  let createdPhotos = [];

  try {
    await session.withTransaction(async () => {
      const event = await reserveEventPhotoCapacity(eventId, images.length, session);

      const eventDate = event.type === "gig" ? event.eventDate || "" : event.stops?.[0]?.date || "";

      const eventSnapshot = {
        title: event.title,
        slug: event.slug,
        type: event.type,
        date: eventDate,
        venueName: event.venue?.name || "",
        city: event.venue?.city || event.stops?.[0]?.city || "",
      };

      const galleryEntries = images.map((image) => ({
        image,
        event: event._id,
        eventSnapshot,
      }));

      createdPhotos = await Gallery.insertMany(galleryEntries, {
        session,
        ordered: true,
      });
    });

    return createdPhotos;
  } finally {
    await session.endSession();
  }
};

const createStandaloneGalleryPhotos = async (images, photoDate = null) => {
  if (!Array.isArray(images) || images.length < 1 || images.length > 15) {
    const error = new Error("Please select between 1 and 15 photographs.");
    error.statusCode = 400;
    throw error;
  }

  for (const image of images) {
    if (!image?.url || !image?.publicId) {
      const error = new Error("One or more uploaded photographs are missing image information.");
      error.statusCode = 400;
      throw error;
    }
  }

  let validatedPhotoDate = null;

  if (photoDate) {
    validatedPhotoDate = new Date(photoDate);

    if (Number.isNaN(validatedPhotoDate.getTime())) {
      const error = new Error("Please provide a valid photograph date.");
      error.statusCode = 400;
      throw error;
    }
  }

  const galleryEntries = images.map((image) => ({
    image,
    event: null,
    eventSnapshot: null,
    tourStop: null,
    photoDate: validatedPhotoDate,
  }));

  return Gallery.insertMany(galleryEntries, {
    ordered: true,
  });
};

const deleteGalleryPhoto = async (photoId) => {
  if (!mongoose.isValidObjectId(photoId)) {
    const error = new Error("Please select a valid photograph.");
    error.statusCode = 400;
    throw error;
  }

  const session = await mongoose.startSession();

  let deletedPhoto;

  try {
    await session.withTransaction(async () => {
      const photo = await Gallery.findById(photoId).session(session);

      if (!photo) {
        const error = new Error("The selected photograph could not be found.");
        error.statusCode = 404;
        throw error;
      }

      deletedPhoto = photo.toObject();

      await Gallery.deleteOne({ _id: photoId }, { session });

      if (photo.event) {
        await Event.updateOne(
          {
            _id: photo.event,
            galleryPhotoCount: { $gt: 0 },
          },
          {
            $inc: { galleryPhotoCount: -1 },
          },
          { session },
        );
      }
    });
  } finally {
    await session.endSession();
  }

  let cloudinaryDeleted = true;

  try {
    await deleteImage(deletedPhoto.image.publicId);
  } catch (error) {
    cloudinaryDeleted = false;
    console.error("Gallery Cloudinary cleanup failed:", error.message);
  }

  return {
    message: cloudinaryDeleted
      ? "Photograph deleted successfully."
      : "Photograph deleted from Gallery, but Cloudinary cleanup failed.",
    cloudinaryDeleted,
  };
};


const getPublishedGalleryEvents = async () => {
  const events = await Event.find({ status: "published" })
    .select("title slug type eventDate venue stops galleryPhotoCount")
    .sort({ createdAt: -1 })
    .lean();

  return events.map((event) => ({
    _id: event._id,
    title: event.title,
    slug: event.slug,
    type: event.type,
    date: event.type === "gig" ? event.eventDate || null : null,
    venue: event.venue?.name || null,
    city: event.type === "gig" ? event.venue?.city || null : null,
    stops:
      event.type === "tour"
        ? (event.stops || []).map((stop) => ({
            city: stop.city,
            eventName: stop.eventName,
            date: stop.date,
          }))
        : [],
    galleryPhotoCount: event.galleryPhotoCount || 0,
    remainingPhotoSlots: Math.max(0, 15 - (event.galleryPhotoCount || 0)),
  }));
};


const getPublicGallery = async (query) => {
  const {
    page = "1",
    limit = "12",
    search,
    year,
    event,
    photoType = "all",
    sort = "latest",
  } = query;

  const currentPage = Number(page);
  const pageLimit = Number(limit);

  if (!Number.isInteger(currentPage) || currentPage < 1) {
    const error = new Error("Page must be a positive integer.");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > 100) {
    const error = new Error("Limit must be between 1 and 100.");
    error.statusCode = 400;
    throw error;
  }

  if (search !== undefined && typeof search !== "string") {
    const error = new Error("Search must be a valid text value.");
    error.statusCode = 400;
    throw error;
  }

  const searchTerm = search?.trim() || "";

  if (searchTerm.length > 100) {
    const error = new Error("Search cannot exceed 100 characters.");
    error.statusCode = 400;
    throw error;
  }

  if (year !== undefined && !/^\d{4}$/.test(year)) {
    const error = new Error("Please select a valid year.");
    error.statusCode = 400;
    throw error;
  }

  if (event !== undefined && !mongoose.isValidObjectId(event)) {
    const error = new Error("Please select a valid event.");
    error.statusCode = 400;
    throw error;
  }

  if (!["latest", "oldest"].includes(sort)) {
    const error = new Error("Sort must be latest or oldest.");
    error.statusCode = 400;
    throw error;
  }

  if (!["all", "event", "standalone"].includes(photoType)) {
    const error = new Error("Photo type must be all, event or standalone.");
    error.statusCode = 400;
    throw error;
  }

  const filter = {};

  if (photoType === "event") {
    filter.event = { $ne: null };
  } else if (photoType === "standalone") {
    filter.event = null;
  }

  if (event) {
    filter.event = new mongoose.Types.ObjectId(event);
  }

  if (searchTerm) {
    const escapedSearch = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const searchConditions = [
      {
        "eventSnapshot.title": {
          $regex: escapedSearch,
          $options: "i",
        },
      },
    ];

    if (/^\d{4}$/.test(searchTerm)) {
      searchConditions.push({
        "eventSnapshot.date": {
          $regex: `^${searchTerm}-`,
        },
      });

      searchConditions.push({
        photoDate: {
          $gte: new Date(`${searchTerm}-01-01T00:00:00.000Z`),
          $lt: new Date(`${Number(searchTerm) + 1}-01-01T00:00:00.000Z`),
        },
      });
    }

    filter.$or = searchConditions;
  }

  if (year) {
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          {
            "eventSnapshot.date": {
              $regex: `^${year}-`,
            },
          },
          {
            photoDate: {
              $gte: new Date(`${year}-01-01T00:00:00.000Z`),
              $lt: new Date(`${Number(year) + 1}-01-01T00:00:00.000Z`),
            },
          },
        ],
      },
    ];
  }

  const sortDirection = sort === "latest" ? -1 : 1;

  const [photos, total] = await Promise.all([
    Gallery.aggregate([
      { $match: filter },
      {
        $addFields: {
          sortDate: {
            $ifNull: [
              {
                $dateFromString: {
                  dateString: "$eventSnapshot.date",
                  onError: null,
                  onNull: null,
                },
              },
              "$photoDate",
            ],
          },
        },
      },
      {
        $addFields: {
          hasSortDate: {
            $cond: [{ $eq: ["$sortDate", null] }, 1, 0],
          },
        },
      },
      {
        $sort: {
          hasSortDate: 1,
          sortDate: sortDirection,
          createdAt: -1,
        },
      },
      { $skip: (currentPage - 1) * pageLimit },
      { $limit: pageLimit },
      { $project: { sortDate: 0, hasSortDate: 0 } },
    ]),

    Gallery.countDocuments(filter),
  ]);

  return {
    photos,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
};

export {
  getGalleryEvent,
  reserveEventPhotoCapacity,
  createGalleryPhotos,
  getPublicGallery,
  getPublishedGalleryEvents,
  createStandaloneGalleryPhotos,
  deleteGalleryPhoto,
};
