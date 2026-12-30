const router = require("express").Router();
const contactController = require("../controllers/contactController");
const { requireAdminAuth } = require("../middleware/authMiddleware");
const { createContactLimiter } = require("../middleware/rateLimiter");

function createContactRouter(config) {
  const contactLimiter = createContactLimiter(config);

  router.post("/", contactLimiter, contactController.createContact);
  router.get("/", requireAdminAuth, contactController.getContacts);
  router.patch("/:id", requireAdminAuth, contactController.updateContactStatus);
  router.delete("/:id", requireAdminAuth, contactController.deleteContact);

  return router;
}

module.exports = createContactRouter;
