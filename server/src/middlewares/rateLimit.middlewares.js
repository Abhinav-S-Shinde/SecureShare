import { rateLimit, ipKeyGenerator } from "express-rate-limit";

const createRateLimiter = ({ windowMs, max, message, keyGenerator }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    ...(keyGenerator ? { keyGenerator } : {}),
    handler: (req, res, _next, options) => {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((req.rateLimit?.resetTime
          ? req.rateLimit.resetTime.getTime() - Date.now()
          : options.windowMs) / 1000)
      );
      res.set("Retry-After", String(retryAfterSeconds));
      return res.status(options.statusCode).json({
        success: false,
        error: message,
        retryAfterSeconds,
      });
    },
  });

// Per-IP rate limiter for file password verification endpoints
export const passwordVerifyLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message:
    "Too many password verification attempts. Please wait before trying again.",
  keyGenerator: (req) => {
    const shortCode = req.body?.shortCode || "unknown";
    return `${ipKeyGenerator(req.ip)}:${shortCode}`;
  },
});

// Broader per-IP limiter to prevent spraying attempts across many shortCodes
export const passwordVerifyIpLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message:
    "Too many password verification requests from this IP. Please try again later.",
});
