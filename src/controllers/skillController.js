const skillService = require("../services/skillService");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { validateObjectId, validateSkillInput } = require("../validators/portfolioValidators");

exports.getSkills = asyncHandler(async (req, res) => {
  const { skills, grouped } = await skillService.listSkills(req.query);
  const payload = {
    success: true,
    count: skills.length,
    data: grouped || skills
  };
  res.json(payload);
});

exports.createSkill = asyncHandler(async (req, res) => {
  const cleanData = validateSkillInput(req.body);
  const skill = await skillService.createSkill(cleanData);
  res.status(201).json({
    success: true,
    message: "Skill created successfully.",
    data: skill
  });
});

exports.updateSkill = asyncHandler(async (req, res) => {
  const id = validateObjectId(req.params.id, "skill ID");
  const cleanData = validateSkillInput(req.body, { partial: true });
  const skill = await skillService.updateSkill(id, cleanData);
  if (!skill) throw ApiError.notFound("Skill not found.");
  res.json({
    success: true,
    message: "Skill updated successfully.",
    data: skill
  });
});

exports.deleteSkill = asyncHandler(async (req, res) => {
  const id = validateObjectId(req.params.id, "skill ID");
  const deleted = await skillService.deleteSkill(id);
  if (!deleted) throw ApiError.notFound("Skill not found.");
  res.json({
    success: true,
    message: "Skill deleted successfully."
  });
});
