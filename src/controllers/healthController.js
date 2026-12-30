const { getDBStatus } = require("../config/db");
const { getConfig } = require("../config/env");

exports.getHealth = (_req, res) => {
  const dbStatus = getDBStatus();
  const isHealthy = dbStatus === "connected";
  const config = getConfig();

  res.status(isHealthy || config.isTest ? 200 : 503).json({
    success: isHealthy || config.isTest,
    message: isHealthy ? "API is running" : "API is running without active database connection",
    data: {
      status: isHealthy ? "ok" : "degraded",
      environment: config.nodeEnv,
      database: dbStatus,
      emailConfigured: config.smtp.enabled,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    }
  });
};
