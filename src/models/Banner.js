import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

// Cloudinary image information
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

// Banner data
const bannerSchema = new Schema(
  {
    title: {
      type: String,
      default: "",
      trim: true,
    },

    eyebrow: {
      type: String,
      trim: true,
      default: "",
    },

    subtitle: {
      type: String,
      trim: true,
      default: "",
    },

    category: {
      type: String,
      enum: ["events", "gallery"],
      default: "events",
      required: true,
    },

    image: {
      type: imageSchema,
      default: undefined,
    },

    ctaLabel: {
      type: String,
      trim: true,
      default: "",
    },

    ctaUrl: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (value) => !value || /^https?:\/\/\S+$/i.test(value),
        message: "CTA URL must be a valid HTTP or HTTPS URL.",
      },
    },

    displayOrder: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  },
);

bannerSchema.index({
  category: 1,
  status: 1,
  displayOrder: 1,
});

const Banner = models.Banner || model("Banner", bannerSchema);

export default Banner;
