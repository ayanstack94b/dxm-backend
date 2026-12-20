import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const subscriptionSchema = new Schema(
  {
    email: {
      type: String,
      required: [true, "Email address is required."],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address."],
    },

    status: {
      type: String,
      enum: ["active", "unsubscribed"],
      default: "active",
    },

    source: {
      type: String,
      default: "website",
      trim: true,
    },

    subscribedAt: {
      type: Date,
      default: Date.now,
    },

    unsubscribedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Indexes
subscriptionSchema.index({ status: 1, createdAt: -1 });

const Subscription = models.Subscription || model("Subscription", subscriptionSchema);

export default Subscription;
