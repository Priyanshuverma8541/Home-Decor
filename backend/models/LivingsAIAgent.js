const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, trim: true, lowercase: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 400, default: "" },
  audience: { type: String, enum: ["public", "internal"], default: "internal", index: true },
  instructions: { type: String, required: true, trim: true, maxlength: 4000 },
  provider: { type: String, enum: ["inherit", "gemini", "openai", "anthropic", "nvidia", "cloudflare"], default: "inherit" },
  model: { type: String, trim: true, maxlength: 120, default: "" },
  tools: { type: [{ type: String, enum: ["lead_funnel", "lead_sources", "follow_up_health", "marketing_consent_health", "workspace_summary", "development_task_summary"] }], default: [] },
  enabled: { type: Boolean, default: true, index: true },
  requiresApproval: { type: Boolean, default: true },
  system: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

module.exports = mongoose.models.LivingsAIAgent || mongoose.model("LivingsAIAgent", schema);
