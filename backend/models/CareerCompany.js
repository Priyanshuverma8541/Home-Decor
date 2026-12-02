const mongoose = require("mongoose");

const careerCompanySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true, maxlength: 180 },
  sector: { type: String, enum: ["real_estate", "civil_epc", "consulting", "technology", "financial_services", "healthcare", "education", "consumer", "industrial", "materials", "utilities", "services", "other"], default: "other", index: true },
  industryLabel: { type: String, trim: true, maxlength: 120 },
  sectorLabel: { type: String, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000 },
  officialWebsite: { type: String, trim: true, maxlength: 500 },
  careersUrl: { type: String, trim: true, maxlength: 500 },
  linkedinCompanyUrl: { type: String, trim: true, maxlength: 500 },
  officialContactUrl: { type: String, trim: true, maxlength: 500 },
  officeLocations: [{ type: String, trim: true, maxlength: 120 }],
  locations: [{ type: String, trim: true, maxlength: 120 }],
  techStacks: [{ type: String, trim: true, maxlength: 80 }],
  engagementTypes: [{ type: String, trim: true, maxlength: 80 }],
  roleTypes: [{ type: String, trim: true, maxlength: 120 }],
  sourceName: { type: String, trim: true, maxlength: 120 },
  sourceUrl: { type: String, trim: true, maxlength: 500 },
  additionalSourceUrls: [{ type: String, trim: true, maxlength: 500 }],
  sourceCheckedAt: { type: Date },
  sourceNotes: { type: String, trim: true, maxlength: 1000 },
  active: { type: Boolean, default: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

careerCompanySchema.index({ name: "text", description: "text", roleTypes: "text", industryLabel: "text", sectorLabel: "text" });
module.exports = mongoose.model("CareerCompany", careerCompanySchema);
