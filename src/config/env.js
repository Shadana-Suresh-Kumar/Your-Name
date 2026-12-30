const dotenv = require("dotenv");

dotenv.config();

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === "") return fallback;
  return String(value).toLowerCase() === "true" || value === "1";
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseList(value) {
  if (!value || !String(value).trim()) return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || "development";
  const isProduction = nodeEnv === "production";
  const isTest = nodeEnv === "test";

  const mongodbUri = (env.MONGODB_URI || "").trim();
  if (!isTest) {
    if (!mongodbUri) {
      throw new Error("Missing required environment variable: MONGODB_URI");
    }
    if (!/^mongodb(\+srv)?:\/\//i.test(mongodbUri)) {
      throw new Error("Invalid MONGODB_URI: must start with mongodb:// or mongodb+srv://");
    }
  }

  const isVercel = env.VERCEL === "1";
  const trustProxyRaw = (env.TRUST_PROXY || (isProduction || isVercel ? "1" : "false")).trim();
  const trustProxy = /^\d+$/.test(trustProxyRaw)
    ? Number.parseInt(trustProxyRaw, 10)
    : parseBoolean(trustProxyRaw, false);

  const smtpHost = (env.SMTP_HOST || "").trim();
  const smtpUser = (env.SMTP_USER || "").trim();
  const smtpPass = env.SMTP_PASS || "";
  const contactReceiver = (env.CONTACT_RECEIVER || "").trim();
  const smtpFrom = (env.SMTP_FROM || smtpUser).trim();

  const emailEnabled = Boolean(smtpHost && smtpUser && smtpPass && contactReceiver);

  return Object.freeze({
    nodeEnv,
    isProduction,
    isTest,
    port: parsePositiveInt(env.PORT, 3000),
    siteUrl: (env.SITE_URL || `http://localhost:${parsePositiveInt(env.PORT, 3000)}`).trim(),
    trustProxy,
    corsOrigins: parseList(env.CORS_ORIGIN),
    mongodbUri,
    adminApiKey: (env.ADMIN_API_KEY || "").trim(),
    rateLimit: Object.freeze({
      apiWindowMs: parsePositiveInt(env.API_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
      apiMax: parsePositiveInt(env.API_RATE_LIMIT_MAX, 120),
      contactWindowMs: parsePositiveInt(env.CONTACT_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
      contactMax: parsePositiveInt(env.CONTACT_RATE_LIMIT_MAX, 5)
    }),
    smtp: Object.freeze({
      enabled: emailEnabled,
      host: smtpHost,
      port: parsePositiveInt(env.SMTP_PORT, 587),
      secure: parseBoolean(env.SMTP_SECURE, false),
      user: smtpUser,
      pass: smtpPass,
      from: smtpFrom,
      receiver: contactReceiver,
      autoReply: parseBoolean(env.SEND_AUTO_REPLY, false)
    })
  });
}

let cachedConfig;

function getConfig() {
  if (!cachedConfig) {
    cachedConfig = loadConfig();
  }
  return cachedConfig;
}

module.exports = { getConfig, loadConfig };
