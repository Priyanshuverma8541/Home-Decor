const mongoose = require("mongoose");

const shopVisitSchema = new mongoose.Schema({
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
  type: { type: String, enum: ["store", "product"], required: true, index: true },
}, { timestamps: true });

shopVisitSchema.index({ shopId: 1, type: 1, createdAt: -1 });
module.exports = mongoose.model("ShopVisit", shopVisitSchema);
