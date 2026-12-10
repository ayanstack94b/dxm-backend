import Event from "../models/Event.js";
import {
  createEvent as createEventService,
  updateEvent as updateEventService,
} from "../services/eventService.js";
import validateEventQuery from "../utils/validateEventQuery.js";
import { deleteImage } from "../services/cloudinaryService.js";

const getTodayInKolkata = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const dateParts = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
};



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
      Event.aggregate([
        { $match: filter },
        {
          $addFields: {
            sortDate: {
              $ifNull: [
                {
                  $cond: [
                    { $eq: ["$type", "tour"] },
                    { $arrayElemAt: ["$stops.date", 0] },
                    "$eventDate",
                  ],
                },
                "9999-12-31",
              ],
            },
          },
        },
        { $sort: { sortDate: 1, createdAt: -1 } },
        { $skip: (currentPage - 1) * pageLimit },
        { $limit: pageLimit },
        { $project: { sortDate: 0 } },
      ]),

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
    const { type, section } = req.query;

    // Validate event type
    if (type && !["gig", "tour"].includes(type)) {
      const error = new Error("Type must be either gig or tour.");
      error.statusCode = 400;
      throw error;
    }

    // Validate section
    if (section && !["featured", "upcoming", "past"].includes(section)) {
      const error = new Error(
        "Section must be featured, upcoming, or past.",
      );
      error.statusCode = 400;
      throw error;
    }

    const today = getTodayInKolkata();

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

    const pipeline = [
      { $match: filter },

      // Calculate sorting and ending dates
      {
        $addFields: {
          sortDate: {
            $ifNull: [
              {
                $cond: [
                  { $eq: ["$type", "tour"] },
                  { $arrayElemAt: ["$stops.date", 0] },
                  "$eventDate",
                ],
              },
              "9999-12-31",
            ],
          },
          eventEndDate: {
            $cond: [
              { $eq: ["$type", "tour"] },
              { $arrayElemAt: ["$stops.date", -1] },
              "$eventDate",
            ],
          },
        },
      },
    ];

    // Filter Featured, Upcoming and Past sections
    if (section) {
      const sectionFilter =
        section === "featured"
          ? {
              isFeatured: true,
              eventEndDate: { $gte: today },
            }
          : section === "upcoming"
            ? {
                isFeatured: false,
                eventEndDate: { $gte: today },
              }
            : {
                eventEndDate: { $lt: today },
              };

      pipeline.push({ $match: sectionFilter });
    }

    // Sort chronologically
    pipeline.push(
      { $sort: { sortDate: 1, createdAt: -1 } },
      { $skip: (currentPage - 1) * pageLimit },
      { $limit: pageLimit },
      { $project: { sortDate: 0, eventEndDate: 0 } },
    );

    const [events, total] = await Promise.all([
      Event.aggregate(pipeline),

      Event.aggregate([
        { $match: filter },
        {
          $addFields: {
            eventEndDate: {
              $cond: [
                { $eq: ["$type", "tour"] },
                { $arrayElemAt: ["$stops.date", -1] },
                "$eventDate",
              ],
            },
          },
        },
        ...(section
          ? [
              {
                $match:
                  section === "featured"
                    ? {
                        isFeatured: true,
                        eventEndDate: { $gte: today },
                      }
                    : section === "upcoming"
                      ? {
                          isFeatured: false,
                          eventEndDate: { $gte: today },
                        }
                      : {
                          eventEndDate: { $lt: today },
                        },
              },
            ]
          : []),
        { $count: "total" },
      ]),
    ]);

    const totalCount = total[0]?.total || 0;

    res.status(200).json({
      success: true,
      data: events,
      pagination: {
        total: totalCount,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(totalCount / pageLimit),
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