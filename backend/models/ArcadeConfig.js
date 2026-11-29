const mongoose = require("mongoose");

const audioSchema = new mongoose.Schema({
  punch: { type: String, default: "" },
  impact: { type: String, default: "" },
  knockout: { type: String, default: "" },
  roundStart: { type: String, default: "" },
  voice: { type: String, default: "" },
}, { _id: false });

const arcadeConfigSchema = new mongoose.Schema({
  key: { type: String, default: "sl-knockout", unique: true },
  title: { type: String, default: "SL Knockout" },
  tagline: { type: String, default: "Step into the Savitri Arcade ring." },
  status: { type: String, enum: ["upcoming", "preview"], default: "upcoming" },
  visual: {
    primary: { type: String, default: "#36234b" },
    accent: { type: String, default: "#f1844d" },
    background: { type: String, default: "#20162d" },
  },
  movement: {
    playerSpeed: { type: Number, default: 1, min: 0.5, max: 2.5 },
    opponentSpeed: { type: Number, default: 1, min: 0.5, max: 2.5 },
    punchCooldown: { type: Number, default: 650, min: 200, max: 2000 },
    roundSeconds: { type: Number, default: 60, min: 20, max: 180 },
  },
  audio: { type: audioSchema, default: () => ({}) },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

module.exports = mongoose.model("ArcadeConfig", arcadeConfigSchema);
