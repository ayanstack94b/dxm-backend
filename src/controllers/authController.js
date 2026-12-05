import {
  loginAdmin,
  changeAdminPassword,
  changeAdminEmail,
  requestPasswordReset,
  resetAdminPassword,
  verifyAdminEmail,
} from "../services/authService.js";

// Admin login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await loginAdmin(email, password);

    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Change admin password
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const admin = await changeAdminPassword(req.admin.id, currentPassword, newPassword);

    res.status(200).json({
      success: true,
      message: "Password changed successfully. Please log in again.",
      data: { admin },
    });
  } catch (error) {
    next(error);
  }
};

// Change admin email

export const changeEmail = async (req, res, next) => {
  try {
    const { currentPassword, newEmail } = req.body;

    const result = await changeAdminEmail(req.admin.id, currentPassword, newEmail);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};


// Request password reset
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    await requestPasswordReset(email);

    res.status(200).json({
      success: true,
      message: "If an account exists with this email, a password reset link will be sent.",
    });
  } catch (error) {
    next(error);
  }
};

// Reset admin password
export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    if (newPassword !== confirmPassword) {
      const error = new Error("Passwords do not match.");
      error.statusCode = 400;
      throw error;
    }

    await resetAdminPassword(token, newPassword);

    res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in again.",
    });
  } catch (error) {
    next(error);
  }
};



export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body;

    const admin = await verifyAdminEmail(token);

    res.status(200).json({
      success: true,
      message: "Email address verified and updated successfully.",
      data: { admin },
    });
  } catch (error) {
    next(error);
  }
};
