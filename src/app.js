const path = require("path");
const express = require("express");
const helmet = require("helmet");
const { getConfig } = require("./config/env");
const { createApiLimiter } = require("./middleware/rateLimiter");
const { createCorsMiddleware, requestLogger } = require("./middleware/security");
const { errorHandler } = require("./middleware/errorHandler");
const createApiRouter = require("./routes");

function createApp(customConfig) {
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

module.exports = createApp;
