import mongoose from "mongoose";
import ContactEnquiry, { CONTACT_CATEGORIES, ENQUIRY_STATUSES } from "../models/ContactEnquiry.js";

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

const validateString = (value, fieldName, { min = 1, max, required = true } = {}) => {
  if (value === undefined || value === null) {
    if (!required){ return "";}
    throw createError(`${fieldName} is required.`);
  }

  if (typeof value !== "string") {
    throw createError(`${fieldName} must be a string.`);
  }

  const trimmedValue = value.trim();

  if (!required && !trimmedValue) {
    return "";
  }

  if (required && !trimmedValue) {
    throw createError(`${fieldName} is required.`);
  }

  if (trimmedValue.length < min) {
    throw createError(`${fieldName} must be at least ${min} characters long.`);
  }

  if (trimmedValue.length > max) {
    throw createError(`${fieldName} cannot exceed ${max} characters.`);
  }

  return trimmedValue;
};

// PUBLIC: Create a new contact enquiry
export const createContactEnquiry = async (data) => {
  validateObject(data);

  validateAllowedFields(data, [
    "fullName",
    "email",
    "phone",
    "category",
    "subject",
    "message",
    "website",
  ]);

  // Honeypot: bots may fill this hidden field.
  // Silently discard the submission while returning success.
  if (typeof data.website === "string" && data.website.trim().length > 0) {
    return {
      enquiry: null,
      spam: true,
    };
  }

  const fullName = validateString(data.fullName, "Full name", {
    min: 2,
    max: 100,
  });

  const email = validateString(data.email, "Email", {
    min: 5,
    max: 254,
  }).toLowerCase();

  const phone = validateString(data.phone, "Phone", {
    min: 1,
    max: 30,
    required: false,
  });

  const category = validateString(data.category, "Category", {
    min: 1,
    max: 50,
  });

  const subject = validateString(data.subject, "Subject", {
    min: 3,
    max: 150,
  });

  const message = validateString(data.message, "Message", {
    min: 10,
    max: 5000,
  });

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    throw createError("Please provide a valid email address.");
  }

  if (!CONTACT_CATEGORIES.includes(category)) {
    throw createError("Invalid enquiry category.");
  }

  const enquiry = await ContactEnquiry.create({
    fullName,
    email,
    phone,
    category,
    subject,
    message,
  });

  return {
    enquiry,
    spam: false,
  };
};

// ADMIN: Get enquiries with pagination, filtering and search
export const getContactEnquiries = async (query = {}) => {
  validateObject(query);

  const { page = "1", limit = "10", status, category, search } = query;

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
    if (!ENQUIRY_STATUSES.includes(status)) {
      throw createError("Invalid enquiry status.");
    }

    filter.status = status;
  }

  if (category) {
    if (!CONTACT_CATEGORIES.includes(category)) {
      throw createError("Invalid enquiry category.");
    }

    filter.category = category;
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
      const safeSearch = escapeRegex(searchTerm);

      filter.$or = [
        { fullName: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
        { subject: { $regex: safeSearch, $options: "i" } },
        { message: { $regex: safeSearch, $options: "i" } },
      ];
    }
  }

  const skip = (currentPage - 1) * pageLimit;

  const [enquiries, total] = await Promise.all([
    ContactEnquiry.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageLimit)
      .select("-__v")
      .lean(),

    ContactEnquiry.countDocuments(filter),
  ]);

  return {
    enquiries,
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

// ADMIN: Get one enquiry and automatically mark it as read
export const getContactEnquiryById = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid enquiry ID.");
  }

  const enquiry = await ContactEnquiry.findById(id).select("-__v");

  if (!enquiry) {
    throw createError("Contact enquiry not found.", 404);
  }

  if (enquiry.status === "new") {
    enquiry.status = "read";
    await enquiry.save();
  }

  return enquiry;
};

// ADMIN: Update enquiry status
export const updateContactEnquiryStatus = async (id, data) => {
  validateObject(data);

  validateAllowedFields(data, ["status"]);

  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid enquiry ID.");
  }

  const status = validateString(data.status, "Status", {
    min: 1,
    max: 20,
  });

  if (!ENQUIRY_STATUSES.includes(status)) {
    throw createError("Invalid enquiry status.");
  }

  const enquiry = await ContactEnquiry.findById(id);

  if (!enquiry) {
    throw createError("Contact enquiry not found.", 404);
  }

  enquiry.status = status;

  await enquiry.save();

  return enquiry;
};

// ADMIN: Archive an enquiry
export const archiveContactEnquiry = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid enquiry ID.");
  }

  const enquiry = await ContactEnquiry.findById(id);

  if (!enquiry) {
    throw createError("Contact enquiry not found.", 404);
  }

  enquiry.status = "archived";

  await enquiry.save();

  return enquiry;
};
