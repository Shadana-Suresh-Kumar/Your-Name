const ApiError = require("../utils/ApiError");
const { normalizeString, isSafeHttpUrl, isValidObjectId } = require("../utils/sanitize");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SKILL_LEVELS = new Set(["Beginner", "Intermediate", "Advanced", "Learning"]);
const CONTACT_STATUSES = new Set(["new", "read", "replied"]);
const PROJECT_STATUSES = new Set(["Completed", "In Progress", "Archived"]);

function throwIfErrors(errors, message = "Validation failed.") {
  if (Object.keys(errors).length > 0) {
    throw ApiError.badRequest(message, errors);
  }
}

function validateObjectId(id, label = "ID") {
  if (!isValidObjectId(id)) {
    throw ApiError.badRequest(`Invalid ${label} format.`);
  }
  return id;
}

function validateContactInput(body = {}) {
  const errors = {};
  const honeypot = normalizeString(body.website);

  if (honeypot) {
    return { isSpam: true, data: null };
  }

  const name = normalizeString(body.name);
  const email = normalizeString(body.email).toLowerCase();
  const subject = normalizeString(body.subject);
  const message = normalizeString(body.message);

  if (!name) errors.name = "Name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 80) errors.name = "Name must be 80 characters or fewer.";

  if (!email) errors.email = "Email address is required.";
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!subject) errors.subject = "Subject is required.";
  else if (subject.length < 3) errors.subject = "Subject must be at least 3 characters.";
  else if (subject.length > 120) errors.subject = "Subject must be 120 characters or fewer.";

  if (!message) errors.message = "Message is required.";
  else if (message.length < 10) errors.message = "Message must be at least 10 characters.";
  else if (message.length > 2000) errors.message = "Message must be 2000 characters or fewer.";

  throwIfErrors(errors, "Please fix the highlighted fields.");

  return {
    isSpam: false,
    data: { name, email, subject, message }
  };
}

function validateContactStatus(body = {}) {
  const status = normalizeString(body.status).toLowerCase();
  if (!CONTACT_STATUSES.has(status)) {
    throw ApiError.badRequest("Status must be one of: new, read, replied.");
  }
  return { status };
}

function validateProfileInput(body = {}) {
  const errors = {};
  const name = normalizeString(body.name);
  const role = normalizeString(body.role);
  const headline = normalizeString(body.headline);
  const bio = normalizeString(body.bio);
  const aboutBio = normalizeString(body.aboutBio);
  const location = normalizeString(body.location);
  const email = normalizeString(body.email).toLowerCase();
  const availability = normalizeString(body.availability);
  const github = normalizeString(body.github);
  const linkedin = normalizeString(body.linkedin);
  const twitter = normalizeString(body.twitter);
  const resumeUrl = normalizeString(body.resumeUrl);
  const avatarUrl = normalizeString(body.avatarUrl);

  if (!name || name.length > 80) errors.name = "Name is required (max 80 characters).";
  if (!role || role.length > 100) errors.role = "Role is required (max 100 characters).";
  if (headline.length > 140) errors.headline = "Headline must be 140 characters or fewer.";
  if (bio.length > 500) errors.bio = "Bio must be 500 characters or fewer.";
  if (aboutBio.length > 1500) errors.aboutBio = "About bio must be 1500 characters or fewer.";
  if (location.length > 100) errors.location = "Location must be 100 characters or fewer.";
  if (email && (email.length > 254 || !EMAIL_PATTERN.test(email))) {
    errors.email = "Please provide a valid email address.";
  }
  if (availability.length > 80) errors.availability = "Availability must be 80 characters or fewer.";

  for (const [key, value] of Object.entries({ github, linkedin, twitter, resumeUrl, avatarUrl })) {
    if (value && !isSafeHttpUrl(value)) {
      errors[key] = `${key} must be a valid HTTP/HTTPS URL.`;
    }
  }

  let highlights = [];
  if (Array.isArray(body.highlights)) {
    highlights = body.highlights
      .slice(0, 4)
      .map((item) => ({
        value: normalizeString(item?.value).slice(0, 20),
        label: normalizeString(item?.label).slice(0, 40)
      }))
      .filter((item) => item.value && item.label);
  }

  throwIfErrors(errors);

  return {
    name,
    role,
    headline,
    bio,
    aboutBio,
    location,
    email,
    availability: availability || "Available for opportunities",
    github,
    linkedin,
    twitter,
    resumeUrl,
    avatarUrl,
    highlights
  };
}

function validateProjectInput(body = {}, { partial = false } = {}) {
  const errors = {};
  const data = {};

  if (!partial || body.title !== undefined) {
    const title = normalizeString(body.title);
    if (!title || title.length > 100) errors.title = "Title is required (max 100 characters).";
    data.title = title;
  }

  if (!partial || body.description !== undefined) {
    const description = normalizeString(body.description);
    if (!description || description.length > 600) {
      errors.description = "Description is required (max 600 characters).";
    }
    data.description = description;
  }

  if (body.category !== undefined) {
    const category = normalizeString(body.category);
    if (category.length > 50) errors.category = "Category must be 50 characters or fewer.";
    data.category = category || "Full-Stack";
  }

  if (body.techStack !== undefined) {
    if (!Array.isArray(body.techStack)) {
      errors.techStack = "Tech stack must be an array of strings.";
    } else {
      data.techStack = body.techStack
        .map((item) => normalizeString(item))
        .filter(Boolean)
        .slice(0, 12);
    }
  }

  if (body.highlights !== undefined) {
    if (!Array.isArray(body.highlights)) {
      errors.highlights = "Highlights must be an array of strings.";
    } else {
      data.highlights = body.highlights
        .map((item) => normalizeString(item).slice(0, 200))
        .filter(Boolean)
        .slice(0, 8);
    }
  }

  for (const field of ["liveUrl", "sourceUrl", "imageUrl"]) {
    if (body[field] !== undefined) {
      const value = normalizeString(body[field]);
      if (value && !isSafeHttpUrl(value)) {
        errors[field] = `${field} must be a valid HTTP/HTTPS URL.`;
      }
      data[field] = value;
    }
  }

  if (body.status !== undefined) {
    const status = normalizeString(body.status);
    if (!PROJECT_STATUSES.has(status)) {
      errors.status = "Status must be Completed, In Progress, or Archived.";
    }
    data.status = status;
  }

  if (body.featured !== undefined) {
    data.featured = Boolean(body.featured);
  }

  if (body.order !== undefined) {
    const order = Number(body.order);
    if (!Number.isFinite(order) || order < 0) {
      errors.order = "Order must be a non-negative number.";
    }
    data.order = Math.floor(order);
  }

  if (partial && Object.keys(data).length === 0) {
    throw ApiError.badRequest("Provide at least one field to update.");
  }

  throwIfErrors(errors);
  return data;
}

function validateSkillInput(body = {}, { partial = false } = {}) {
  const errors = {};
  const data = {};

  if (!partial || body.name !== undefined) {
    const name = normalizeString(body.name);
    if (!name || name.length > 60) errors.name = "Skill name is required (max 60 characters).";
    data.name = name;
  }

  if (!partial || body.category !== undefined) {
    const category = normalizeString(body.category) || "General";
    if (category.length > 40) errors.category = "Category must be 40 characters or fewer.";
    data.category = category;
  }

  if (body.level !== undefined) {
    const level = normalizeString(body.level);
    if (!SKILL_LEVELS.has(level)) {
      errors.level = "Level must be Beginner, Intermediate, Advanced, or Learning.";
    }
    data.level = level;
  }

  if (body.proficiency !== undefined) {
    const proficiency = Number(body.proficiency);
    if (!Number.isFinite(proficiency) || proficiency < 0 || proficiency > 100) {
      errors.proficiency = "Proficiency must be a number between 0 and 100.";
    }
    data.proficiency = Math.round(proficiency);
  }

  if (body.order !== undefined) {
    const order = Number(body.order);
    if (!Number.isFinite(order) || order < 0) {
      errors.order = "Order must be a non-negative number.";
    }
    data.order = Math.floor(order);
  }

  if (partial && Object.keys(data).length === 0) {
    throw ApiError.badRequest("Provide at least one field to update.");
  }

  throwIfErrors(errors);
  return data;
}

module.exports = {
  EMAIL_PATTERN,
  SKILL_LEVELS,
  CONTACT_STATUSES,
  PROJECT_STATUSES,
  validateObjectId,
  validateContactInput,
  validateContactStatus,
  validateProfileInput,
  validateProjectInput,
  validateSkillInput
};
