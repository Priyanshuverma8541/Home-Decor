const mongoose = require("mongoose");

const audioSchema = new mongoose.Schema({
  bgm: { type: String, default: "/games/modi-dash/sounds/1.mp3" },
  laneSwitch: { type: String, default: "/games/modi-dash/sounds/2.mp3" },
  jump: { type: String, default: "/games/modi-dash/sounds/3.mp3" },
  fastFall: { type: String, default: "/games/modi-dash/sounds/4.mp3" },
  coin: { type: String, default: "/games/modi-dash/sounds/5.mp3" },
  damage: { type: String, default: "/games/modi-dash/sounds/6.mp3" },
  pursuer: { type: String, default: "/games/modi-dash/sounds/6.mp3" },
  caught: { type: String, default: "/games/modi-dash/sounds/7.mp3" },
  uiClick: { type: String, default: "/games/modi-dash/sounds/2.mp3" },
}, { _id: false });

const schema = new mongoose.Schema({
  key: { type: String, default: "modi-dash", unique: true },
  title: { type: String, default: "Modi Dash" },
  tagline: { type: String, default: "Dodge, dash and collect the Savitri treasure." },
  visual: {
    grass: { type: String, default: "#35ed4c" },
    road: { type: String, default: "#f8fbfb" },
    sky: { type: String, default: "#7bc7e7" },
    runner: { type: String, default: "#d5b99b" },
    pursuer: { type: String, default: "#263248" },
  },
  movement: {
    baseSpeed: { type: Number, default: 15, min: 8, max: 26 },
    speedGrowth: { type: Number, default: 0.12, min: 0.01, max: 0.4 },
    obstacleRate: { type: Number, default: 1, min: 0.6, max: 2 },
    invincibilitySeconds: { type: Number, default: 2, min: 1, max: 5 },
  },
  audio: { type: audioSchema, default: () => ({}) },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

module.exports = mongoose.models.ModiDashConfig || mongoose.model("ModiDashConfig", schema);
