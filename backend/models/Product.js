const mongoose = require("mongoose");

const statsSchema = new mongoose.Schema({ views: { type: Number, default: 0 }, whatsappClicks: { type: Number, default: 0 } }, { _id: false });

const productSchema = new mongoose.Schema({
  name:             { type: String, required: true, trim: true },
  title:            { type: String, trim: true },
  slug:             { type: String, trim: true, index: true },
  listingType:      { type: String, enum: ["shop_product", "official_product", "thikana_resale"], default: "official_product", index: true },
  shopId:           { type: mongoose.Schema.Types.ObjectId, ref: "Shop", default: null, index: true },
  tenantId:         { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", default: null, index: true },
  description:      { type: String },
  originalPrice:    { type: Number, min: 0 },
  condition:        { type: String, enum: ["new", "like_new", "used"], default: "new" },
  sellerName:       { type: String, trim: true, maxlength: 100 },
  sellerPhone:      { type: String, trim: true, maxlength: 40, select: false },
  area:             { type: String, trim: true, default: "New Town" },
  inStock:          { type: Boolean, default: true },
  approvalStatus:   { type: String, enum: ["approved", "pending", "rejected"], default: "approved", index: true },
  stats:            { type: statsSchema, default: () => ({}) },
  category:         { type: String, required: true, trim: true },
  subCategory:      { type: String },
  tags:             [{ type: String }],
  images:           [{ type: String }],  // Cloudinary URLs
  price:            { type: Number, required: true, min: 0 },
  comparePrice:     { type: Number },    // strikethrough price
  stock:            { type: Number, default: 0 },
  variants:         [{ name: String, value: String, sku: String, stock: { type: Number, default: 0 }, priceAdjustment: { type: Number, default: 0 } }],
  sku:              { type: String },
  availableCities:  [{ type: String }], // retained for older records; Savitri Livings ships Pan-India
  kolkataVisible:   { type: Boolean, default: true, index: true },
  vendorId:         { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  isFeatured:       { type: Boolean, default: false },
  isSeasonal:       { type: Boolean, default: false },
  isActive:         { type: Boolean, default: true },
  purchaseMode:     { type: String, enum: ["direct","meesho","both"], default: "direct" },
  meeshoEnabled:    { type: Boolean, default: false },
  meeshoUrl:        { type: String, default: "" },
  meeshoButtonText: { type: String, default: "Buy on Meesho" },
  meeshoImageUrl:   { type: String, default: "" },
  meeshoDescription:{ type: String, default: "" },
  shareEnabled:     { type: Boolean, default: true },
  referralEnabled:  { type: Boolean, default: false },
  referralUrl:      { type: String, default: "" },
  weight:           { type: Number },   // grams
  dimensions:       { type: String },   // e.g. "20x15x5 cm"
  material:         { type: String },   // e.g. "22K gold-plated brass"
  careInstructions: { type: String },
  instagramPostUrl: { type: String },
  whatsappOrderMsg: { type: String },   // pre-filled WA message template
  soldCount:        { type: Number, default: 0 },
}, { timestamps: true });

productSchema.index({ name: "text", description: "text", tags: "text" });
productSchema.index({ tenantId: 1, isActive: 1, createdAt: -1 });
productSchema.index({ listingType: 1, approvalStatus: 1, isActive: 1, createdAt: -1 });
productSchema.index({ shopId: 1, approvalStatus: 1, isActive: 1 });

module.exports = mongoose.model("Product", productSchema);
