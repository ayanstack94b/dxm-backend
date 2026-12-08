import { getDashboardOverview as getDashboardOverviewService } from "../services/dashboardService.js";

// Get admin dashboard overview
export const getDashboardOverview = async (req, res, next) => {
  try {
    const overview = await getDashboardOverviewService();

    res.status(200).json({
      success: true,
      data: overview,
    });
  } catch (error) {
    next(error);
  }
};
