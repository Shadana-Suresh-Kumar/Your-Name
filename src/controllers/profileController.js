const profileService = require("../services/profileService");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { validateProfileInput } = require("../validators/portfolioValidators");

exports.getProfile = asyncHandler(async (_req, res) => {
  const profile = await profileService.getProfileWithStats();
  if (!profile) {
    throw ApiError.notFound("Profile not found. Run npm run seed to load portfolio data.");
  }
  res.json({ success: true, data: profile });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const cleanData = validateProfileInput(req.body);
  const profile = await profileService.upsertProfile(cleanData);
  res.json({
    success: true,
    message: "Profile updated successfully.",
    data: profile
  });
});
