const mongoose = require("mongoose");

const userPreferenceSchema = new mongoose.Schema({
  visitorId: { type: String, trim: true, maxlength: 64, default: "" },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  interests: [{ type: String, enum: ["careers", "properties", "buildhub", "shopping", "services", "business", "entertainment", "learning"] }],
  personalizationConsent: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

userPreferenceSchema.index({ userId: 1 }, { unique: true, partialFilterExpression: { userId: { $type: "objectId" } } });
userPreferenceSchema.index({ visitorId: 1 }, { unique: true, partialFilterExpression: { visitorId: { $type: "string", $gt: "" } } });
module.exports = mongoose.model("UserPreference", userPreferenceSchema);
