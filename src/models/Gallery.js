import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

// Cloudinary image information
const galleryImageSchema = new Schema(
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

// Historical event information stored with the photograph
const eventSnapshotSchema = new Schema(
  {
    title: {
      type: String,
      trim: true,
      default: "",
    },
    slug: {
      type: String,
      trim: true,
      default: "",
    },
    type: {
      type: String,
      enum: ["gig", "tour"],
    },
    date: {
      type: String,
      default: "",
    },
    venueName: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

// Historical band information and optional BandDirectory reference
const galleryBandSchema = new Schema(
  {
    band: {
      type: Schema.Types.ObjectId,
      ref: "BandDirectory",
      default: null,
    },
    bandName: {
      type: String,
      required: true,
      trim: true,
    },
    linkUrl: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

// Optional Tour stop information
const tourStopSnapshotSchema = new Schema(
  {
    city: {
      type: String,
      trim: true,
      default: "",
    },
    eventName: {
      type: String,
      trim: true,
      default: "",
    },
    date: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

const gallerySchema = new Schema(
  {
    image: {
      type: galleryImageSchema,
      required: true,
    },

    caption: {
      type: String,
      trim: true,
      default: "",
      maxlength: 200,
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },

    // Null for standalone photographs
    event: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      default: null,
    },

    eventSnapshot: {
      type: eventSnapshotSchema,
      default: null,
    },

    // Used only when the photograph belongs to a specific Tour stop
    tourStop: {
      type: tourStopSnapshotSchema,
      default: null,
    },

    bands: {
      type: [galleryBandSchema],
      default: [],
    },

    // Used for standalone photographs and as a fallback sorting date
    photoDate: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },

    isFeatured: {
      type: Boolean,
      default: false,
    },

    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

// Query and sorting indexes
gallerySchema.index({ status: 1, createdAt: -1 });
gallerySchema.index({ event: 1 });
gallerySchema.index({ "bands.band": 1 });
gallerySchema.index({ status: 1, isFeatured: 1, displayOrder: 1 });

const Gallery = models.Gallery || model("Gallery", gallerySchema);

export default Gallery;
