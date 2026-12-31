const mongoose = require("mongoose");

const shopSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  type: { type: String, enum: ["official", "partner_shop"], default: "partner_shop", index: true },
  tagline: { type: String, trim: true, maxlength: 180, default: "" },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  phone: { type: String, trim: true, default: "" },
  whatsappNumber: { type: String, trim: true, default: "" },
  email: { type: String, trim: true, lowercase: true, default: "" },
  instagramHandle: { type: String, trim: true, default: "" },
  address: { type: String, trim: true, maxlength: 300, default: "" },
  area: { type: String, trim: true, default: "New Town, Kolkata" },
  timings: { type: String, trim: true, default: "" },
  logoUrl: { type: String, default: "" },
  bannerUrl: { type: String, default: "" },
  isFeatured: { type: Boolean, default: false },
  featuredUntil: { type: Date, default: null },
  isActive: { type: Boolean, default: true, index: true },
  stats: { storeViews: { type: Number, default: 0 }, productViews: { type: Number, default: 0 }, whatsappClicks: { type: Number, default: 0 } },
}, { timestamps: true });

shopSchema.index({ isActive: 1, isFeatured: -1, name: 1 });
module.exports = mongoose.model("Shop", shopSchema);
