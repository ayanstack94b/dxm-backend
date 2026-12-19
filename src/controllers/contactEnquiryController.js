import {
  createContactEnquiry,
  getContactEnquiries,
  getContactEnquiryById,
  updateContactEnquiryStatus,
  archiveContactEnquiry,
} from "../services/contactEnquiryService.js";

// PUBLIC: Submit a contact enquiry
export const submitContactEnquiry = async (req, res, next) => {
  try {
    const result = await createContactEnquiry(req.body);

    const enquiry = result.enquiry?.toObject ? result.enquiry.toObject() : null;

    if (enquiry) {
      delete enquiry.__v;
    }

    return res.status(201).json({
      success: true,
      message: "Your enquiry has been submitted successfully.",
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Get all contact enquiries
export const listContactEnquiries = async (req, res, next) => {
  try {
    const result = await getContactEnquiries(req.query);

    return res.status(200).json({
      success: true,
      message: "Contact enquiries fetched successfully.",
      data: result.enquiries,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Get one enquiry
export const getContactEnquiry = async (req, res, next) => {
  try {
    const enquiry = await getContactEnquiryById(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Contact enquiry fetched successfully.",
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Update enquiry status
export const changeContactEnquiryStatus = async (req, res, next) => {
  try {
    const enquiry = await updateContactEnquiryStatus(req.params.id, req.body);

    return res.status(200).json({
      success: true,
      message: "Contact enquiry status updated successfully.",
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Archive enquiry
export const archiveEnquiry = async (req, res, next) => {
  try {
    const enquiry = await archiveContactEnquiry(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Contact enquiry archived successfully.",
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};
