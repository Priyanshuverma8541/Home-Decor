const mongoose = require("mongoose");
const config = new mongoose.Schema({
  key: { type: String, unique: true, default: "global" },
  disabledTools: { type: [String], default: [] },
  enabled: { type: Boolean, default: true },
}, { timestamps: true });
const run = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  tool: { type: String, required: true },
  outcome: { type: String, enum: ["completed", "failed", "confirmed"], required: true },
  durationMs: { type: Number, default: 0 },
}, { timestamps: true });
run.index({ createdAt: -1 });
const memory = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  preferences: { type: [String], default: [] },
}, { timestamps: true });
module.exports = {
  AliaToolConfig: mongoose.models.AliaToolConfig || mongoose.model("AliaToolConfig", config),
  AliaToolRun: mongoose.models.AliaToolRun || mongoose.model("AliaToolRun", run),
  AliaMemory: mongoose.models.AliaMemory || mongoose.model("AliaMemory", memory),
};
