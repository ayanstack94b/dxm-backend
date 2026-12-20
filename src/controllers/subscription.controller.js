import {
  createSubscription as createSubscriptionService,
  getSubscriptions,
  updateSubscriptionStatus,
  deleteSubscription as deleteSubscriptionService,
} from "../services/subscription.service.js";

// PUBLIC: Subscribe to the DXM newsletter
export const submitSubscription = async (req, res, next) => {
  try {
    const result = await createSubscriptionService(req.body);

    // Silently discard honeypot submissions.
    if (result.spam) {
      return res.status(201).json({
        success: true,
        message: "Your subscription has been submitted successfully.",
      });
    }

    const subscription = result.subscription?.toObject
      ? result.subscription.toObject()
      : result.subscription;

    if (subscription) {
      delete subscription.__v;
    }

    let message = "You have successfully subscribed to the DXM newsletter.";

    if (result.alreadySubscribed) {
      message = "This email address is already subscribed.";
    } else if (result.reactivated) {
      message = "Your newsletter subscription has been reactivated.";
    }

    return res.status(201).json({
      success: true,
      message,
      data: subscription,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Get all newsletter subscribers
export const listSubscriptions = async (req, res, next) => {
  try {
    const result = await getSubscriptions(req.query);

    return res.status(200).json({
      success: true,
      message: "Newsletter subscribers fetched successfully.",
      data: result.subscriptions,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Update subscription status
export const changeSubscriptionStatus = async (req, res, next) => {
  try {
    const result = await updateSubscriptionStatus(req.params.id, req.body);

    const subscription = result?.toObject
      ? result.toObject()
      : result;

    if (subscription) {
      delete subscription.__v;
    }

    return res.status(200).json({
      success: true,
      message: "Subscription status updated successfully.",
      data: subscription,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Delete a subscription
export const removeSubscription = async (req, res, next) => {
  try {
    await deleteSubscriptionService(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Subscription deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
