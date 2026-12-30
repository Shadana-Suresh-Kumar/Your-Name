const projectService = require("../services/projectService");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { validateObjectId, validateProjectInput } = require("../validators/portfolioValidators");

exports.getProjects = asyncHandler(async (req, res) => {
  const projects = await projectService.listProjects(req.query);
  res.json({
    success: true,
    count: projects.length,
    data: projects
  });
});

exports.getProjectById = asyncHandler(async (req, res) => {
  const id = validateObjectId(req.params.id, "project ID");
  const project = await projectService.getProjectById(id);
  if (!project) throw ApiError.notFound("Project not found.");
  res.json({ success: true, data: project });
});

exports.createProject = asyncHandler(async (req, res) => {
  const cleanData = validateProjectInput(req.body);
  const project = await projectService.createProject(cleanData);
  res.status(201).json({
    success: true,
    message: "Project created successfully.",
    data: project
  });
});

exports.updateProject = asyncHandler(async (req, res) => {
  const id = validateObjectId(req.params.id, "project ID");
  const cleanData = validateProjectInput(req.body, { partial: true });
  const project = await projectService.updateProject(id, cleanData);
  if (!project) throw ApiError.notFound("Project not found.");
  res.json({
    success: true,
    message: "Project updated successfully.",
    data: project
  });
});

exports.deleteProject = asyncHandler(async (req, res) => {
  const id = validateObjectId(req.params.id, "project ID");
  const deleted = await projectService.deleteProject(id);
  if (!deleted) throw ApiError.notFound("Project not found.");
  res.json({
    success: true,
    message: "Project deleted successfully."
  });
});
