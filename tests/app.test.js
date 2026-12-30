const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

process.env.NODE_ENV = "test";
const { loadConfig } = require("../src/config/env");
const { disconnectDB } = require("../src/config/db");
const createApp = require("../src/app");

async function withServer(configOverrides, fn) {
  const config = loadConfig({
    NODE_ENV: "test",
    ...configOverrides
  });
  const app = createApp(config);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

test("Express app serves index.html, security headers, health, and 404 JSON", async () => {
  await withServer({}, async (baseUrl) => {
    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get("x-powered-by"), null);
    assert.ok(home.headers.get("content-security-policy"));
    assert.match(home.headers.get("cache-control") || "", /no-cache/);
    const html = await home.text();
    assert.match(html, /contactForm/);

    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    const healthJson = await health.json();
    assert.equal(healthJson.success, true);
    assert.ok(healthJson.data.timestamp);

    const missing = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(missing.status, 404);
    const missingJson = await missing.json();
    assert.equal(missingJson.success, false);
  });
});

test("Contact validation and honeypot work before database write", async () => {
  await withServer({}, async (baseUrl) => {
    const invalid = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "X", email: "bad", subject: "Hi", message: "No" })
    });
    assert.equal(invalid.status, 400);
    const invalidJson = await invalid.json();
    assert.equal(invalidJson.success, false);
    assert.ok(invalidJson.errors.name);
    assert.ok(invalidJson.errors.email);
    assert.ok(invalidJson.errors.subject);
    assert.ok(invalidJson.errors.message);

    const spam = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        website: "http://spam.example",
        name: "Bot",
        email: "bot@example.com",
        subject: "Spam",
        message: "Ignore this spam message"
      })
    });
    assert.equal(spam.status, 201);
    const spamJson = await spam.json();
    assert.equal(spamJson.success, true);
  });
});

test("Admin endpoints fail closed without key and reject invalid ObjectId", async () => {
  await withServer({}, async (baseUrl) => {
    const disabled = await fetch(`${baseUrl}/api/contact`);
    assert.equal(disabled.status, 503);

    const badId = await fetch(`${baseUrl}/api/projects/not-a-valid-id`);
    assert.equal(badId.status, 400);
  });
});

test("Invalid JSON payload returns 400 JSON error", async () => {
  await withServer({}, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.match(json.message, /Invalid JSON/i);
  });
});

test("createApp works when invoked directly as a Vercel (req, res) handler", async () => {
  const server = http.createServer(createApp);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.match(html, /contactForm/);

    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    const healthJson = await health.json();
    assert.equal(healthJson.success, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
});
