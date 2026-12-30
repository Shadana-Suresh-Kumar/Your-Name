const path = require("path");
const express = require("express");
const helmet = require("helmet");
const { getConfig } = require("./config/env");
const { connectDB } = require("./config/db");
const { createApiLimiter } = require("./middleware/rateLimiter");
const { createCorsMiddleware, requestLogger } = require("./middleware/security");
const { errorHandler } = require("./middleware/errorHandler");
const createApiRouter = require("./routes");

function isHttpRequest(value) {
  return Boolean(
    value &&
      typeof value === "object" &&
      typeof value.method === "string" &&
      typeof value.url === "string" &&
      value.headers &&
      typeof value.headers === "object"
  );
}

function buildApp(customConfig) {
  const config = customConfig || getConfig();
  const app = express();
  const publicDir = path.join(__dirname, "..", "public");

  app.disable("x-powered-by");
  if (config.trustProxy !== false) {
    app.set("trust proxy", config.trustProxy);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"]
        }
      },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: "strict-origin-when-cross-origin" }
    })
  );

  if (!config.isTest) {
    app.use(requestLogger);
  }

  app.use("/api", createCorsMiddleware(config.corsOrigins));
  app.use("/api", createApiLimiter(config));

  app.use(express.json({ limit: "25kb" }));
  app.use(express.urlencoded({ extended: false, limit: "25kb" }));

  app.use("/api", createApiRouter(config));

  app.use(
    express.static(publicDir, {
      etag: true,
      maxAge: config.isProduction ? "7d" : 0,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".html")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      }
    })
  );

  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    return res.sendFile(path.join(publicDir, "index.html"));
  });

  app.use(errorHandler);

  return app;
}

function sendJson(res, statusCode, payload) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    return res.status(statusCode).json(payload);
  }
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return res.end(JSON.stringify(payload));
}

let cachedRuntime = null;

async function handleServerlessRequest(req, res) {
  if (!cachedRuntime) {
    try {
      const config = getConfig();
      cachedRuntime = { config, app: buildApp(config) };
    } catch (error) {
      console.error("[vercel] Configuration error:", error.message);
      return sendJson(res, 500, {
        success: false,
        message: "Server configuration error. Check Vercel environment variables (MONGODB_URI)."
      });
    }
  }

  const { config, app } = cachedRuntime;
  const reqUrl = req.url || "/";
  const isApiRequest = reqUrl.startsWith("/api");
  const isHealthCheck = reqUrl.startsWith("/api/health");

  if (isApiRequest && config.mongodbUri) {
    try {
      await connectDB(config.mongodbUri);
    } catch (error) {
      console.error("[vercel] MongoDB connection failed:", error.message);
      if (!isHealthCheck) {
        return sendJson(res, 503, {
          success: false,
          message: "Database connection unavailable. Please try again shortly."
        });
      }
    }
  }

  return app(req, res);
}

function createApp(customConfigOrReq, maybeRes) {
  if (isHttpRequest(customConfigOrReq) && maybeRes) {
    return handleServerlessRequest(customConfigOrReq, maybeRes);
  }
  return buildApp(customConfigOrReq);
}

module.exports = createApp;
