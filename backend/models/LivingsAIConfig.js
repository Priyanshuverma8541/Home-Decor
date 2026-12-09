const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  key: { type: String, unique: true, default: "global" },
  provider: { type: String, enum: ["gemini", "openai", "anthropic", "nvidia", "cloudflare"], default: "gemini" },
  model: { type: String, trim: true, maxlength: 120, default: "" },
  temperature: { type: Number, min: 0, max: 1, default: 0.3 },
  maxOutputTokens: { type: Number, min: 100, max: 4000, default: 1000 },
  ragEnabled: { type: Boolean, default: true },
  enabled: { type: Boolean, default: true },
  homepageEnabled: { type: Boolean, default: true },
  displayName: { type: String, trim: true, maxlength: 60, default: "ALIA" },
  welcomeMessage: { type: String, trim: true, maxlength: 500, default: "Hi, I’m ALIA. What would you like to explore today?" },
  avatarProfile: { type: mongoose.Schema.Types.Mixed, default: () => ({
    skinColor: "#d7a982", eyeColor: "#725039", hairColor: "#8c412a",
    hoodieColor: "#31383b", headphoneColor: "#34383c", motionIntensity: 0.55,
    faceWidth: 1, jawWidth: 0.96, chinLength: 1, eyeScale: 1, eyeSpacing: 1,
    noseWidth: 1, noseLength: 1, lipWidth: 1, lipFullness: 0.9, cheekFullness: 0.35, hairVolume: 1,
  }) },
  avatarRevisions: { type: [mongoose.Schema.Types.Mixed], default: () => [] },
  persona: { type: String, trim: true, maxlength: 1200, default: "Be warm, attentive, natural, respectful, and concise. Use English, Hindi, or Hinglish in response to the visitor’s language. Be transparent that you are an AI assistant." },
  voiceEnabled: { type: Boolean, default: true },
  voiceLanguage: { type: String, enum: ["en-IN", "hi-IN", "en-US"], default: "en-IN" },
  voiceRate: { type: Number, min: 0.75, max: 1.25, default: 0.96 },
  voicePitch: { type: Number, min: 0.75, max: 1.25, default: 1.04 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

module.exports = mongoose.models.LivingsAIConfig || mongoose.model("LivingsAIConfig", schema);
