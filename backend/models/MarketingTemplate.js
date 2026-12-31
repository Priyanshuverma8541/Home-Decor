const mongoose = require("mongoose");

const marketingTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  audienceType: { type: String, enum: ["shop_owner", "customer"], required: true, index: true },
  channel: { type: String, enum: ["whatsapp", "email", "instagram_dm", "instagram_reel"], required: true },
  subject: { type: String, trim: true, maxlength: 180, default: "" },
  body: { type: String, required: true, maxlength: 10000 },
  usageCount: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model("MarketingTemplate", marketingTemplateSchema);
