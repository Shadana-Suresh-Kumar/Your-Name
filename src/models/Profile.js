const mongoose = require("mongoose");

const highlightSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, trim: true, maxlength: 20 },
    label: { type: String, required: true, trim: true, maxlength: 40 }
  },
  { _id: false }
);

const profileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    headline: { type: String, default: "I build for the web.", trim: true, maxlength: 140 },
    bio: { type: String, default: "", trim: true, maxlength: 500 },
    aboutBio: { type: String, default: "", trim: true, maxlength: 1500 },
    location: { type: String, default: "", trim: true, maxlength: 100 },
    email: { type: String, default: "", trim: true, lowercase: true, maxlength: 254 },
    availability: {
      type: String,
      default: "Available for opportunities",
      trim: true,
      maxlength: 80
    },
    github: { type: String, default: "", trim: true },
    linkedin: { type: String, default: "", trim: true },
    twitter: { type: String, default: "", trim: true },
    resumeUrl: { type: String, default: "", trim: true },
    avatarUrl: { type: String, default: "", trim: true },
    highlights: { type: [highlightSchema], default: [] }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Profile", profileSchema);
