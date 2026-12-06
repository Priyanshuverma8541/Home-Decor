const mongoose = require("mongoose");

const audienceLikeSchema = new mongoose.Schema({
  targetType: { type: String, enum: ["product", "service"], required: true },
  targetId: { type: String, required: true, trim: true, maxlength: 120 },
  targetName: { type: String, trim: true, maxlength: 160, default: "" },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

audienceLikeSchema.index({ targetType: 1, targetId: 1, userId: 1 }, { unique: true });
audienceLikeSchema.index({ targetType: 1, targetId: 1 });
module.exports = mongoose.model("AudienceLike", audienceLikeSchema);
