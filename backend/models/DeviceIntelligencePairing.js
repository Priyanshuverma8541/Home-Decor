const mongoose = require("mongoose");

const pairingSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  codeHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, required: true },
  claimedAt: { type: Date, default: null },
  deviceId: { type: mongoose.Schema.Types.ObjectId, ref: "DeviceIntelligenceDevice", default: null },
}, { timestamps: true });

pairingSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("DeviceIntelligencePairing", pairingSchema);
