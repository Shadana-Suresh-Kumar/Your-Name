const mongoose = require("mongoose");

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    category: { type: String, default: "General", trim: true, maxlength: 40 },
    level: {
      type: String,
      default: "Learning",
      enum: ["Beginner", "Intermediate", "Advanced", "Learning"]
    },
    proficiency: { type: Number, default: 60, min: 0, max: 100 },
    order: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

skillSchema.index({ category: 1, order: 1, name: 1 });
skillSchema.index({ name: 1, category: 1 }, { unique: true });

module.exports = mongoose.model("Skill", skillSchema);
