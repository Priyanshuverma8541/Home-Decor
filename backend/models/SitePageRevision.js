const mongoose = require("mongoose");
const sitePageRevisionSchema = new mongoose.Schema({
  routeKey: { type: String, required: true, index: true },
  revision: { type: Number, required: true },
  snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });
sitePageRevisionSchema.index({ routeKey: 1, revision: -1 }, { unique: true });
module.exports = mongoose.model("SitePageRevision", sitePageRevisionSchema);
