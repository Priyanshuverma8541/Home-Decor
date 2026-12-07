const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  automationId: { type: mongoose.Schema.Types.ObjectId, ref: "SmartAutomation", required: true, index: true },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", default: null, index: true },
  trigger: { type: String, required: true, maxlength: 80 },
  recordType: { type: String, enum: ["lead"], default: "lead" },
  recordId: { type: mongoose.Schema.Types.ObjectId, required: true },
  status: { type: String, enum: ["success", "skipped", "failed"], required: true, index: true },
  reason: { type: String, trim: true, maxlength: 300, default: "" },
  actionsApplied: { type: Number, default: 0, min: 0 },
  startedAt: { type: Date, default: Date.now },
  finishedAt: { type: Date, default: Date.now },
}, { timestamps: true });
schema.index({ createdAt: -1 });

module.exports = mongoose.models.AutomationRun || mongoose.model("AutomationRun", schema);
