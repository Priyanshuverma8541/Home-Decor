const mongoose = require("mongoose");

const marketingLeadSchema = new mongoose.Schema({
  audienceType: { type: String, enum: ["shop_owner", "customer"], required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  businessName: { type: String, trim: true, maxlength: 160, default: "" },
  category: { type: String, trim: true, maxlength: 80, default: "" },
  area: { type: String, trim: true, default: "New Town" },
  whatsapp: { type: String, trim: true, maxlength: 40, default: "" },
  email: { type: String, trim: true, lowercase: true, default: "" },
  instagramHandle: { type: String, trim: true, default: "" },
  status: { type: String, enum: ["new", "contacted", "replied", "interested", "onboarded", "inactive"], default: "new", index: true },
  notes: { type: String, trim: true, maxlength: 2000, default: "" },
  lastContactedAt: { type: Date, default: null },
}, { timestamps: true });

marketingLeadSchema.index({ audienceType: 1, status: 1, createdAt: -1 });
module.exports = mongoose.model("MarketingLead", marketingLeadSchema);
