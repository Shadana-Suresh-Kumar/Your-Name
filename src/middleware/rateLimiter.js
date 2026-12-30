const rateLimit = require("express-rate-limit");

function createApiLimiter(config) {
  return rateLimit({
    windowMs: config.rateLimit.apiWindowMs,
    limit: config.rateLimit.apiMax,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please slow down and try again shortly."
    }
  });
}

function createContactLimiter(config) {
  return rateLimit({
    windowMs: config.rateLimit.contactWindowMs,
    limit: config.rateLimit.contactMax,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many messages submitted. Please try again later."
    }
  });
}

module.exports = { createApiLimiter, createContactLimiter };
