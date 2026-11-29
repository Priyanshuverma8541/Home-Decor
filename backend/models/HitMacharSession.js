const mongoose = require("mongoose");

const hitMacharSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  rewardedKills: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ["active", "completed", "expired", "abandoned"], default: "active", index: true },
  expiresAt: { type: Date, required: true, index: true },
}, { timestamps: true });

hitMacharSessionSchema.index({ userId: 1, status: 1 }, { unique: true, partialFilterExpression: { status: "active" } });

module.exports = mongoose.model("HitMacharSession", hitMacharSessionSchema);
