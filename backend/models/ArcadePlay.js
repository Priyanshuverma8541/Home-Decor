const mongoose = require("mongoose");

const arcadePlaySchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  participantId: { type: String, required: true, index: true },
  score: { type: Number, default: 0, min: 0, max: 100000 },
  outcome: { type: String, enum: ["active", "bite", "quit"], default: "active" },
}, { timestamps: true });

module.exports = mongoose.model("ArcadePlay", arcadePlaySchema);
