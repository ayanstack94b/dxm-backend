
import mongoose from "mongoose";
import BandApplication from "../models/BandApplication.js";
const allowedFields = [
  "applicationType",
  "bandName",
  "city",
  "country",
  "genres",
  "officialEmail",
  "instagramUrl",
  "epkLink",
  "musicLink",
  "introduction",
  "touringExperience",
  "preferredRegions",
  "additionalRequirements",
];


const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");



// Validate and create a band application
export const createBandApplication = async (applicationData) => {
  if (!applicationData || typeof applicationData !== "object" || Array.isArray(applicationData)) {
    const error = new Error("Invalid application data.");
    error.statusCode = 400;
    throw error;
  }

const invalidFields = Object.keys(applicationData).filter(
  (field) => !allowedFields.includes(field),
);


  if (invalidFields.length > 0) {
    const error = new Error(`These fields cannot be submitted: ${invalidFields.join(", ")}`);
    error.statusCode = 400;
    throw error;
  }

  const application = new BandApplication(applicationData);

  await application.save();

  return application;
};



// Get applications with filtering, search and pagination
export const getApplications = async (query = {}) => {
  const allowedQueryFields = [
    "applicationType",
    "status",
    "search",
    "page",
    "limit",
  ];

  const invalidFields = Object.keys(query).filter(
    (field) => !allowedQueryFields.includes(field),
  );

  if (invalidFields.length > 0) {
    const error = new Error(
      `Invalid query parameters: ${invalidFields.join(", ")}`,
    );
    error.statusCode = 400;
    throw error;
  }

  const {
    applicationType,
    status,
    search,
    page = "1",
    limit = "10",
  } = query;

  if (
    applicationType &&
    !["demo_submission", "touring_booking"].includes(applicationType)
  ) {
    const error = new Error("Invalid application type filter.");
    error.statusCode = 400;
    throw error;
  }

  if (
    status &&
    !["new", "reviewing", "contacted", "accepted", "rejected"].includes(status)
  ) {
    const error = new Error("Invalid application status filter.");
    error.statusCode = 400;
    throw error;
  }

  if (search !== undefined && typeof search !== "string") {
    const error = new Error("Search must be a string.");
    error.statusCode = 400;
    throw error;
  }

  if (search && search.length > 100) {
    const error = new Error("Search cannot exceed 100 characters.");
    error.statusCode = 400;
    throw error;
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
    const error = new Error("Invalid pagination parameters.");
    error.statusCode = 400;
    throw error;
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
  ];
}

  const skip = (parsedPage - 1) * parsedLimit;

  const [applications, total] = await Promise.all([
    BandApplication.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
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
// Update an application's review status
export const updateApplicationStatus = async (
  applicationId,
  updateData,
) => {
  if (!mongoose.isValidObjectId(applicationId)) {
    const error = new Error("Invalid application ID.");
    error.statusCode = 400;
    throw error;
  }

  if (
    !updateData ||
    typeof updateData !== "object" ||
    Array.isArray(updateData)
  ) {
    const error = new Error("Invalid update data.");
    error.statusCode = 400;
    throw error;
  }

  const allowedUpdateFields = ["status", "rejectionReason"];

  const invalidFields = Object.keys(updateData).filter(
    (field) => !allowedUpdateFields.includes(field),
  );

  if (invalidFields.length > 0) {
    const error = new Error(
      `These fields cannot be updated: ${invalidFields.join(", ")}`,
    );
    error.statusCode = 400;
    throw error;
  }

  const { status, rejectionReason } = updateData;

  const validStatuses = [
    "new",
    "reviewing",
    "contacted",
    "accepted",
    "rejected",
  ];

if (typeof status !== "string" || !validStatuses.includes(status)) {
  const error = new Error("Invalid application status.");
  error.statusCode = 400;
  throw error;
}

  if (
    rejectionReason !== undefined &&
    (typeof rejectionReason !== "string" ||
      rejectionReason.length > 500)
  ) {
    const error = new Error(
      "Rejection reason must be a string of up to 500 characters.",
    );
    error.statusCode = 400;
    throw error;
  }

  const update = {
    $set: {
      status,
      rejectionReason:
        status === "rejected" ? rejectionReason?.trim() || "" : "",
    },
  };

  const application = await BandApplication.findByIdAndUpdate(
    applicationId,
    update,
    { returnDocument: "after", runValidators: true },
  ).lean();

  if (!application) {
    const error = new Error("Application not found.");
    error.statusCode = 404;
    throw error;
  }

  return application;
};