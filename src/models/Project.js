const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 600 },
    category: { type: String, default: "Full-Stack", trim: true, maxlength: 50 },
    techStack: { type: [{ type: String, trim: true }], default: [] },
    highlights: { type: [{ type: String, trim: true, maxlength: 200 }], default: [] },
    liveUrl: { type: String, default: "", trim: true },
    sourceUrl: { type: String, default: "", trim: true },
    imageUrl: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["Completed", "In Progress", "Archived"],
      default: "Completed"
    },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

projectSchema.index({ featured: -1, order: 1, createdAt: -1 });
projectSchema.index({ category: 1 });
projectSchema.index({ techStack: 1 });

module.exports = mongoose.model("Project", projectSchema);
