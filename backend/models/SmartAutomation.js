const mongoose = require("mongoose");

const conditionSchema = new mongoose.Schema({
  field: { type: String, enum: ["status", "source", "city", "hasEmail", "hasPhone", "marketingConsent"], required: true },
  operator: { type: String, enum: ["equals", "not_equals"], default: "equals" },
  value: { type: mongoose.Schema.Types.Mixed },
}, { _id: false });
const stepSchema = new mongoose.Schema({
  type: { type: String, enum: ["add_lead_tag", "set_follow_up", "set_lead_status"], required: true },
  value: { type: mongoose.Schema.Types.Mixed },
}, { _id: false });
const schema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", default: null, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  trigger: { type: String, enum: ["manual", "lead.created"], default: "manual", index: true },
  conditions: { type: [conditionSchema], default: [] },
  steps: { type: [stepSchema], default: [] },
  status: { type: String, enum: ["draft", "active", "paused", "archived"], default: "draft", index: true },
  approvalRequired: { type: Boolean, default: true },
  version: { type: Number, default: 1, min: 1 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });
schema.index({ tenantId: 1, trigger: 1, status: 1 });

module.exports = mongoose.models.SmartAutomation || mongoose.model("SmartAutomation", schema);
