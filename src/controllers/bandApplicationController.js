import BandApplication from "../models/BandApplication.js";

import {
  createBandApplication as createBandApplicationService,
  getApplications as getApplicationsService,
  updateApplicationStatus as updateApplicationStatusService,
} from "../services/bandApplicationService.js";

// Submit a new band application (Public)
export const createBandApplication = async (req, res, next) => {
  try {
    const application = await createBandApplicationService(req.body);

    res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

// Get all band applications (Admin)
export const getApplications = async (req, res, next) => {
  try {
    const result = await getApplicationsService(req.query);

    res.status(200).json({
      success: true,
      data: result.applications,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// Get a single band application by ID (Admin)
export const getApplicationById = async (req, res, next) => {
  try {
    const application = await BandApplication.findById(req.params.applicationId)
      .populate("reviewedBy", "name email")
      .populate("repliedBy", "name email")
      .lean();

    if (!application) {
      const error = new Error("Application not found.");
      error.statusCode = 404;
      throw error;
    }

    res.status(200).json({
      success: true,
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

// Update application review status (Admin)
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const application = await updateApplicationStatusService(
      req.params.applicationId,
      req.body,
      req.admin._id,
    );

    res.status(200).json({
      success: true,
      message: "Application status updated successfully",
      data: application,
    });
  } catch (error) {
    next(error);
  }
};
