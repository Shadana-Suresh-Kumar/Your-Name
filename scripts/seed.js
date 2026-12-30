const { getConfig } = require("../src/config/env");
const { connectDB, disconnectDB } = require("../src/config/db");
const Profile = require("../src/models/Profile");
const Project = require("../src/models/Project");
const Skill = require("../src/models/Skill");

async function seed() {
  const config = getConfig();
  await connectDB(config.mongodbUri);

  console.log("[seed] Resetting profile, project, and skill collections...");
  await Promise.all([
    Profile.deleteMany({}),
    Project.deleteMany({}),
    Skill.deleteMany({})
  ]);

  await Profile.create({
    name: "Your Name",
    role: "Full-Stack Developer",
    headline: "I build fast, reliable web apps.",
    bio: "Full-stack developer building responsive frontends, RESTful APIs, and database-backed web applications. Update this profile in scripts/seed.js or via the admin API.",
    aboutBio:
      "I enjoy turning ideas into clean, maintainable software using HTML, CSS, JavaScript, Node.js, Express, and MongoDB. I focus on mobile-first interfaces, clear API design, and secure production deployments.",
    location: "Chennai, India",
    email: "hello@example.com",
    availability: "Available for opportunities",
    github: "https://github.com/",
    linkedin: "https://www.linkedin.com/",
    twitter: "",
    resumeUrl: "",
    highlights: [
      { value: "100%", label: "Responsive UI" },
      { value: "REST", label: "API Architecture" },
      { value: "∞", label: "Always learning" }
    ]
  });

  await Project.insertMany([
    {
      title: "Personal Portfolio Platform",
      description:
        "A full-stack portfolio website powered by Express REST APIs, MongoDB persistence, server-side email notifications, and a mobile-first frontend.",
      category: "Full-Stack",
      techStack: ["HTML", "CSS", "JavaScript", "Node.js", "Express.js", "MongoDB"],
      highlights: [
        "Dynamic profile, skills, and project content served from MongoDB",
        "Layered MVC architecture with centralized validation and error handling",
        "Rate-limited contact endpoint with Nodemailer SMTP integration"
      ],
      status: "Completed",
      featured: true,
      order: 1,
      liveUrl: "",
      sourceUrl: ""
    },
    {
      title: "Demand Paging Simulator",
      description:
        "An interactive operating-system simulator demonstrating FIFO, LRU, and Optimal page replacement algorithms with step-by-step memory frame visualization.",
      category: "Systems",
      techStack: ["HTML", "CSS", "JavaScript"],
      highlights: [
        "Real-time visualization of page hits, faults, and frame state",
        "Side-by-side hit ratio comparison across replacement strategies"
      ],
      status: "Completed",
      featured: true,
      order: 2,
      liveUrl: "",
      sourceUrl: ""
    },
    {
      title: "Creative Editing Showcase",
      description:
        "A responsive media gallery concept designed for presenting video edits, motion graphics, and creative visual projects with clean filtering.",
      category: "Frontend",
      techStack: ["HTML", "CSS", "JavaScript"],
      highlights: [
        "Mobile-first grid layout optimized for fast browsing",
        "Clean typography and accessible keyboard navigation"
      ],
      status: "In Progress",
      featured: false,
      order: 3,
      liveUrl: "",
      sourceUrl: ""
    }
  ]);

  await Skill.insertMany([
    { name: "HTML5", category: "Frontend", level: "Intermediate", proficiency: 85, order: 1 },
    { name: "CSS3", category: "Frontend", level: "Intermediate", proficiency: 80, order: 2 },
    { name: "JavaScript", category: "Frontend", level: "Intermediate", proficiency: 75, order: 3 },
    { name: "Responsive Design", category: "Frontend", level: "Intermediate", proficiency: 82, order: 4 },
    { name: "Node.js", category: "Backend", level: "Intermediate", proficiency: 72, order: 1 },
    { name: "Express.js", category: "Backend", level: "Intermediate", proficiency: 74, order: 2 },
    { name: "REST APIs", category: "Backend", level: "Intermediate", proficiency: 78, order: 3 },
    { name: "MongoDB", category: "Database", level: "Intermediate", proficiency: 70, order: 1 },
    { name: "Mongoose", category: "Database", level: "Intermediate", proficiency: 68, order: 2 },
    { name: "Git & GitHub", category: "Tools", level: "Intermediate", proficiency: 76, order: 1 },
    { name: "Nodemailer", category: "Tools", level: "Learning", proficiency: 60, order: 2 },
    { name: "Docker", category: "Tools", level: "Learning", proficiency: 50, order: 3 }
  ]);

  console.log("[seed] Sample portfolio data inserted successfully.");
  await disconnectDB();
}

seed().catch(async (error) => {
  console.error("[seed] Failed:", error.message);
  await disconnectDB();
  process.exit(1);
});
