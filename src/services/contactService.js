const Contact = require("../models/Contact");
const { sendContactEmail } = require("./emailService");
const { normalizeString } = require("../utils/sanitize");
const { CONTACT_STATUSES } = require("../validators/portfolioValidators");

async function submitContact(cleanData) {
  const saved = await Contact.create(cleanData);

  let emailSent = false;
  let emailError = "";

  try {
    const result = await sendContactEmail(cleanData);
    emailSent = result.sent;
  } catch (error) {
    emailError = String(error.message || "Email delivery failed").slice(0, 300);
    console.error("[email] Delivery failed:", emailError);
  }

  if (emailSent || emailError) {
    saved.emailSent = emailSent;
    saved.emailError = emailError;
    await saved.save();
  }

  return {
    id: saved._id,
    emailSent,
    emailError: Boolean(emailError)
  };
}

async function listContacts(query = {}) {
  const filter = {};
  const status = normalizeString(query.status).toLowerCase();
  if (status && CONTACT_STATUSES.has(status)) {
    filter.status = status;
  }

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Contact.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Contact.countDocuments(filter)
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1
    }
  };
}

async function updateContactStatus(id, status) {
  return Contact.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true, runValidators: true }
  ).lean();
}

async function deleteContact(id) {
  return Contact.findByIdAndDelete(id).lean();
}

module.exports = {
  submitContact,
  listContacts,
  updateContactStatus,
  deleteContact
};
