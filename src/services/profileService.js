const Profile = require("../models/Profile");
const Project = require("../models/Project");
const Skill = require("../models/Skill");

async function getProfileWithStats() {
  const [profile, projectCount, featuredCount, skillCount] = await Promise.all([
    Profile.findOne().sort({ updatedAt: -1 }).lean(),
    Project.countDocuments(),
    Project.countDocuments({ featured: true }),
    Skill.countDocuments()
  ]);

  if (!profile) return null;

  return {
    ...profile,
    stats: {
      projects: projectCount,
      featuredProjects: featuredCount,
      skills: skillCount
    }
  };
}

async function upsertProfile(data) {
  const existing = await Profile.findOne().sort({ updatedAt: -1 });
  if (existing) {
    Object.assign(existing, data);
    await existing.save();
    return existing.toObject();
  }
  const created = await Profile.create(data);
  return created.toObject();
}

module.exports = { getProfileWithStats, upsertProfile };
