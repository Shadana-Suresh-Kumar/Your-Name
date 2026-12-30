const $ = (selector) => document.querySelector(selector);

const state = {
  profile: null,
  skills: [],
  projects: [],
  activeSkillCategory: "All",
  activeProjectFilter: "All"
};

async function fetchJSON(url, options = {}) {
  const response = await fetch(url, options);
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success === false) {
    const error = new Error(result.message || "Request failed. Please try again.");
    error.errors = result.errors || null;
    error.status = response.status;
    throw error;
  }
  return result;
}

function getSafeUrl(url) {
  if (!url || typeof url !== "string") return "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return "";
  } catch {
    return "";
  }
}

function createSafeLink(url, label, className = "") {
  const safeHref = getSafeUrl(url);
  if (!safeHref) return null;

  const anchor = document.createElement("a");
  anchor.href = safeHref;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.textContent = label;
  if (className) anchor.className = className;
  return anchor;
}

function renderCodePreview(profile, skills = []) {
  const pre = $("#codePreview");
  if (!pre) return;

  const topSkills = skills.slice(0, 3).map((s) => s.name);
  const displaySkills = topSkills.length ? topSkills : ["JavaScript", "Node.js", "MongoDB"];

  pre.replaceChildren();

  const appendText = (text, className) => {
    if (!className) {
      pre.append(document.createTextNode(text));
      return;
    }
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    pre.append(span);
  };

  appendText("const", "code-purple");
  appendText(" developer = {\n");
  appendText("  name: ");
  appendText(JSON.stringify(profile?.name || "Developer"), "code-green");
  appendText(",\n");
  appendText("  role: ");
  appendText(JSON.stringify(profile?.role || "Full-Stack Developer"), "code-green");
  appendText(",\n");
  appendText("  stack: [\n");
  displaySkills.forEach((skill, idx) => {
    appendText("    ");
    appendText(JSON.stringify(skill), "code-green");
    appendText(idx < displaySkills.length - 1 ? ",\n" : "\n");
  });
  appendText("  ],\n");
  appendText("  ready: ");
  appendText("true", "code-orange");
  appendText("\n};");
}

function renderSocialLinks(container, profile) {
  if (!container || !profile) return;
  container.replaceChildren();

  const items = [
    { url: profile.github, label: "GitHub ↗" },
    { url: profile.linkedin, label: "LinkedIn ↗" },
    { url: profile.twitter, label: "Twitter / X ↗" }
  ];

  items.forEach(({ url, label }) => {
    const link = createSafeLink(url, label);
    if (link) container.append(link);
  });
}

function showStateMessage(container, text, onRetry) {
  container.replaceChildren();
  const box = document.createElement("div");
  box.className = "state-box";

  const message = document.createElement("p");
  message.textContent = text;
  box.append(message);

  if (typeof onRetry === "function") {
    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "button secondary";
    retryBtn.textContent = "Retry";
    retryBtn.addEventListener("click", onRetry);
    box.append(retryBtn);
  }

  container.append(box);
}

async function loadProfile() {
  try {
    const { data } = await fetchJSON("/api/profile");
    state.profile = data;

    $("#heroName").textContent = data.name;
    $("#heroHeadline").textContent = data.headline || "I build for the web.";
    $("#heroBio").textContent = data.bio || "";
    $("#aboutBio").textContent = data.aboutBio || data.bio || "";
    $("#heroAvailability").textContent = (data.availability || "Available for opportunities").toUpperCase();
    $("#heroLocation").textContent = data.location ? `⌖ ${data.location}` : "";
    $("#chipRole").textContent = `✦ ${data.role || "Full-Stack"}`;

    const firstName = (data.name || "PORTFOLIO").split(/\s+/)[0].toUpperCase();
    for (const selector of ["#navBrand", "#footerBrand"]) {
      const brand = $(selector);
      if (brand) {
        brand.replaceChildren(document.createTextNode(firstName));
        const dot = document.createElement("span");
        dot.textContent = ".";
        brand.append(dot);
      }
    }

    const resumeLink = $("#resumeLink");
    const safeResume = getSafeUrl(data.resumeUrl);
    if (safeResume) {
      resumeLink.href = safeResume;
      resumeLink.classList.remove("hidden");
    } else {
      resumeLink.classList.add("hidden");
    }

    const contactEmail = $("#contactEmail");
    if (data.email) {
      contactEmail.textContent = `${data.email} ↗`;
      contactEmail.href = `mailto:${data.email}`;
      contactEmail.classList.remove("hidden");
    } else {
      contactEmail.classList.add("hidden");
    }

    if (data.stats) {
      $("#statProjects").textContent = `${data.stats.projects}+`;
      $("#statSkills").textContent = `${data.stats.skills}+`;
    }

    if (Array.isArray(data.highlights) && data.highlights.length > 0) {
      $("#statHighlightValue").textContent = data.highlights[0].value;
      $("#statHighlightLabel").textContent = data.highlights[0].label;
    }

    renderSocialLinks($("#heroSocials"), data);
    renderSocialLinks($("#contactSocials"), data);
    renderCodePreview(data, state.skills);

    const year = new Date().getFullYear();
    $("#footerCopy").textContent = `© ${year} ${data.name}. Built with Express & MongoDB.`;
    document.title = `${data.name} | ${data.role || "Portfolio"}`;
  } catch (error) {
    $("#heroBio").textContent = "Portfolio profile is currently unavailable. Please ensure the server and database are running.";
    console.error("[profile]", error.message);
  }
}

function renderSkillFilters() {
  const container = $("#skillFilters");
  if (!container) return;

  const categories = ["All", ...new Set(state.skills.map((s) => s.category || "General"))];
  container.replaceChildren();

  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `filter-btn${state.activeSkillCategory === category ? " active" : ""}`;
    button.role = "tab";
    button.setAttribute("aria-selected", String(state.activeSkillCategory === category));
    button.textContent = category;
    button.addEventListener("click", () => {
      state.activeSkillCategory = category;
      renderSkillFilters();
      renderSkills();
    });
    container.append(button);
  });
}

function renderSkills() {
  const grid = $("#skillsGrid");
  grid.replaceChildren();

  const visible =
    state.activeSkillCategory === "All"
      ? state.skills
      : state.skills.filter((s) => (s.category || "General") === state.activeSkillCategory);

  if (!visible.length) {
    showStateMessage(grid, "No skills found for this category.");
    return;
  }

  visible.forEach((skill) => {
    const card = document.createElement("article");
    card.className = "skill-card";

    const top = document.createElement("div");
    top.className = "skill-top";

    const title = document.createElement("h3");
    title.textContent = skill.name;

    const level = document.createElement("span");
    level.className = "skill-level";
    level.textContent = skill.level;

    top.append(title, level);

    const category = document.createElement("p");
    category.className = "skill-category";
    category.textContent = skill.category || "General";

    const bar = document.createElement("div");
    bar.className = "skill-bar";
    bar.setAttribute("aria-hidden", "true");

    const fill = document.createElement("div");
    fill.className = "skill-bar-fill";
    const pct = Math.min(100, Math.max(10, Number(skill.proficiency) || 60));
    fill.style.width = `${pct}%`;

    bar.append(fill);
    card.append(top, category, bar);
    grid.append(card);
  });
}

async function loadSkills() {
  const grid = $("#skillsGrid");
  try {
    const { data } = await fetchJSON("/api/skills");
    state.skills = Array.isArray(data) ? data : [];
    renderSkillFilters();
    renderSkills();
    renderCodePreview(state.profile, state.skills);
  } catch (error) {
    showStateMessage(grid, "Could not load skills from the API.", loadSkills);
  }
}

function openProjectModal(project) {
  const modal = $("#projectModal");
  if (!modal) return;

  $("#modalCategory").textContent = project.category || (project.featured ? "Featured" : "Project");
  $("#modalTitle").textContent = project.title;
  $("#modalDescription").textContent = project.description;

  const highlightsWrap = $("#modalHighlightsWrap");
  const highlightsList = $("#modalHighlights");
  highlightsList.replaceChildren();
  if (Array.isArray(project.highlights) && project.highlights.length > 0) {
    project.highlights.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      highlightsList.append(li);
    });
    highlightsWrap.classList.remove("hidden");
  } else {
    highlightsWrap.classList.add("hidden");
  }

  const tags = $("#modalTags");
  tags.replaceChildren();
  (project.techStack || []).forEach((tech) => {
    const chip = document.createElement("span");
    chip.textContent = tech;
    tags.append(chip);
  });

  const links = $("#modalLinks");
  links.replaceChildren();
  const live = createSafeLink(project.liveUrl, "Live Demo ↗");
  const source = createSafeLink(project.sourceUrl, "Source Code ↗");
  if (live) links.append(live);
  if (source) links.append(source);

  modal.showModal();
}

function renderProjectFilters() {
  const container = $("#projectFilters");
  if (!container) return;

  const categories = [...new Set(state.projects.map((p) => p.category).filter(Boolean))];
  const filters = ["All", "Featured", ...categories];
  container.replaceChildren();

  filters.forEach((filter) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `filter-btn${state.activeProjectFilter === filter ? " active" : ""}`;
    button.role = "tab";
    button.setAttribute("aria-selected", String(state.activeProjectFilter === filter));
    button.textContent = filter;
    button.addEventListener("click", () => {
      state.activeProjectFilter = filter;
      renderProjectFilters();
      renderProjects();
    });
    container.append(button);
  });
}

function renderProjects() {
  const grid = $("#projectsGrid");
  grid.replaceChildren();

  let visible = state.projects;
  if (state.activeProjectFilter === "Featured") {
    visible = state.projects.filter((p) => p.featured);
  } else if (state.activeProjectFilter !== "All") {
    visible = state.projects.filter((p) => p.category === state.activeProjectFilter);
  }

  if (!visible.length) {
    showStateMessage(grid, "No projects match this filter yet.");
    return;
  }

  visible.forEach((project, index) => {
    const card = document.createElement("article");
    card.className = "project-card";

    const top = document.createElement("div");
    top.className = "project-card-top";

    const number = document.createElement("span");
    number.className = "project-number";
    number.textContent = `PROJECT / ${String(index + 1).padStart(2, "0")}`;
    top.append(number);

    if (project.featured) {
      const badge = document.createElement("span");
      badge.className = "project-badge";
      badge.textContent = "Featured";
      top.append(badge);
    }

    const title = document.createElement("h3");
    title.textContent = project.title;

    const description = document.createElement("p");
    description.textContent = project.description;

    const tags = document.createElement("div");
    tags.className = "tags";
    (project.techStack || []).forEach((tech) => {
      const tag = document.createElement("span");
      tag.textContent = tech;
      tags.append(tag);
    });

    const footer = document.createElement("div");
    footer.className = "project-footer";

    const links = document.createElement("div");
    links.className = "project-links";
    const live = createSafeLink(project.liveUrl, "Live ↗");
    const source = createSafeLink(project.sourceUrl, "Source ↗");
    if (live) links.append(live);
    if (source) links.append(source);

    const detailsBtn = document.createElement("button");
    detailsBtn.type = "button";
    detailsBtn.className = "details-btn";
    detailsBtn.textContent = "Details →";
    detailsBtn.addEventListener("click", () => openProjectModal(project));

    footer.append(links, detailsBtn);
    card.append(top, title, description, tags, footer);
    grid.append(card);
  });
}

async function loadProjects() {
  const grid = $("#projectsGrid");
  try {
    const { data } = await fetchJSON("/api/projects");
    state.projects = Array.isArray(data) ? data : [];
    renderProjectFilters();
    renderProjects();
  } catch (error) {
    showStateMessage(grid, "Could not load projects from the API.", loadProjects);
  }
}

/* Contact Form Validation & Submission */
const contactForm = $("#contactForm");
const messageInput = $("#message");
const messageCounter = $("#messageCounter");

function clearFormErrors() {
  ["name", "email", "subject", "message"].forEach((field) => {
    const input = $(`#${field}`);
    const errorEl = $(`#error-${field}`);
    if (input) input.classList.remove("invalid");
    if (errorEl) errorEl.textContent = "";
  });
}

function applyFieldErrors(errors = {}) {
  Object.entries(errors).forEach(([field, msg]) => {
    const input = $(`#${field}`);
    const errorEl = $(`#error-${field}`);
    if (input) input.classList.add("invalid");
    if (errorEl) errorEl.textContent = msg;
  });
}

if (messageInput && messageCounter) {
  messageInput.addEventListener("input", () => {
    messageCounter.textContent = `${messageInput.value.length} / 2000`;
  });
}

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFormErrors();

  const submitButton = $("#submitButton");
  const submitLabel = $("#submitLabel");
  const status = $("#formStatus");
  status.className = "form-status";
  status.textContent = "";

  const payload = Object.fromEntries(new FormData(contactForm).entries());

  submitButton.disabled = true;
  submitLabel.textContent = "Sending…";

  try {
    const result = await fetchJSON("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    status.textContent = result.message;
    status.classList.add("success");
    contactForm.reset();
    if (messageCounter) messageCounter.textContent = "0 / 2000";
  } catch (error) {
    status.textContent = error.message;
    status.classList.add("error");
    if (error.errors) {
      applyFieldErrors(error.errors);
    }
  } finally {
    submitButton.disabled = false;
    submitLabel.textContent = "Send message";
  }
});

/* Modal Controls */
const projectModal = $("#projectModal");
const modalClose = $("#modalClose");
if (modalClose && projectModal) {
  modalClose.addEventListener("click", () => projectModal.close());
  projectModal.addEventListener("click", (event) => {
    if (event.target === projectModal) projectModal.close();
  });
}

/* Mobile Navigation */
const menuToggle = $("#menuToggle");
const navLinks = $("#navLinks");

function closeMenu() {
  navLinks.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

/* Bootstrap */
loadProfile();
loadSkills();
loadProjects();
