const mongoose = require("mongoose");

const audienceSessionSchema = new mongoose.Schema({
  visitorId: { type: String, required: true, trim: true, maxlength: 64 },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  page: { type: String, default: "/", maxlength: 180 },
  activity: { type: String, default: "Browsing", maxlength: 60 },
  city: { type: String, default: "", maxlength: 80 },
  startedAt: { type: Date, default: Date.now },
  lastSeen: { type: Date, default: Date.now, index: true },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });

audienceSessionSchema.index({ visitorId: 1 }, { unique: true });
audienceSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
module.exports = mongoose.model("AudienceSession", audienceSessionSchema);
