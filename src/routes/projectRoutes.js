const router = require("express").Router();
const projectController = require("../controllers/projectController");
const { requireAdminAuth } = require("../middleware/authMiddleware");

router.get("/", projectController.getProjects);
router.get("/:id", projectController.getProjectById);

router.post("/", requireAdminAuth, projectController.createProject);
router.put("/:id", requireAdminAuth, projectController.updateProject);
router.delete("/:id", requireAdminAuth, projectController.deleteProject);

module.exports = router;
