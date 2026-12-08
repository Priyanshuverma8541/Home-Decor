const mongoose = require("mongoose");

const developerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  headline: { type: String, trim: true, maxlength: 140, default: "Developer" },
  bio: { type: String, trim: true, maxlength: 800, default: "" },
  skills: [{ type: String, trim: true, maxlength: 50 }],
  achievements: [{ type: String, trim: true, maxlength: 160 }],
  portfolioUrl: { type: String, trim: true, maxlength: 500, default: "" },
  githubUrl: { type: String, trim: true, maxlength: 500, default: "" },
  linkedinUrl: { type: String, trim: true, maxlength: 500, default: "" },
  discoverable: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.models.DeveloperProfile || mongoose.model("DeveloperProfile", developerProfileSchema);
