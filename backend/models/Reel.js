const mongoose = require("mongoose");

const reelSchema = new mongoose.Schema({
  url: { type: String, required: true, unique: true, trim: true },
  platform: { type: String, enum: ["instagram", "youtube", "tiktok", "facebook"], required: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "approved" },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

module.exports = mongoose.model("Reel", reelSchema);
