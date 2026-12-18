import mongoose from "mongoose";
import BandApplication from "../models/BandApplication.js";

const REMINDER_HOURS = 48;

const VALID_APPLICATION_TYPES = ["demo_submission", "touring_booking"];

const VALID_STATUSES = ["new", "reviewing", "replied", "accepted", "rejected"];

const ALLOWED_SUBMISSION_FIELDS = [
  "applicationType",
  "bandName",
  "city",
  "country",
  "genres",
  "contactPerson",
  "officialEmail",
  "instagramUrl",
  "epkLink",
  "musicLinks",
  "albumLinks",
  "logoLink",
  "socialLinks",
  "liveVideoLink",
  "introduction",
  "touringExperience",
  "preferredRegions",
  "releaseStatus",
  "discography",
  "upcomingReleases",
  "partnershipGoals",
  "additionalRequirements",
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getReminderDeadline = (date = new Date()) =>
  new Date(date.getTime() + REMINDER_HOURS * 60 * 60 * 1000);

// Submit a new band application
export const createBandApplication = async (applicationData) => {
  if (!applicationData || typeof applicationData !== "object" || Array.isArray(applicationData)) {
    throw createError("Invalid application data.");
  }

  const invalidFields = Object.keys(applicationData).filter(
    (field) => !ALLOWED_SUBMISSION_FIELDS.includes(field),
  );

  if (invalidFields.length > 0) {
    throw createError(`These fields cannot be submitted: ${invalidFields.join(", ")}`);
  }

  if (!VALID_APPLICATION_TYPES.includes(applicationData.applicationType)) {
    throw createError("Invalid application type.");
  }

  const now = new Date();

  const application = new BandApplication({
    ...applicationData,
    status: "new",
    reminderDueAt: getReminderDeadline(now),
  });

  await application.save();

  return application;
};

// Get applications with filtering, search and pagination
export const getApplications = async (query = {}) => {
  const allowedQueryFields = ["applicationType", "status", "search", "page", "limit", "overdue"];

  const invalidFields = Object.keys(query).filter((field) => !allowedQueryFields.includes(field));

  if (invalidFields.length > 0) {
    throw createError(`Invalid query parameters: ${invalidFields.join(", ")}`);
  }

  const { applicationType, status, search, page = "1", limit = "10", overdue } = query;

  if (applicationType && !VALID_APPLICATION_TYPES.includes(applicationType)) {
    throw createError("Invalid application type filter.");
  }

  if (status && !VALID_STATUSES.includes(status)) {
    throw createError("Invalid application status filter.");
  }

  if (search !== undefined && typeof search !== "string") {
    throw createError("Search must be a string.");
  }

  if (search && search.length > 100) {
    throw createError("Search cannot exceed 100 characters.");
  }

  if (overdue !== undefined && !["true", "false"].includes(overdue)) {
    throw createError("Overdue must be true or false.");
  }

  const parsedPage = Number(page);
  const parsedLimit = Number(limit);

  if (
    !Number.isInteger(parsedPage) ||
    parsedPage < 1 ||
    !Number.isInteger(parsedLimit) ||
    parsedLimit < 1 ||
    parsedLimit > 100
  ) {
    throw createError("Invalid pagination parameters.");
  }

  const filter = {};

  if (applicationType) {
    filter.applicationType = applicationType;
  }

  if (status) {
    filter.status = status;
  }

  if (search?.trim()) {
    const searchRegex = escapeRegex(search.trim());

    filter.$or = [
      { bandName: { $regex: searchRegex, $options: "i" } },
      { officialEmail: { $regex: searchRegex, $options: "i" } },
      { city: { $regex: searchRegex, $options: "i" } },
      { country: { $regex: searchRegex, $options: "i" } },
    ];
  }

  if (overdue === "true") {
    filter.status = "new";
    filter.reminderDueAt = { $lte: new Date(), $ne: null };
  }

  if (overdue === "false") {
    filter.$or = [
      ...(filter.$or || []),
      { reminderDueAt: null },
      { reminderDueAt: { $gt: new Date() } },
    ];
  }

  const skip = (parsedPage - 1) * parsedLimit;

  const [applications, total] = await Promise.all([
    BandApplication.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .populate("reviewedBy", "name email")
      .populate("repliedBy", "name email")
      .lean(),

    BandApplication.countDocuments(filter),
  ]);

  return {
    applications,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      pages: Math.ceil(total / parsedLimit),
    },
  };
};

// Update an application's admin review status
export const updateApplicationStatus = async (applicationId, updateData, adminId) => {
  if (!mongoose.isObjectIdOrHexString(applicationId)) {
    throw createError("Invalid application ID.");
  }

  if (!mongoose.isObjectIdOrHexString(adminId)) {
    throw createError("Invalid admin ID.", 401);
  }

  if (!updateData || typeof updateData !== "object" || Array.isArray(updateData)) {
    throw createError("Invalid update data.");
  }

  const allowedUpdateFields = ["status", "rejectionReason"];

  const invalidFields = Object.keys(updateData).filter(
    (field) => !allowedUpdateFields.includes(field),
  );

  if (invalidFields.length > 0) {
    throw createError(`These fields cannot be updated: ${invalidFields.join(", ")}`);
  }

  const { status, rejectionReason } = updateData;

  if (typeof status !== "string" || !VALID_STATUSES.includes(status)) {
    throw createError("Invalid application status.");
  }

  if (
    rejectionReason !== undefined &&
    (typeof rejectionReason !== "string" || rejectionReason.length > 500)
  ) {
    throw createError("Rejection reason must be a string of up to 500 characters.");
  }

  if (status === "rejected" && !rejectionReason?.trim()) {
    throw createError("A rejection reason is required.");
  }

  const application = await BandApplication.findById(applicationId);

  if (!application) {
    throw createError("Application not found.", 404);
  }

  const now = new Date();

  application.status = status;
  application.reviewedBy = adminId;
  application.reviewedAt = now;

  application.rejectionReason = status === "rejected" ? rejectionReason.trim() : "";

  switch (status) {
    case "new":
      // Restart the 48-hour reminder period.
      application.reminderDueAt = getReminderDeadline(now);
      application.lastReminderAt = null;
      break;

    case "reviewing":
    case "replied":
    case "accepted":
    case "rejected":
      // No pending initial-response reminder.
      application.reminderDueAt = null;
      break;
  }

  if (status === "replied") {
    application.repliedBy = adminId;
    application.repliedAt = now;
  }

  await application.save();

  await application.populate([
    { path: "reviewedBy", select: "name email" },
    { path: "repliedBy", select: "name email" },
  ]);

  return application;
};
