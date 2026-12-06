const mongoose = require("mongoose");

const audienceEventSchema = new mongoose.Schema({
  visitorId: { type: String, required: true, trim: true, maxlength: 64, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  type: { type: String, enum: ["page_view", "heartbeat", "engagement"], required: true },
  page: { type: String, default: "/", maxlength: 180 },
  activity: { type: String, default: "Browsing", maxlength: 60 },
  campaign: { type: String, default: "", maxlength: 120 },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 45 },
}, { versionKey: false });

audienceEventSchema.index({ createdAt: -1 });
module.exports = mongoose.model("AudienceEvent", audienceEventSchema);
