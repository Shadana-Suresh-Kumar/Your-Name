const router = require("express").Router();
const profileController = require("../controllers/profileController");
const { requireAdminAuth } = require("../middleware/authMiddleware");

router.get("/", profileController.getProfile);
router.put("/", requireAdminAuth, profileController.updateProfile);

module.exports = router;
