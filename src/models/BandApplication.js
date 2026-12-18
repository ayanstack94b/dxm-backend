import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const isValidHttpUrl = (value) => {
  if (!value) {return false;}

  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
};

// Reusable external URL
const urlField = {
  type: String,
  trim: true,
  maxlength: 2048,
  validate: {
    validator: (value) => !value || isValidHttpUrl(value),
    message: "Please provide a valid HTTP or HTTPS URL.",
  },
};

// Reusable list of external URLs
const urlListSchema = new Schema(
  {
    label: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    url: {
      ...urlField,
      required: true,
    },
  },
  { _id: false },
);

// Main Band Application Schema
const bandApplicationSchema = new Schema(
  {
    // Application category
    // demo_submission = Record Label
    // touring_booking = Touring
    applicationType: {
      type: String,
      required: true,
      enum: ["demo_submission", "touring_booking"],
    },

    // Band information
    bandName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    country: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    genres: {
      type: [String],
      required: true,
      validate: {
        validator(genres) {
          return (
            genres.length >= 1 &&
            genres.length <= 10 &&
            genres.every(
              (genre) =>
                typeof genre === "string" && genre.trim().length > 0 && genre.trim().length <= 50,
            )
          );
        },
        message: "Enter at least one genre. Maximum 10 genres, each up to 50 characters.",
      },
    },

    introduction: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // Contact information
    contactPerson: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    officialEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },

    // External links
    instagramUrl: {
      ...urlField,
      default: "",
      validate: [
        {
          validator(value) {
            if (!value) {return true;}

            try {
              const url = new URL(value);

              return (
                url.protocol === "https:" &&
                ["instagram.com", "www.instagram.com"].includes(url.hostname) &&
                url.pathname.length > 1
              );
            } catch {
              return false;
            }
          },
          message: "Please provide a valid Instagram profile URL.",
        },
      ],
    },

    epkLink: {
      ...urlField,
      required: true,
    },

    musicLinks: {
      type: [urlListSchema],
      required: true,
      validate: {
        validator(links) {
          return links.length >= 1 && links.length <= 10;
        },
        message: "Provide at least one music link. Maximum 10 links.",
      },
    },

    albumLinks: {
      type: [urlListSchema],
      default: [],
      validate: {
        validator(links) {
          return links.length <= 10;
        },
        message: "Maximum 10 album links are allowed.",
      },
    },

    logoLink: {
      ...urlField,
      default: "",
    },

    socialLinks: {
      type: [urlListSchema],
      default: [],
      validate: {
        validator(links) {
          return links.length <= 10;
        },
        message: "Maximum 10 social links are allowed.",
      },
    },

    liveVideoLink: {
      ...urlField,
      default: "",
    },

    // Touring-specific information
    touringExperience: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    preferredRegions: {
      type: [String],
      default: [],
      enum: [
        "India",
        "South Asia",
        "Southeast Asia",
        "East Asia",
        "Middle East",
        "Europe",
        "United Kingdom",
        "North America",
        "South America",
        "Australia",
        "Africa",
        "Worldwide",
      ],
      validate: {
        validator(regions) {
          if (this.applicationType === "touring_booking") {
            return regions.length >= 1;
          }

          return true;
        },
        message: "Select at least one preferred touring region.",
      },
    },

    // Record Label-specific information
    releaseStatus: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    discography: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    upcomingReleases: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    partnershipGoals: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // Additional information
    additionalRequirements: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // Admin-only application management
    status: {
      type: String,
      enum: ["new", "reviewing", "replied", "accepted", "rejected"],
      default: "new",
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    repliedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    repliedAt: {
      type: Date,
      default: null,
    },

    // Used by the backend reminder system
    reminderDueAt: {
      type: Date,
      default: null,
    },

    lastReminderAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

// Indexes for admin dashboard filtering and reminders
bandApplicationSchema.index({ applicationType: 1, status: 1, createdAt: -1 });

bandApplicationSchema.index({ status: 1, reminderDueAt: 1 });

bandApplicationSchema.index({ officialEmail: 1 });

const BandApplication =
  models.BandApplication || model("BandApplication", bandApplicationSchema, "bandapplications");

export default BandApplication;
