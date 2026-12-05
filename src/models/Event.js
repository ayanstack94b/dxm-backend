import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

// Reusable image structure for Cloudinary
const imageSchema = new Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    publicId: {
      type: String,
      required: true,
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
      required: true,
      trim: true,
      validate: {
        validator: (value) => /^https?:\/\/\S+$/i.test(value),
        message: "Band link must be a valid HTTP or HTTPS URL.",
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
      required: function () {
        return this.parent().type === "gig";
      },
      trim: true,
    },
    city: {
      type: String,
      required: function () {
        return this.parent().type === "gig";
      },
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
  },
  { _id: false },
);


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



// Individual tour stop
const tourStopSchema = new Schema(
  {
    city: {
      type: String,
      required: true,
      trim: true,
    },
    eventName: {
      type: String,
      trim: true,
      default: "",
    },

    date: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: isValidDateOnly,
        message: "Tour stop date must be a valid date in YYYY-MM-DD format.",
      },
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

    description: {
      type: String,
      trim: true,
      default: "",
    },

    poster: {
      type: imageSchema,
      required: true,
    },

    // Gig-specific fields
    startDateTime: {
      type: Date,
      required: function () {
        return this.type === "gig";
      },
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
            Intl.DateTimeFormat(undefined, { timeZone: value });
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
      required: function () {
        return this.type === "gig";
      },
    },

    lineup: {
      type: [bandSchema],
      default: [],
      validate: {
        validator: function (bands) {
          return this.type !== "gig" || bands.length > 0;
        },
        message: "A gig must have at least one band in its lineup.",
      },
    },

    // Tour-specific fields
    bands: {
      type: [bandSchema],
      default: [],
      validate: {
        validator: function (bands) {
          return this.type !== "tour" || bands.length > 0;
        },
        message: "A tour must have at least one participating band.",
      },
    },

    stops: {
      type: [tourStopSchema],
      default: [],
      validate: {
        validator: function (stops) {
          return this.type !== "tour" || stops.length > 0;
        },
        message: "A tour must have at least one stop.",
      },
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
  },
  {
    timestamps: true,
  },
);

// Prevent gig and tour documents from containing each other's fields
eventSchema.pre("validate", function () {
  if (this.type === "gig") {
    if (this.bands.length > 0 || this.stops.length > 0) {
      this.invalidate(
        "type",
        "A gig cannot contain tour-specific fields (bands or stops).",
      );
    }
  }

  if (this.type === "tour") {
    if (
      this.startDateTime ||
      this.endDateTime ||
      this.venue ||
      this.lineup.length > 0
    ) {
      this.invalidate(
        "type",
        "A tour cannot contain gig-specific fields (dates, venue or lineup).",
      );
    }
  }
});


// Indexes
eventSchema.index({ type: 1, status: 1, startDateTime: 1 });
eventSchema.index({ status: 1, createdAt: -1 });

const Event = models.Event || model("Event", eventSchema);

export default Event;