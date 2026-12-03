import mongoose from "mongoose";
import Event from "../models/Event.js";
import BandDirectory from "../models/BandDirectory.js";

// Normalise band names to prevent case and spacing duplicates
const normalizeBandName = (name) => name.trim().replace(/\s+/g, " ").toLowerCase();

// Save new bands without overwriting existing directory entries
const saveBandsToDirectory = async (bands, session) => {
  const uniqueBands = new Map();

  for (const band of bands) {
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
      {
        $setOnInsert: band,
      },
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
  return eventData.type === "gig" ? eventData.lineup || [] : eventData.bands || [];
};

// Create a Gig or Tour
export const createEvent = async (eventData) => {
  const session = await mongoose.startSession();

  try {
    let createdEvent;

    await session.withTransaction(async () => {
      const event = new Event(eventData);

      await event.save({ session });

      const bands = getEventBands(eventData);

      await saveBandsToDirectory(bands, session);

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

    await session.withTransaction(async () => {
      const event = await Event.findById(eventId).session(session);

      if (!event) {
        const error = new Error("Event not found");
        error.statusCode = 404;
        throw error;
      }

      // Prevent changing an existing event's type
      if (updateData.type && updateData.type !== event.type) {
        const error = new Error("Event type cannot be changed after creation.");
        error.statusCode = 400;
        throw error;
      }

      event.set(updateData);

      await event.save({ session });

      const bands = getEventBands(event);

      await saveBandsToDirectory(bands, session);

      updatedEvent = event;
    });

    return updatedEvent;
  } finally {
    await session.endSession();
  }
};
