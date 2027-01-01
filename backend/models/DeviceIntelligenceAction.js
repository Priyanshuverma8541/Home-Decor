const mongoose = require("mongoose");

const actionSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  deviceId: { type: mongoose.Schema.Types.ObjectId, ref: "DeviceIntelligenceDevice", required: true, index: true },
  kind: { type: String, enum: ["open_url", "request_status"], required: true },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ["awaiting_device", "awaiting_user", "approved", "denied", "completed", "failed", "expired"], default: "awaiting_device", index: true },
  result: { type: String, maxlength: 500, default: "" },
  expiresAt: { type: Date, required: true, index: true },
  completedAt: { type: Date, default: null },
}, { timestamps: true, minimize: false });

actionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("DeviceIntelligenceAction", actionSchema);
