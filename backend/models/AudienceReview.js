const mongoose = require("mongoose");

const audienceReviewSchema = new mongoose.Schema({
  targetType: { type: String, enum: ["product", "service"], required: true, index: true },
  targetId: { type: String, required: true, trim: true, maxlength: 120, index: true },
  targetName: { type: String, trim: true, maxlength: 160, default: "" },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  text: { type: String, trim: true, maxlength: 2000, default: "" },
  status: { type: String, enum: ["pending", "approved", "rejected", "reported"], default: "pending", index: true },
  reportCount: { type: Number, default: 0, min: 0 },
  verifiedCustomer: { type: Boolean, default: false },
  moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  moderatedAt: { type: Date, default: null },
}, { timestamps: true });

audienceReviewSchema.index({ targetType: 1, targetId: 1, userId: 1 }, { unique: true });
audienceReviewSchema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.model("AudienceReview", audienceReviewSchema);
