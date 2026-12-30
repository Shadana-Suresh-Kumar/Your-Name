const test = require("node:test");
const assert = require("node:assert/strict");

const { loadConfig } = require("../src/config/env");
const {
  escapeHtml,
  stripHeaderBreaks,
  isSafeHttpUrl,
  isValidObjectId
} = require("../src/utils/sanitize");
const {
  validateContactInput,
  validateProfileInput,
  validateProjectInput,
  validateSkillInput,
  validateContactStatus,
  validateObjectId
} = require("../src/validators/portfolioValidators");

test("loadConfig validates required MONGODB_URI outside test mode", () => {
  assert.throws(() => loadConfig({ NODE_ENV: "production" }), /MONGODB_URI/);
  assert.throws(
    () => loadConfig({ NODE_ENV: "development", MONGODB_URI: "http://invalid" }),
    /Invalid MONGODB_URI/
  );

  const cfg = loadConfig({
    NODE_ENV: "production",
    PORT: "8080",
    MONGODB_URI: "mongodb+srv://user:pass@cluster.mongodb.net/portfolio",
    SMTP_HOST: "smtp.example.com",
    SMTP_USER: "bot@example.com",
    SMTP_PASS: "secret",
    CONTACT_RECEIVER: "owner@example.com",
    CORS_ORIGIN: "https://example.com, https://www.example.com"
  });

  assert.equal(cfg.isProduction, true);
  assert.equal(cfg.port, 8080);
  assert.equal(cfg.smtp.enabled, true);
  assert.equal(cfg.trustProxy, 1);
  assert.deepEqual(cfg.corsOrigins, ["https://example.com", "https://www.example.com"]);
});

test("sanitize helpers neutralize HTML, header breaks, and unsafe URLs", () => {
  assert.equal(
    escapeHtml(`<script>alert("x")</script>`),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"
  );
  assert.equal(stripHeaderBreaks("Hello\r\nBcc: evil@example.com"), "Hello Bcc: evil@example.com");
  assert.equal(isSafeHttpUrl("https://github.com/user"), true);
  assert.equal(isSafeHttpUrl("http://localhost:3000"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
  assert.equal(isSafeHttpUrl("data:text/html,hi"), false);
  assert.equal(isValidObjectId("507f1f77bcf86cd799439011"), true);
  assert.equal(isValidObjectId("not-an-id"), false);
});

test("validateContactInput accepts valid payload, rejects invalid, catches honeypot", () => {
  const valid = validateContactInput({
    name: "  Alex Morgan  ",
    email: "  ALEX@Example.com ",
    subject: "Project collaboration",
    message: "Hello, I would love to discuss a web project with you."
  });
  assert.equal(valid.isSpam, false);
  assert.equal(valid.data.name, "Alex Morgan");
  assert.equal(valid.data.email, "alex@example.com");

  const spam = validateContactInput({
    website: "https://spam.example",
    name: "Bot",
    email: "bot@spam.example",
    subject: "Spam",
    message: "Buy things here right now."
  });
  assert.equal(spam.isSpam, true);

  assert.throws(
    () =>
      validateContactInput({
        name: "A",
        email: "bad-email",
        subject: "Hi",
        message: "Short"
      }),
    (err) => {
      assert.equal(err.statusCode, 400);
      assert.ok(err.details.name);
      assert.ok(err.details.email);
      assert.ok(err.details.subject);
      assert.ok(err.details.message);
      return true;
    }
  );
});

test("validateProfileInput, validateProjectInput, and validateSkillInput enforce rules", () => {
  const profile = validateProfileInput({
    name: "Developer",
    role: "Full-Stack Engineer",
    email: "dev@example.com",
    github: "https://github.com/dev"
  });
  assert.equal(profile.availability, "Available for opportunities");

  assert.throws(
    () =>
      validateProfileInput({
        name: "Dev",
        role: "Engineer",
        github: "javascript:alert(1)"
      }),
    (err) => err.statusCode === 400 && /HTTP\/HTTPS/.test(err.details.github)
  );

  const project = validateProjectInput({
    title: "Portfolio App",
    description: "Express and MongoDB powered portfolio.",
    techStack: ["Node.js", "MongoDB"],
    featured: true
  });
  assert.equal(project.featured, true);
  assert.throws(() => validateProjectInput({}, { partial: true }), /at least one field/);

  const skill = validateSkillInput({
    name: "Express.js",
    category: "Backend",
    level: "Intermediate",
    proficiency: 80
  });
  assert.equal(skill.proficiency, 80);
  assert.throws(
    () => validateSkillInput({ name: "X", proficiency: 150 }),
    (err) => err.statusCode === 400 && /0 and 100/.test(err.details.proficiency)
  );

  assert.deepEqual(validateContactStatus({ status: "REPLIED" }), { status: "replied" });
  assert.throws(() => validateContactStatus({ status: "deleted" }), /new, read, replied/);
  assert.throws(() => validateObjectId("123"), /Invalid ID/);
});
