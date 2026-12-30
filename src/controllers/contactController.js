const contactService = require("../services/contactService");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const {
  validateContactInput,
  validateContactStatus,
  validateObjectId
} = require("../validators/portfolioValidators");

exports.createContact = asyncHandler(async (req, res) => {
  const { isSpam, data } = validateContactInput(req.body);

  if (isSpam) {
    return res.status(201).json({
      success: true,
      message: "Thank you for your message."
    });
  }

  const result = await contactService.submitContact(data);

  let message = "Message sent successfully! I'll get back to you soon.";
  if (!result.emailSent && result.emailError) {
    message = "Message saved successfully, though email notification could not be sent right now.";
  } else if (!result.emailSent) {
    message = "Message saved successfully! (Email notifications are not currently configured.)";
  }

  return res.status(201).json({
    success: true,
    message,
    data: {
      id: result.id,
      emailSent: result.emailSent
    }
  });
});

exports.getContacts = asyncHandler(async (req, res) => {
  const result = await contactService.listContacts(req.query);
  res.json({
    success: true,
    pagination: result.pagination,
    data: result.items
  });
});

exports.updateContactStatus = asyncHandler(async (req, res) => {
  const id = validateObjectId(req.params.id, "contact ID");
  const { status } = validateContactStatus(req.body);
  const updated = await contactService.updateContactStatus(id, status);
  if (!updated) throw ApiError.notFound("Contact message not found.");
  res.json({
    success: true,
    message: "Message status updated.",
    data: updated
  });
});

exports.deleteContact = asyncHandler(async (req, res) => {
  const id = validateObjectId(req.params.id, "contact ID");
  const deleted = await contactService.deleteContact(id);
  if (!deleted) throw ApiError.notFound("Contact message not found.");
  res.json({
    success: true,
    message: "Contact message deleted."
  });
});
