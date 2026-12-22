const mongoose = require("mongoose");

/**
 * One model handles both:
 *   type: "sellable"  — student projects sold via /students with pricing tiers
 *   type: "portfolio" — work shown on /services to attract business clients
 *
 * This keeps things DRY — same admin UI, same image upload, same SEO.
 */
const projectSchema = new mongoose.Schema({
  type:        { type: String, enum: ["sellable","portfolio"], required: true, default: "sellable" },
  title:       { type: String, required: true, trim: true },
  slug:        { type: String, required: true, unique: true, lowercase: true },
  shortDesc:   { type: String, required: true },
  longDesc:    { type: String, default: "" },

  // Visual
  thumbnail:   { type: String, required: true },          // Cloudinary URL — main card image
  images:      [{ type: String }],                          // Gallery
  demoVideoUrl:{ type: String },                            // YouTube/Loom embed URL

  // Tech
  category:    { type: String, enum: ["mern","design","fullstack","mobile","ai","other"], default: "mern" },
  techStack:   [{ type: String }],                          // ["React","Node","MongoDB","Tailwind"]
  features:    [{ type: String }],                          // Bullet list — what's included

  // Live demo & links
  liveDemoUrl: { type: String },                            // production URL of the deployed project
  githubUrl:   { type: String },                            // public preview repo (private repo shared after purchase)

  // Sellable-only fields
  pricing: {
    codeOnly:    { type: Number, default: 499  },           // Tier 1 price
    codeAndCall: { type: Number, default: 999  },           // Tier 2 price
    mentorship:  { type: Number, default: 1999 },           // Tier 3 price
    customBuild: { type: Number, default: 4999 },           // Tier 4 price
  },
  privateGithubUrl: { type: String, default: "" },           // private repo to invite buyers to
  docsPdfUrl:       { type: String, default: "" },           // PDF link given on delivery

  // Portfolio-only fields (for /services display)
  clientName:  { type: String },                            // "Savitri Livings", "IntegroHub Pvt Ltd"
  industry:    { type: String },                            // "E-commerce", "SaaS"
  testimonial: { type: String },                            // Quote from client
  builtIn:     { type: String },                            // "2 weeks", "1 month"

  // Display
  isFeatured:  { type: Boolean, default: false },
  isActive:    { type: Boolean, default: true },
  order:       { type: Number,  default: 0 },                // sort order — lower first

  // Stats
  views:       { type: Number, default: 0 },
  purchases:   { type: Number, default: 0 },
}, { timestamps: true });

projectSchema.index({ type: 1, isActive: 1, order: 1 });
projectSchema.index({ slug: 1 });

module.exports = mongoose.model("Project", projectSchema);
