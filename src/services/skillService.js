const Skill = require("../models/Skill");
const { normalizeString, escapeRegex } = require("../utils/sanitize");

async function listSkills(query = {}) {
  const filter = {};

  const category = normalizeString(query.category);
  if (category && category.toLowerCase() !== "all") {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }

  const level = normalizeString(query.level);
  if (level) {
    filter.level = new RegExp(`^${escapeRegex(level)}$`, "i");
  }

  const skills = await Skill.find(filter).sort({ category: 1, order: 1, name: 1 }).lean();

  if (query.grouped === "true") {
    const grouped = skills.reduce((acc, skill) => {
      const key = skill.category || "General";
      if (!acc[key]) acc[key] = [];
      acc[key].push(skill);
      return acc;
    }, {});
    return { skills, grouped };
  }

  return { skills, grouped: null };
}

async function createSkill(data) {
  const skill = await Skill.create(data);
  return skill.toObject();
}

async function updateSkill(id, data) {
  return Skill.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).lean();
}

async function deleteSkill(id) {
  return Skill.findByIdAndDelete(id).lean();
}

module.exports = { listSkills, createSkill, updateSkill, deleteSkill };
