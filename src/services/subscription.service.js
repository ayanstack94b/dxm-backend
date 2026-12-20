import mongoose from "mongoose";
import Subscription from "../models/subscription.model.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateObject = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw createError("Invalid request data.");
  }
};

const validateAllowedFields = (data, allowedFields) => {
  const unknownFields = Object.keys(data).filter((field) => !allowedFields.includes(field));

  if (unknownFields.length > 0) {
    throw createError(`Unexpected field(s): ${unknownFields.join(", ")}`);
  }
};

const validateEmail = (value) => {
  if (value === undefined || value === null || value === "") {
    throw createError("Email address is required.");
  }

  if (typeof value !== "string") {
    throw createError("Email must be a string.");
  }

  const email = value.trim().toLowerCase();

  if (!email) {
    throw createError("Email address is required.");
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError("Please provide a valid email address.");
  }

  return email;
};

// PUBLIC: Subscribe to the DXM newsletter
export const createSubscription = async (data) => {
  validateObject(data);
  validateAllowedFields(data, ["email", "website"]);

  // Honeypot protection against basic automated spam.
  if (typeof data.website === "string" && data.website.trim().length > 0) {
    return {
      subscription: null,
      spam: true,
    };
  }

  const email = validateEmail(data.email);

  const existingSubscription = await Subscription.findOne({ email });

  if (existingSubscription) {
    if (existingSubscription.status === "active") {
      return {
        subscription: existingSubscription,
        alreadySubscribed: true,
      };
    }

    existingSubscription.status = "active";
    existingSubscription.subscribedAt = new Date();
    existingSubscription.unsubscribedAt = null;

    await existingSubscription.save();

    return {
      subscription: existingSubscription,
      reactivated: true,
    };
  }

  const subscription = await Subscription.create({ email });

  return {
    subscription,
    alreadySubscribed: false,
  };
};

// ADMIN: Get subscribers with pagination, filtering and search
export const getSubscriptions = async (query = {}) => {
  validateObject(query);

  const { page = "1", limit = "10", status, search } = query;

  const currentPage = Number(page);
  const pageLimit = Number(limit);

  if (!Number.isInteger(currentPage) || currentPage < 1) {
    throw createError("Page must be a positive integer.");
  }

  if (!Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > 100) {
    throw createError("Limit must be between 1 and 100.");
  }

  const filter = {};

  if (status) {
    if (!["active", "unsubscribed"].includes(status)) {
      throw createError("Invalid subscription status.");
    }

    filter.status = status;
  }

  if (search !== undefined) {
    if (typeof search !== "string") {
      throw createError("Search must be a string.");
    }

    const searchTerm = search.trim();

    if (searchTerm.length > 100) {
      throw createError("Search cannot exceed 100 characters.");
    }

    if (searchTerm) {
      filter.email = {
        $regex: escapeRegex(searchTerm),
        $options: "i",
      };
    }
  }

  const skip = (currentPage - 1) * pageLimit;

  const [subscriptions, total] = await Promise.all([
    Subscription.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageLimit)
      .select("-__v")
      .lean(),

    Subscription.countDocuments(filter),
  ]);

  return {
    subscriptions,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
      hasNextPage: currentPage * pageLimit < total,
      hasPreviousPage: currentPage > 1,
    },
  };
};

// ADMIN: Update subscription status
export const updateSubscriptionStatus = async (id, data) => {
  validateObject(data);
  validateAllowedFields(data, ["status"]);

  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid subscription ID.");
  }

  const status = data.status;

  if (!["active", "unsubscribed"].includes(status)) {
    throw createError("Invalid subscription status.");
  }

  const subscription = await Subscription.findById(id);

  if (!subscription) {
    throw createError("Subscription not found.", 404);
  }

  if (subscription.status !== status) {
    subscription.status = status;
    subscription.unsubscribedAt = status === "unsubscribed" ? new Date() : null;

    if (status === "active") {
      subscription.subscribedAt = new Date();
    }

    await subscription.save();
  }

  return subscription;
};

// ADMIN: Delete a subscription
export const deleteSubscription = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid subscription ID.");
  }

  const subscription = await Subscription.findByIdAndDelete(id);

  if (!subscription) {
    throw createError("Subscription not found.", 404);
  }

  return subscription;
};
