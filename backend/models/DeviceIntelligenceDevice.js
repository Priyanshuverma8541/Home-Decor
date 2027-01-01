const mongoose = require("mongoose");

const capabilitySchema = new mongoose.Schema({
  key: { type: String, required: true, maxlength: 40 },
  status: { type: String, enum: ["granted", "denied", "revoked", "unsupported", "not-requested"], default: "not-requested" },
  grantedAt: { type: Date, default: null },
  updatedAt: { type: Date, default: Date.now },
}, { _id: false });

const deviceSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  deviceName: { type: String, required: true, trim: true, maxlength: 80 },
  platform: { type: String, enum: ["android", "ios", "web", "unknown"], default: "android" },
  appVersion: { type: String, trim: true, maxlength: 32, default: "" },
  credentialHash: { type: String, required: true, unique: true, select: false },
  state: { type: String, enum: ["paired", "revoked"], default: "paired", index: true },
  lastSeenAt: { type: Date, default: null, index: true },
  batteryPercent: { type: Number, min: 0, max: 100, default: null },
  isCharging: { type: Boolean, default: null },
  capabilities: { type: [capabilitySchema], default: [] },
  pairedAt: { type: Date, default: Date.now },
  revokedAt: { type: Date, default: null },
}, { timestamps: true, minimize: false });

deviceSchema.index({ ownerId: 1, state: 1, lastSeenAt: -1 });

module.exports = mongoose.model("DeviceIntelligenceDevice", deviceSchema);
