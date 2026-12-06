import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

// Optional Cloudinary logo
const logoSchema = new Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => /^https?:\/\/\S+$/i.test(value),
        message: "Logo URL must be a valid HTTP or HTTPS URL.",
      },
    },
    publicId: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false },
);

const bandDirectorySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    normalizedName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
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

    logo: {
      type: logoSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Index for autocomplete searches
bandDirectorySchema.index({ name: 1 });

const BandDirectory = models.BandDirectory || model("BandDirectory", bandDirectorySchema);

export default BandDirectory;
