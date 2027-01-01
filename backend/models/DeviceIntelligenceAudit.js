const mongoose = require("mongoose");

const auditSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  deviceId: { type: mongoose.Schema.Types.ObjectId, ref: "DeviceIntelligenceDevice", default: null, index: true },
  actor: { type: String, enum: ["admin", "device", "system"], required: true },
  action: { type: String, required: true, maxlength: 80 },
  capability: { type: String, maxlength: 40, default: "" },
  details: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false });

auditSchema.index({ ownerId: 1, createdAt: -1 });

module.exports = mongoose.model("DeviceIntelligenceAudit", auditSchema);
