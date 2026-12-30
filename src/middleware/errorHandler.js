const ApiError = require("../utils/ApiError");

function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`API route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, _req, res, _next) {
  const isProduction = process.env.NODE_ENV === "production";

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error.";
  let details = err.details || null;

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload.";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed.";
    details = Object.fromEntries(
      Object.entries(err.errors || {}).map(([field, info]) => [field, info.message])
    );
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid value for ${err.path}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "A record with those details already exists.";
  }

  if (statusCode >= 500) {
    console.error("[error]", err.stack || err.message);
    if (isProduction) {
      message = "Something went wrong. Please try again later.";
      details = null;
    }
  }

  const payload = { success: false, message };
  if (details) payload.errors = details;

  res.status(statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };
