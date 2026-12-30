const Project = require("../models/Project");
const { normalizeString, escapeRegex } = require("../utils/sanitize");

async function listProjects(query = {}) {
  const filter = {};

  if (query.featured === "true") filter.featured = true;
  if (query.featured === "false") filter.featured = false;

  const category = normalizeString(query.category);
  if (category && category.toLowerCase() !== "all") {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }

  const tech = normalizeString(query.tech);
  if (tech) {
    filter.techStack = new RegExp(`^${escapeRegex(tech)}$`, "i");
  }

  const search = normalizeString(query.q);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: pattern }, { description: pattern }, { techStack: pattern }];
  }

  return Project.find(filter).sort({ featured: -1, order: 1, createdAt: -1 }).lean();
}

async function getProjectById(id) {
  return Project.findById(id).lean();
}

async function createProject(data) {
  const project = await Project.create(data);
  return project.toObject();
}

async function updateProject(id, data) {
  return Project.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).lean();
}

async function deleteProject(id) {
  return Project.findByIdAndDelete(id).lean();
}

module.exports = {
  listProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject
};
