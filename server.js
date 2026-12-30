const { getConfig } = require("./src/config/env");
const { connectDB, disconnectDB } = require("./src/config/db");
const { verifyEmailService } = require("./src/services/emailService");
const createApp = require("./src/app");

let server;

async function shutdown(signal, exitCode = 0) {
  console.log(`\n[server] Received ${signal}. Shutting down gracefully...`);
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      console.log("[server] HTTP server closed");
    }
    await disconnectDB();
    process.exit(exitCode);
  } catch (error) {
    console.error("[server] Error during shutdown:", error.message);
    process.exit(1);
  }
}

async function startServer() {
  const config = getConfig();
  await connectDB(config.mongodbUri);

  if (config.isProduction && !config.adminApiKey) {
    console.warn("[security] ADMIN_API_KEY is not set; admin write endpoints remain disabled.");
  }

  await verifyEmailService();

  const app = createApp(config);
  server = app.listen(config.port, () => {
    console.log(
      `[server] Running in ${config.nodeEnv} mode at http://localhost:${config.port}`
    );
  });

  server.on("error", (error) => {
    console.error("[server] Failed to bind port:", error.message);
    shutdown("SERVER_ERROR", 1);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  console.error("[process] Unhandled Rejection:", reason);
  shutdown("UNHANDLED_REJECTION", 1);
});
process.on("uncaughtException", (error) => {
  console.error("[process] Uncaught Exception:", error);
  shutdown("UNCAUGHT_EXCEPTION", 1);
});

startServer().catch((error) => {
  console.error("[startup] Failed to start server:", error.message);
  process.exit(1);
});
