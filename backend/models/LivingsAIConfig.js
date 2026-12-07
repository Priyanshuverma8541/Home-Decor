const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  key: { type: String, unique: true, default: "global" },
  provider: { type: String, enum: ["gemini", "openai", "anthropic"], default: "gemini" },
  model: { type: String, trim: true, maxlength: 120, default: "" },
  temperature: { type: Number, min: 0, max: 1, default: 0.3 },
  maxOutputTokens: { type: Number, min: 100, max: 4000, default: 1000 },
  ragEnabled: { type: Boolean, default: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

module.exports = mongoose.models.LivingsAIConfig || mongoose.model("LivingsAIConfig", schema);
