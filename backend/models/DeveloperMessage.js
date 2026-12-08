const mongoose = require("mongoose");

const developerMessageSchema = new mongoose.Schema({
  room: { type: String, required: true, index: true, maxlength: 100 },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  senderName: { type: String, required: true, maxlength: 100 },
  senderHeadline: { type: String, maxlength: 140, default: "Developer" },
  body: { type: String, required: true, trim: true, maxlength: 1200 },
}, { timestamps: true });

developerMessageSchema.index({ room: 1, createdAt: -1 });
module.exports = mongoose.models.DeveloperMessage || mongoose.model("DeveloperMessage", developerMessageSchema);
