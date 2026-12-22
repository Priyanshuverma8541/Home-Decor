const mongoose = require("mongoose");

const portfolioSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  draft: { type: mongoose.Schema.Types.Mixed, required: true },
  published: { type: mongoose.Schema.Types.Mixed, default: null },
  publishedAt: { type: Date, default: null },
}, { timestamps: true, minimize: false });

const enquirySchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, maxlength: 120 },
  message: { type: String, required: true, maxlength: 2000 },
  status: { type: String, enum: ["new", "read", "closed"], default: "new", index: true },
}, { timestamps: true });
enquirySchema.index({ createdAt: -1 });

module.exports = {
  Portfolio: mongoose.models.ArchanaPortfolio || mongoose.model("ArchanaPortfolio", portfolioSchema),
  Enquiry: mongoose.models.ArchanaPortfolioEnquiry || mongoose.model("ArchanaPortfolioEnquiry", enquirySchema),
};
