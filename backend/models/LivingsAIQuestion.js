const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  visitorId: { type: String, trim: true, maxlength: 64, index: true, default: "" },
  question: { type: String, required: true, trim: true, maxlength: 1800 },
  answer: { type: String, required: true, trim: true, maxlength: 12000 },
  pagePath: { type: String, trim: true, maxlength: 180, default: "/" },
  provider: { type: String, trim: true, maxlength: 40, default: "" },
  model: { type: String, trim: true, maxlength: 120, default: "" },
  category: { type: String, trim: true, maxlength: 60, default: "general", index: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 90, index: true },
}, { versionKey: false });

schema.index({ createdAt: -1 });
module.exports = mongoose.models.LivingsAIQuestion || mongoose.model("LivingsAIQuestion", schema);
