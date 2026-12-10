import mongoose from "mongoose";
import Event from "../models/Event.js";
import BandDirectory from "../models/BandDirectory.js";
import { deleteImage } from "./cloudinaryService.js";

const normalizeBandName = (name) => name.trim().replace(/\s+/g, " ").toLowerCase();

const generateUniqueSlug = async (title, session) => {
  const baseSlug =
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "event";

  let slug = baseSlug;
  let counter = 2;

  while (await Event.exists({ slug }).session(session)) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
};

// Save bands with valid links without overwriting existing directory entries
const saveBandsToDirectory = async (bands, session) => {
  const uniqueBands = new Map();

  for (const band of bands) {
    // Band Directory requires a link
    if (!band.bandName?.trim() || !band.linkUrl?.trim()) {
      continue;
    }

    const normalizedName = normalizeBandName(band.bandName);

    if (!uniqueBands.has(normalizedName)) {
      uniqueBands.set(normalizedName, {
        name: band.bandName.trim(),
        normalizedName,
        linkUrl: band.linkUrl.trim(),
      });
    }
  }

  for (const band of uniqueBands.values()) {
    await BandDirectory.updateOne(
      { normalizedName: band.normalizedName },
      { $setOnInsert: band },
      {
        upsert: true,
        runValidators: true,
        session,
      },
    );
  }
};

// Get bands according to event type
const getEventBands = (eventData) => {
  if (eventData.type === "tour") {
    return eventData.bands || [];
  }

  // Prefer the new program structure when available
  if (eventData.program?.length > 0) {
    return eventData.program
      .filter((entry) => entry.type === "band")
      .map((entry) => ({
        bandName: entry.name,
        linkUrl: entry.linkUrl,
      }));
  }

  // Temporary fallback for legacy gig records
  return eventData.lineup || [];
};

const enforceFeaturedGigLimit = async (session, currentEventId = null) => {
  const filter = {
    type: "gig",
    isFeatured: true,
  };

  if (currentEventId) {
    filter._id = { $ne: currentEventId };
  }

  const featuredCount = await Event.countDocuments(filter).session(session);

  if (featuredCount >= 3) {
    const error = new Error(
      "You can only feature 3 gigs at a time. Please remove one of the previously featured gigs.",
    );

    error.statusCode = 400;
    throw error;
  }
};

// Validate nested fields in event payloads
const validateNestedEventFields = (data) => {
  const nestedObjectFields = {
    poster: ["url", "publicId"],
    venue: ["name", "city", "address"],
    ticketing: ["platform", "customPlatformName", "url"],
  };

  const nestedArrayFields = {
    lineup: ["bandName", "linkUrl"],
    bands: ["bandName", "linkUrl"],
    stops: ["city", "eventName", "date", "ticketing"],
    program: ["type", "name", "linkUrl", "description", "startTime", "endTime"],
  };

  // Validate nested objects
  for (const [field, allowedKeys] of Object.entries(nestedObjectFields)) {
    if (field in data) {
      const value = data[field];

      if (!value || typeof value !== "object" || Array.isArray(value)) {
        const error = new Error(`${field} must be a valid object.`);

        error.statusCode = 400;
        throw error;
      }

      const invalidKeys = Object.keys(value).filter((key) => !allowedKeys.includes(key));

      if (invalidKeys.length > 0) {
        const error = new Error(`Invalid fields in ${field}: ${invalidKeys.join(", ")}`);

        error.statusCode = 400;
        throw error;
      }
    }
  }

  // Validate nested arrays
  for (const [field, allowedKeys] of Object.entries(nestedArrayFields)) {
    if (field in data) {
      const value = data[field];

      if (!Array.isArray(value)) {
        const error = new Error(`${field} must be an array.`);

        error.statusCode = 400;
        throw error;
      }

      for (const item of value) {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          const error = new Error(`Each item in ${field} must be a valid object.`);

          error.statusCode = 400;
          throw error;
        }

        const invalidKeys = Object.keys(item).filter((key) => !allowedKeys.includes(key));

        if (invalidKeys.length > 0) {
          const error = new Error(`Invalid fields in ${field}: ${invalidKeys.join(", ")}`);

          error.statusCode = 400;
          throw error;
        }
      }
    }
  }
};

// Validate fields allowed when creating an event
const validateEventCreateData = (eventData) => {
  if (!eventData || typeof eventData !== "object" || Array.isArray(eventData)) {
    const error = new Error("Invalid event creation data.");

    error.statusCode = 400;
    throw error;
  }

  const sharedFields = [
    "type",
    "title",
    "description",
    "poster",
    "timezone",
    "ticketing",
    "status",
    "isFeatured",
    "isFree",
  ];

  const typeSpecificFields =
    eventData.type === "gig"
      ? ["eventDate", "startDateTime", "endDateTime", "venue", "lineup", "program", "isFree"]
      : eventData.type === "tour"
        ? ["bands", "stops"]
        : [];

  const allowedFields = new Set([...sharedFields, ...typeSpecificFields]);

  const invalidFields = Object.keys(eventData).filter((field) => !allowedFields.has(field));

  if (invalidFields.length > 0) {
    const error = new Error(
      `These fields are not allowed for this event type: ${invalidFields.join(", ")}`,
    );

    error.statusCode = 400;
    throw error;
  }

  validateNestedEventFields(eventData);
};

// Validate fields allowed for event updates
const validateEventUpdateData = (updateData, eventType) => {
  if (!updateData || typeof updateData !== "object" || Array.isArray(updateData)) {
    const error = new Error("Invalid event update data.");

    error.statusCode = 400;
    throw error;
  }

  // Reject empty update requests
  if (Object.keys(updateData).length === 0) {
    const error = new Error("At least one field is required to update an event.");

    error.statusCode = 400;
    throw error;
  }

  const sharedFields = [
    "title",
    "description",
    "poster",
    "timezone",
    "ticketing",
    "status",
    "isFeatured",
    "isFree",
  ];

  const typeSpecificFields =
    eventType === "gig"
      ? ["eventDate", "startDateTime", "endDateTime", "venue", "program", "lineup"]
      : ["bands", "stops"];

  const allowedFields = new Set([...sharedFields, ...typeSpecificFields]);

  // Reject unsupported fields
  const invalidFields = Object.keys(updateData).filter((field) => !allowedFields.has(field));

  if (invalidFields.length > 0) {
    const error = new Error(`These fields cannot be updated: ${invalidFields.join(", ")}`);

    error.statusCode = 400;
    throw error;
  }

  // Require both poster fields when updating a poster
  if (updateData.poster !== undefined) {
    const { url, publicId } = updateData.poster || {};

    if (
      typeof url !== "string" ||
      !url.trim() ||
      typeof publicId !== "string" ||
      !publicId.trim()
    ) {
      const error = new Error("Both poster URL and public ID are required when updating a poster.");

      error.statusCode = 400;
      throw error;
    }
  }

  // Validate nested objects and arrays
  validateNestedEventFields(updateData);
};

// Create a Gig or Tour
export const createEvent = async (eventData) => {
  const session = await mongoose.startSession();

  try {
    let createdEvent;

    await session.withTransaction(async () => {
      validateEventCreateData(eventData);

      if (eventData.isFeatured === true) {
        if (!eventData.poster?.url?.trim() || !eventData.poster?.publicId?.trim()) {
          const error = new Error("A valid poster is required for featured events.");

          error.statusCode = 400;
          throw error;
        }
      }

      if (eventData.type === "gig" && eventData.isFeatured === true) {
        await enforceFeaturedGigLimit(session);
      }

      const slug = await generateUniqueSlug(eventData.title, session);

      const event = new Event({
        ...eventData,
        slug,
      });

      await event.save({ session });

      await saveBandsToDirectory(getEventBands(event), session);

      createdEvent = event;
    });

    return createdEvent;
  } finally {
    await session.endSession();
  }
};

// Update an existing Gig or Tour
export const updateEvent = async (eventId, updateData) => {
  const session = await mongoose.startSession();

  try {
    let updatedEvent;
    let oldPosterPublicId = null;
    let newPosterPublicId = null;

    await session.withTransaction(async () => {
      const event = await Event.findById(eventId).session(session);

      if (!event) {
        const error = new Error("Event not found");

        error.statusCode = 404;
        throw error;
      }

      if (updateData.type && updateData.type !== event.type) {
        const error = new Error("Event type cannot be changed after creation.");

        error.statusCode = 400;
        throw error;
      }

      validateEventUpdateData(updateData, event.type);

      if (event.type === "gig" && updateData.isFeatured === true && !event.isFeatured) {
        await enforceFeaturedGigLimit(session, event._id);
      }

      if (updateData.poster && updateData.poster.publicId !== event.poster?.publicId) {
        oldPosterPublicId = event.poster?.publicId || null;

        newPosterPublicId = updateData.poster.publicId;
      }

      // Merge nested objects to preserve existing fields
      const mergedUpdateData = { ...updateData };

      const nestedFields = ["venue", "ticketing"];

      for (const field of nestedFields) {
        if (updateData[field] !== undefined) {
          const existingValue = event.get(field);

          const existingObject = existingValue?.toObject
            ? existingValue.toObject()
            : existingValue || {};

          mergedUpdateData[field] = {
            ...existingObject,
            ...updateData[field],
          };
        }
      }

      event.set(mergedUpdateData);

      await event.save({ session });

      // Save bands from the new program or legacy lineup.
      // Tour bands continue using their existing structure.
      await saveBandsToDirectory(getEventBands(event), session);

      updatedEvent = event;
    });

    // Delete old poster only after successful transaction
    if (oldPosterPublicId && newPosterPublicId) {
      try {
        await deleteImage(oldPosterPublicId);
      } catch (error) {
        console.error("Failed to delete old event poster from Cloudinary:", error.message);
      }
    }

    return updatedEvent;
  } finally {
    await session.endSession();
  }
};
