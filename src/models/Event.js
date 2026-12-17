import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

// Validate YYYY-MM-DD dates
const isValidDateOnly = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
};

// Validate 12-hour time format
const isValidTime = (value) => {
  return !value || /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(value);
};

// Reusable image structure for Cloudinary
const imageSchema = new Schema(
  {
    url: {
      type: String,
      trim: true,
    },
    publicId: {
      type: String,
      trim: true,
    },
  },
  { _id: false },
);

// Band information embedded in an event
const bandSchema = new Schema(
  {
    bandName: {
      type: String,
      required: true,
      trim: true,
    },
    linkUrl: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => !value || /^https?:\/\/\S+$/i.test(value),
        message: "Band link must be a valid HTTP or HTTPS URL.",
      },
    },
  },
  { _id: false },
);

// Flexible gig program entry
const programSchema = new Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ["band", "activity"],
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    // Optional external link for any program entry
    linkUrl: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (value) => !value || /^https?:\/\/\S+$/i.test(value),
        message: "Program link must be a valid HTTP or HTTPS URL.",
      },
    },

    // Individual band or activity description
    description: {
      type: String,
      trim: true,
      default: "",
    },

    // Optional 12-hour time format: HH:MM AM/PM
    startTime: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: isValidTime,
        message: "Start time must follow HH:MM AM/PM format.",
      },
    },

    endTime: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: isValidTime,
        message: "End time must follow HH:MM AM/PM format.",
      },
    },
  },
  { _id: false },
);

// Venue information for a gig
const venueSchema = new Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
  },
  { _id: false },
);

// External ticketing information
const ticketingSchema = new Schema(
  {
    platform: {
      type: String,
      enum: ["BookMyShow", "SkillBox", "Paytm Insider", "Band Adda", "Sort My Scene", "Other"],
    },

    customPlatformName: {
      type: String,
      trim: true,
      required: function () {
        return this.platform === "Other";
      },
    },

    url: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => !value || /^https?:\/\/\S+$/i.test(value),
        message: "Ticketing URL must be a valid HTTP or HTTPS URL.",
      },
    },
  },
  { _id: false },
);

// Individual tour stop
const tourStopSchema = new Schema(
  {
    city: {
      type: String,
      trim: true,
    },

    eventName: {
      type: String,
      trim: true,
      default: "",
    },

    date: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => !value || isValidDateOnly(value),
        message: "Tour stop date must be a valid date in YYYY-MM-DD format.",
      },
    },

    ticketing: {
      type: ticketingSchema,
      default: undefined,
    },
  },
  { _id: false },
);

// Main Event Schema
const eventSchema = new Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ["gig", "tour"],
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Overall event description
    description: {
      type: String,
      trim: true,
      default: "",
    },

    poster: {
      type: imageSchema,
      default: undefined,
    },

    // Gig-specific fields
    eventDate: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => !value || isValidDateOnly(value),
        message: "Event date must be a valid date in YYYY-MM-DD format.",
      },
    },

    startDateTime: {
      type: Date,
    },

    endDateTime: {
      type: Date,
      default: null,
      validate: {
        validator: function (value) {
          return !value || !this.startDateTime || value > this.startDateTime;
        },
        message: "End date/time must be after the start date/time.",
      },
    },

    timezone: {
      type: String,
      default: "Asia/Kolkata",
      trim: true,
      validate: {
        validator: (value) => {
          try {
            Intl.DateTimeFormat(undefined, {
              timeZone: value,
            });
            return true;
          } catch {
            return false;
          }
        },
        message: "Please provide a valid IANA timezone.",
      },
    },

    venue: {
      type: venueSchema,
      default: undefined,
    },

    // New flexible gig program
    program: {
      type: [programSchema],
      default: [],
    },

    // LEGACY: Retained temporarily for existing gig records.
    // Remove after migrating existing lineup data to program.
    lineup: {
      type: [bandSchema],
      default: [],
    },

    // Tour-specific fields
    bands: {
      type: [bandSchema],
      default: [],
    },

    stops: {
      type: [tourStopSchema],
      default: [],
    },

    // Shared ticketing and status
    ticketing: {
      type: ticketingSchema,
      default: () => ({}),
    },

    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },

    isFeatured: {
      type: Boolean,
      default: false,
    },

    isFree: {
      type: Boolean,
      default: false,
    },
    // Total Gallery photographs associated with this event
    galleryPhotoCount: {
      type: Number,
      default: 0,
      min: 0,
      max: 15,
    },
  },
  {
    timestamps: true,
  },
);

// Validate event-specific fields
eventSchema.pre("validate", function () {
  if (this.type === "gig") {
    if (this.bands?.length > 0 || this.stops?.length > 0) {
      this.invalidate("type", "A gig cannot contain tour-specific fields (bands or stops).");
    }
  }

  if (this.type === "tour") {
    if (
      this.eventDate ||
      this.startDateTime ||
      this.endDateTime ||
      this.venue ||
      this.lineup?.length > 0 ||
      this.program?.length > 0
    ) {
      this.invalidate(
        "type",
        "A tour cannot contain gig-specific fields (dates, venue, lineup or program).",
      );
    }
  }

  if (this.isFeatured) {
    if (!this.poster?.url?.trim() || !this.poster?.publicId?.trim()) {
      this.invalidate("poster", "A valid poster is required for featured events.");
    }
  }
});

// Indexes
eventSchema.index({
  type: 1,
  status: 1,
  startDateTime: 1,
});

eventSchema.index({
  type: 1,
  status: 1,
  eventDate: 1,
});

eventSchema.index({
  status: 1,
  createdAt: -1,
});

const Event = models.Event || model("Event", eventSchema);

export default Event;
