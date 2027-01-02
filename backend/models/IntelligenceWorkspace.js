const mongoose = require("mongoose");

const markerSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 160, required: true },
  note: { type: String, trim: true, maxlength: 4000, default: "" },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  evidenceType: { type: String, enum: ["public", "user-supplied", "inferred"], default: "public" },
  source: { type: String, trim: true, maxlength: 500, default: "" },
  color: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: "#c77b3f" },
}, { timestamps: true });

const workspaceSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, trim: true, maxlength: 120, required: true },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  markers: { type: [markerSchema], default: [] },
  layers: {
    markers: { type: Boolean, default: true },
  },
}, { timestamps: true });

workspaceSchema.index({ ownerId: 1, updatedAt: -1 });

module.exports = mongoose.models.IntelligenceWorkspace || mongoose.model("IntelligenceWorkspace", workspaceSchema);
