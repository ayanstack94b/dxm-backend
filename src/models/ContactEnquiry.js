import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const CONTACT_CATEGORIES = [
  "general",
  "event_ticketing",
  "band_booking",
  "partnerships",
  "press_media",
  "other",
];

const ENQUIRY_STATUSES = ["new", "read", "replied", "archived"];

const contactEnquirySchema = new Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },

    phone: {
      type: String,
      trim: true,
      default: "",
      maxlength: 30,
    },

    category: {
      type: String,
      required: true,
      enum: CONTACT_CATEGORIES,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },

    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: "new",
    },
  },
  {
    timestamps: true,
  },
);

// Admin inbox filtering and chronological sorting
contactEnquirySchema.index({ status: 1, createdAt: -1 });
contactEnquirySchema.index({ category: 1, createdAt: -1 });

const ContactEnquiry = models.ContactEnquiry || model("ContactEnquiry", contactEnquirySchema);

export { CONTACT_CATEGORIES, ENQUIRY_STATUSES };
export default ContactEnquiry;
