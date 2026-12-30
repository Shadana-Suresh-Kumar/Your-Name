const router = require("express").Router();
const skillController = require("../controllers/skillController");
const { requireAdminAuth } = require("../middleware/authMiddleware");

router.get("/", skillController.getSkills);

router.post("/", requireAdminAuth, skillController.createSkill);
router.put("/:id", requireAdminAuth, skillController.updateSkill);
router.delete("/:id", requireAdminAuth, skillController.deleteSkill);

module.exports = router;
