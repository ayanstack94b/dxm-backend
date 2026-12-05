import Event from "../models/Event.js";
import {
  createEvent as createEventService,
  updateEvent as updateEventService,
} from "../services/eventService.js";
import validateEventQuery from "../utils/validateEventQuery.js";
import { deleteImage } from "../services/cloudinaryService.js";


// Create a Gig or Tour
export const createEvent = async (req, res, next) => {
  try {
    const event = await createEventService(req.body);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};



// Get all events with optional filters and pagination (Admin)
export const getEvents = async (req, res, next) => {
  try {
    const { type, status } = req.query;

    // Validate event type
    if (type && !["gig", "tour"].includes(type)) {
      const error = new Error("Type must be either gig or tour.");
      error.statusCode = 400;
      throw error;
    }

    // Validate event status
    if (status && !["draft", "published", "archived"].includes(status)) {
      const error = new Error(
        "Status must be draft, published, or archived.",
      );
      error.statusCode = 400;
      throw error;
    }

    // Validate pagination and search
    const { currentPage, pageLimit, searchTerm } =
      validateEventQuery(req.query);

    const filter = {};

    if (type) {
      filter.type = type;
    }

    if (status) {
      filter.status = status;
    }

    if (searchTerm) {
      filter.title = {
        $regex: searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    const [events, total] = await Promise.all([
      Event.find(filter)
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageLimit)
        .limit(pageLimit)
        .lean(),

      Event.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: events,
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit),
      },
    });
  } catch (error) {
    next(error);
  }
};


// Get published events for the public website
export const getPublicEvents = async (req, res, next) => {
  try {
    const { type } = req.query;

    // Validate event type
    if (type && !["gig", "tour"].includes(type)) {
      const error = new Error("Type must be either gig or tour.");
      error.statusCode = 400;
      throw error;
    }

    // Validate pagination and search
    const { currentPage, pageLimit, searchTerm } =
      validateEventQuery(req.query);

    const filter = {
      status: "published",
    };

    if (type) {
      filter.type = type;
    }

    if (searchTerm) {
      filter.title = {
        $regex: searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    const [events, total] = await Promise.all([
      Event.find(filter)
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageLimit)
        .limit(pageLimit)
        .lean(),

      Event.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: events,
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit),
      },
    });
  } catch (error) {
    next(error);
  }
};



// Get one published event by slug for the public website
export const getPublicEventBySlug = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      slug: req.params.slug,
      status: "published",
    }).lean();

    if (!event) {
      const error = new Error("Event not found");
      error.statusCode = 404;
      throw error;
    }

    res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    next(error);
  }
};




// Get one event by ID
export const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      const error = new Error("Event not found");
      error.statusCode = 404;
      throw error;
    }

    res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

// Update an existing event
export const updateEvent = async (req, res, next) => {
  try {
    const event = await updateEventService(req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};


// Delete an event
export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);

    if (!event) {
      const error = new Error("Event not found");
      error.statusCode = 404;
      throw error;
    }

    if (event.poster?.publicId) {
      try {
        await deleteImage(event.poster.publicId);
      } catch (error) {
        console.error(
          "Failed to delete event poster from Cloudinary:",
          error.message,
        );
      }
    }

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};