const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  key: { type: String, unique: true, default: "global" },
  provider: { type: String, enum: ["gemini", "openai", "anthropic"], default: "gemini" },
  model: { type: String, trim: true, maxlength: 120, default: "" },
  temperature: { type: Number, min: 0, max: 1, default: 0.3 },
  maxOutputTokens: { type: Number, min: 100, max: 4000, default: 1000 },
  ragEnabled: { type: Boolean, default: true },
  enabled: { type: Boolean, default: true },
  homepageEnabled: { type: Boolean, default: true },
  displayName: { type: String, trim: true, maxlength: 60, default: "ALIA" },
  welcomeMessage: { type: String, trim: true, maxlength: 500, default: "Hi, I’m ALIA. What would you like to explore today?" },
  avatarUrl: { type: String, trim: true, maxlength: 500, default: "/brand/alia/neutral.webp" },
  expressionAssets: { type: mongoose.Schema.Types.Mixed, default: () => ({
    neutral: "/brand/alia/neutral.webp", listening: "/brand/alia/listening.webp", thinking: "/brand/alia/thinking.webp",
    smile: "/brand/alia/smile.webp", excited: "/brand/alia/excited.webp", concerned: "/brand/alia/concerned.webp",
  }) },
  persona: { type: String, trim: true, maxlength: 1200, default: "Be warm, attentive, natural, respectful, and concise. Use English, Hindi, or Hinglish in response to the visitor’s language. Be transparent that you are an AI assistant." },
  voiceEnabled: { type: Boolean, default: true },
  voiceLanguage: { type: String, enum: ["en-IN", "hi-IN", "en-US"], default: "en-IN" },
  voiceRate: { type: Number, min: 0.75, max: 1.25, default: 0.96 },
  voicePitch: { type: Number, min: 0.75, max: 1.25, default: 1.04 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

module.exports = mongoose.models.LivingsAIConfig || mongoose.model("LivingsAIConfig", schema);
