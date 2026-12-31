const mongoose = require("mongoose");

const marketingSendSchema = new mongoose.Schema({
  leadId: { type: mongoose.Schema.Types.ObjectId, ref: "MarketingLead", required: true, index: true },
  templateId: { type: mongoose.Schema.Types.ObjectId, ref: "MarketingTemplate", default: null },
  channel: { type: String, enum: ["whatsapp", "email", "instagram_dm", "instagram_reel"], required: true },
  sentBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true });

module.exports = mongoose.model("MarketingSend", marketingSendSchema);
