import { loginAdmin, changeAdminPassword, changeAdminEmail } from "../services/authService.js";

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

    const admin = await changeAdminEmail(req.admin.id, currentPassword, newEmail);

    res.status(200).json({
      success: true,
      message: "Email changed successfully. Please log in again.",
      data: { admin },
    });
  } catch (error) {
    next(error);
  }
};
