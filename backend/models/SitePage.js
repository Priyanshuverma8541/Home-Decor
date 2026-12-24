const mongoose = require("mongoose");
const sectionSchema = new mongoose.Schema({
  id: { type: String, required: true, maxlength: 80 },
  type: { type: String, enum: ["hero", "imageNavStrip", "quickLaunchGrid", "productRail", "productGrid", "splitCards", "promoBanner", "imageBanner", "richText", "featureGrid", "faq"], required: true },
  visible: { type: Boolean, default: true }, order: { type: Number, default: 0 },
  layoutVariant: { type: String, default: "default", maxlength: 40 },
  content: { type: mongoose.Schema.Types.Mixed, default: {} },
  style: { type: mongoose.Schema.Types.Mixed, default: {} },
  schedule: { startAt: { type: Date, default: null }, endAt: { type: Date, default: null } },
  dataSource: { type: mongoose.Schema.Types.Mixed, default: null },
}, { _id: false });
const sitePageSchema = new mongoose.Schema({
  routeKey: { type: String, unique: true, required: true, index: true },
  title: { type: String, required: true, maxlength: 120 },
  status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
  revision: { type: Number, default: 1 },
  mode: { type: String, enum: ["append", "prepend", "replace"], default: "append" },
  showShell: { type: Boolean, default: true },
  theme: { preset: { type: String, enum: ["classic", "skeuomorphic", "neumorphic", "bento", "glassmorphism"], default: "classic" }, primary: String, accent: String, background: String, surface: String, text: String, font: String, radius: Number },
  seo: { title: { type: String, maxlength: 70, default: "" }, description: { type: String, maxlength: 180, default: "" }, image: { type: String, maxlength: 1000, default: "" } },
  sections: { type: [sectionSchema], default: [] },
  publishedSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, minimize: false });
module.exports = mongoose.model("SitePage", sitePageSchema);
