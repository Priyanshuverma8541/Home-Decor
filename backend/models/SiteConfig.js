const mongoose = require("mongoose");

const linkSchema = new mongoose.Schema({
  label: { type: String, trim: true, maxlength: 40 },
  description: { type: String, trim: true, maxlength: 80, default: "" },
  to: { type: String, trim: true, maxlength: 180 },
  enabled: { type: Boolean, default: true },
  icon: { type: String, trim: true, maxlength: 32, default: "sparkles" },
  image: { type: String, trim: true, maxlength: 1000, default: "" },
}, { _id: false });

const siteConfigSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: "primary" },
  theme: {
    preset: { type: String, enum: ["classic", "skeuomorphic", "neumorphic", "bento", "glassmorphism"], default: "classic" },
    primary: { type: String, default: "#5b3c1d", match: /^#[0-9a-fA-F]{6}$/ },
    accent: { type: String, default: "#c96030", match: /^#[0-9a-fA-F]{6}$/ },
    background: { type: String, default: "#fffaf3", match: /^#[0-9a-fA-F]{6}$/ },
    surface: { type: String, default: "#ffffff", match: /^#[0-9a-fA-F]{6}$/ },
    text: { type: String, default: "#2c1f14", match: /^#[0-9a-fA-F]{6}$/ },
    font: { type: String, default: "DM Sans", maxlength: 60 },
    radius: { type: Number, default: 18, min: 0, max: 40 },
  },
  interactions: {
    motion: { type: String, enum: ["subtle", "smooth", "playful", "reduced"], default: "smooth" },
    shadow: { type: String, enum: ["soft", "medium", "bold", "none"], default: "soft" },
    cursor: { type: String, enum: ["default", "warm", "mint"], default: "default" },
    hideTemplateElements: { type: [String], default: [] },
  },
  primaryNav: { type: [linkSchema], default: [
    { label: "Home", to: "/", icon: "home" }, { label: "Shop", to: "/shop", icon: "store" }, { label: "Living", to: "/living", icon: "house" }, { label: "Games", to: "/games", icon: "gamepad" },
  ] },
  secondaryNav: { type: [linkSchema], default: [
    { label: "Shop", description: "Discover products", to: "/shop", icon: "gem" }, { label: "SL Explorer", description: "Explore your city", to: "/explorer", icon: "compass" }, { label: "Career Growth", description: "Talent & employers", to: "/career-growth", icon: "briefcase" }, { label: "Games", description: "Play & unwind", to: "/games", icon: "gamepad" },
  ] },
  homepage: {
    eyebrow: { type: String, default: "SAVITRI LIVINGS · LIFESTYLE · LIVING · MORE", maxlength: 100 },
    title: { type: String, default: "Everyday living,\nthoughtfully brought together.", maxlength: 180 },
    description: { type: String, default: "Discover the things you love, find your next home in Kolkata and explore new opportunities.", maxlength: 400 },
    heroImage: { type: String, default: "", maxlength: 1000 },
    primaryLabel: { type: String, default: "Explore Savitri Livings", maxlength: 60 },
    primaryUrl: { type: String, default: "/mall", maxlength: 180 },
    secondaryLabel: { type: String, default: "Find a home", maxlength: 60 },
    secondaryUrl: { type: String, default: "/living", maxlength: 180 },
    sections: { type: [{ key: String, title: String, description: String, enabled: { type: Boolean, default: true }, order: { type: Number, default: 0 } }], default: [
      { key: "arcade", title: "Hit Machar!", description: "100 hits earn 1 SL Point.", enabled: true, order: 1 },
      { key: "categories", title: "Explore our services", description: "Browse collections, homes and opportunities in one place.", enabled: true, order: 2 },
      { key: "popular", title: "A few good places to start", description: "Popular right now", enabled: true, order: 3 },
      { key: "personal", title: "What would make life easier?", description: "Your Savitri Livings experience", enabled: true, order: 4 },
    ] },
  },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true, minimize: false });

module.exports = mongoose.model("SiteConfig", siteConfigSchema);
