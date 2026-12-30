const crypto = require("crypto");
const ApiError = require("../utils/ApiError");
const { getConfig } = require("../config/env");

function extractApiKey(req) {
  const headerKey = req.get("x-api-key");
  if (headerKey) return headerKey.trim();

  const authHeader = req.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return "";
}

function timingSafeMatch(provided, expected) {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireAdminAuth(req, _res, next) {
  const { adminApiKey } = getConfig();
  if (!adminApiKey) {
    return next(
      ApiError.serviceUnavailable("Admin API is disabled. Set ADMIN_API_KEY in server environment.")
    );
  }

  const provided = extractApiKey(req);
  if (!provided || !timingSafeMatch(provided, adminApiKey)) {
    return next(ApiError.unauthorized("Invalid or missing admin API key."));
  }

  return next();
}

module.exports = { requireAdminAuth };
