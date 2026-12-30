function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function stripHeaderBreaks(value) {
  return normalizeString(value).replace(/[\r\n]+/g, " ");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSafeHttpUrl(url) {
  const trimmed = normalizeString(url);
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidObjectId(id) {
  return typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
}

module.exports = {
  normalizeString,
  stripHeaderBreaks,
  escapeHtml,
  isSafeHttpUrl,
  escapeRegex,
  isValidObjectId
};
