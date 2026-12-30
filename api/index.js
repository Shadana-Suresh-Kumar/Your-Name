const { getConfig } = require("../src/config/env");
const { connectDB } = require("../src/config/db");
const createApp = require("../src/app");

let cachedApp = null;
let cachedConfig = null;

function init() {
  if (!cachedApp) {
    cachedConfig = getConfig();
    cachedApp = createApp(cachedConfig);
  }
  return { app: cachedApp, config: cachedConfig };
}

module.exports = async (req, res) => {
  let runtime;
  try {
    runtime = init();
  } catch (error) {
    console.error("[vercel] Configuration error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server configuration error. Check Vercel environment variables (MONGODB_URI)."
    });
  }

  const { app, config } = runtime;
  const reqUrl = req.url || "/";
  const isHealthCheck = reqUrl.startsWith("/api/health");
  const isApiRequest = reqUrl.startsWith("/api");

  if (isApiRequest && config.mongodbUri) {
    try {
      await connectDB(config.mongodbUri);
    } catch (error) {
      console.error("[vercel] MongoDB connection failed:", error.message);
      if (!isHealthCheck) {
        return res.status(503).json({
          success: false,
          message: "Database connection unavailable. Please try again shortly."
        });
      }
    }
  }

  return app(req, res);
};
