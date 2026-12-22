const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema({
  // Type — students who inquire vs businesses who inquire
  audience:   { type: String, enum: ["student","business"], default: "business" },

  // Contact
  fullName:   { type: String, required: true },
  email:      { type: String, required: true, lowercase: true },
  phone:      { type: String },
  company:    { type: String },                                 // for business
  college:    { type: String },                                 // for students
  city:       { type: String },

  // Project ask
  projectType:{ type: String },     // "E-commerce", "Booking system", "Portfolio site"
  budget:     { type: String },     // "<10k", "10-25k", "25-50k", "50k+"
  timeline:   { type: String },     // "ASAP", "1 month", "Flexible"
  message:    { type: String },

  // CRM fields
  source:     { type: String, enum: ["website","whatsapp","instagram","referral","other"], default: "website" },
  status:     { type: String, enum: ["new","contacted","qualified","won","lost"], default: "new" },

  notes:      [{ text: String, addedAt: { type: Date, default: Date.now } }],
  nextFollowUpAt: { type: Date },
  convertedAmount:{ type: Number, default: 0 },                 // ₹ won if status = won
}, { timestamps: true });

leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ audience: 1 });

module.exports = mongoose.model("Lead", leadSchema);
