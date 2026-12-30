const mongoose = require("mongoose");

const cache = globalThis.__portfolioMongoose || {
  conn: null,
  promise: null,
  listenersAttached: false
};
globalThis.__portfolioMongoose = cache;

function attachConnectionListeners() {
  if (cache.listenersAttached) return;
  cache.listenersAttached = true;

  mongoose.connection.on("connected", () => {
    console.log("[db] MongoDB connected");
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("[db] MongoDB disconnected");
  });

  mongoose.connection.on("error", (error) => {
    console.error("[db] MongoDB error:", error.message);
  });
}

async function connectDB(uri) {
  if (!uri) {
    throw new Error("Database connection URI is required.");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cache.promise) {
    return cache.promise;
  }

  attachConnectionListeners();
  mongoose.set("strictQuery", true);

  cache.promise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 7000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10
    })
    .then((m) => {
      cache.conn = m.connection;
      return cache.conn;
    })
    .catch((error) => {
      cache.promise = null;
      throw error;
    });

  return cache.promise;
}

async function disconnectDB() {
  cache.conn = null;
  cache.promise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDBStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting"
  };
  return states[mongoose.connection.readyState] || "unknown";
}

module.exports = { connectDB, disconnectDB, getDBStatus };
