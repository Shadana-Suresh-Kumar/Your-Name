function createCorsMiddleware(allowedOrigins = []) {
  const allowedSet = new Set(allowedOrigins);

  return (req, res, next) => {
    const origin = req.get("origin");
    if (!origin) return next();

    const isAllowed = allowedSet.size === 0
      ? false
      : allowedSet.has(origin) || allowedSet.has("*");

    if (isAllowed) {
      res.setHeader("Access-Control-Allow-Origin", allowedSet.has("*") ? "*" : origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,X-API-Key");
    }

    if (req.method === "OPTIONS") {
      return res.sendStatus(isAllowed ? 204 : 403);
    }

    return next();
  };
}

function requestLogger(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (req.path.startsWith("/api") || res.statusCode >= 400) {
      console.log(
        `[http] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`
      );
    }
  });
  next();
}

module.exports = { createCorsMiddleware, requestLogger };
