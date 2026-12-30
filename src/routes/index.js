const express = require("express");
const healthController = require("../controllers/healthController");
const profileRoutes = require("./profileRoutes");
const projectRoutes = require("./projectRoutes");
const skillRoutes = require("./skillRoutes");
const createContactRouter = require("./contactRoutes");
const { notFoundHandler } = require("../middleware/errorHandler");

function createApiRouter(config) {
  const router = express.Router();

  router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  router.get("/health", healthController.getHealth);
  router.use("/profile", profileRoutes);
  router.use("/projects", projectRoutes);
  router.use("/skills", skillRoutes);
  router.use("/contact", createContactRouter(config));

  router.use(notFoundHandler);
  return router;
}

module.exports = createApiRouter;
