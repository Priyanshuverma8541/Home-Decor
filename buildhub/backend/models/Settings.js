const mongoose = require("mongoose");

/**
 * Singleton — one document only. All edits via admin Settings page.
 * Same pattern as Savitri Livings / IntegroHub.
 */
const settingsSchema = new mongoose.Schema({
  // Brand
  brandName:        { type: String, default: "BuildHub" },
  tagline:          { type: String, default: "Production-grade projects + websites built by a working developer" },
  heroHeadline:     { type: String, default: "Real projects. Real code. Real mentorship." },
  heroSubtext:      { type: String, default: "Final-year MERN projects with live deployments, full source code, and 1-on-1 guidance — plus custom websites for businesses ready to grow." },

  // Contact
  whatsappNumber:   { type: String, default: "6207855397" },
  instagramHandle:  { type: String, default: "buildhub.in" },
  supportEmail:     { type: String, default: "priyanshuverma8541@gmail.com" },
  supportPhone:     { type: String, default: "6207855397" },
  city:             { type: String, default: "Buxar, Bihar" },

  // Payment
  upiId:            { type: String, default: "6207855397@ybl" },
  upiName:          { type: String, default: "Priyanshu Verma" },
  qrImageUrl:       { type: String, default: "" },              // optional uploaded QR

  // Founder
  founderName:      { type: String, default: "Priyanshu Verma" },
  founderRole:      { type: String, default: "Full-stack developer" },
  founderBio:       { type: String, default: "I build production websites for real businesses (Savitri Livings, Savitri Jewellers, IntegroHub) and teach students to do the same. Every project on BuildHub comes from real work I've shipped — not toy code." },
  founderPhotoUrl:  { type: String, default: "" },

  // Business services pricing hint (shown on /services)
  serviceTiers: [{
    name:        String,                                          // "Starter", "Pro", "Custom"
    priceFrom:   Number,                                          // 8000
    priceTo:     Number,                                          // 15000
    description: String,
    features:    [String],
  }],

  // Coupons
  activeCoupons: [{
    code:         String,
    discountPct:  Number,                                         // 10 = 10% off
    discountFlat: Number,                                         // ₹500 off
    validUntil:   Date,
    usageLimit:   Number,
    usedCount:    { type: Number, default: 0 },
    isActive:     { type: Boolean, default: true },
  }],

  // Stats (admin display only)
  totalSales:       { type: Number, default: 0 },
  totalRevenue:     { type: Number, default: 0 },

  // Feature flags
  showAnnouncement: { type: Boolean, default: false },
  announcementText: { type: String, default: "" },
  maintenanceMode:  { type: Boolean, default: false },

  // SEO
  seoTitle:         { type: String, default: "BuildHub — Real MERN projects + custom business websites" },
  seoDescription:   { type: String, default: "Buy production-ready final-year MERN projects with full source code and mentorship, or hire BuildHub to build a custom website for your business." },
  ogImageUrl:       { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("Settings", settingsSchema);
