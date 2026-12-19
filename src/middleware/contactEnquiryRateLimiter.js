import { isIP } from "node:net";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const contactEnquiryRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  keyGenerator: (req) => {
    const railwayClientIp = req.get("x-real-ip")?.trim();

    // temporary test
console.log("[Contact Rate Limiter]", {
  railwayClientIp,
  expressIp: req.ip,
  selectedIp: railwayClientIp && isIP(railwayClientIp) ? railwayClientIp : req.ip,
});

    if (railwayClientIp && isIP(railwayClientIp)) {
      return ipKeyGenerator(railwayClientIp);
    }

    // Fail closed: use Express's IP if Railway's header is missing.
    return ipKeyGenerator(req.ip);
  },

  message: {
    success: false,
    message: "Too many enquiries submitted. Please try again after 15 minutes.",
  },
});

export default contactEnquiryRateLimiter;
