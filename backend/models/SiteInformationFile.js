const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  path: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  extension: { type: String, default: "" },
  module: { type: String, default: "" },
  category: { type: String, default: "source" },
  hash: { type: String, required: true, index: true },
  size: { type: Number, default: 0 },
  imports: [{ type: String }],
  exports: [{ type: String }],
  functions: [{ type: String }],
  components: [{ type: String }],
  apiEndpoints: [{ type: String }],
  cssClasses: [{ type: String }],
  indexedAt: { type: Date, default: Date.now },
  source: { type: String, default: "" },
}, { timestamps: true });

schema.index({ module: 1, category: 1, path: 1 });
module.exports = mongoose.models.SiteInformationFile || mongoose.model("SiteInformationFile", schema);
