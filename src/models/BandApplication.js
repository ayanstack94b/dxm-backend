import mongoose from "mongoose";

const bandApplicationSchema = new mongoose.Schema(
  {
    applicationType: {
      type: String,
      required: true,
      enum: ["demo_submission", "touring_booking"],
    },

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

    officialEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },

    instagramUrl: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator(value) {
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
    },

    epkLink: {
      type: String,
      trim: true,
      required: true,

      validate: {
        validator(value) {
          if (!value) {
            return true;
          }

          try {
            const url = new URL(value);

            return url.protocol === "https:" || url.protocol === "http:";
          } catch {
            return false;
          }
        },
        message: "EPK link must be a valid HTTP or HTTPS URL.",
      },
    },

    musicLink: {
      type: String,
      trim: true,
      required: true,
      validate: {
        validator(value) {
          if (!value) {
            return true;
          }

          try {
            const url = new URL(value);

            return url.protocol === "https:" || url.protocol === "http:";
          } catch {
            return false;
          }
        },
        message: "Music link must be a valid HTTP or HTTPS URL.",
      },
    },

    logoLink: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: "",
      validate: {
        validator(value) {
          if (!value) {
            return true;
          }

          try {
            const url = new URL(value);

            return url.protocol === "https:" && url.hostname === "drive.google.com";
          } catch {
            return false;
          }
        },
        message: "Please provide a valid Google Drive link.",
      },
    },

    introduction: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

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

    additionalRequirements: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    status: {
      type: String,
      enum: ["new", "reviewing", "contacted", "accepted", "rejected"],
      default: "new",
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    reviewedAt: {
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

const BandApplication =
  mongoose.models.BandApplication || mongoose.model("BandApplication", bandApplicationSchema);

export default BandApplication;
