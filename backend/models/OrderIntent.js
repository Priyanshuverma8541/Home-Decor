const mongoose = require("mongoose");

const orderIntentSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Shop", default: null, index: true },
  listingType: { type: String, enum: ["shop_product", "official_product", "thikana_resale"], required: true },
  quantity: { type: Number, min: 1, default: 1 },
  customerNote: { type: String, trim: true, maxlength: 500, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("OrderIntent", orderIntentSchema);
