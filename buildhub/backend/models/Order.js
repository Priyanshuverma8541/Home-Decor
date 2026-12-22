const mongoose = require("mongoose");

const TIERS = ["codeOnly","codeAndCall","mentorship","customBuild"];
const TIER_LABELS = {
  codeOnly:    "Code Only",
  codeAndCall: "Code + 1hr Call",
  mentorship:  "Full Mentorship",
  customBuild: "Custom Build",
};

const orderSchema = new mongoose.Schema({
  orderNumber:   { type: String, unique: true },              // BH-00001 auto

  // Buyer (guest checkout — no User required)
  customerId:    { type: mongoose.Schema.Types.ObjectId, ref: "User" },  // optional
  fullName:      { type: String, required: true },
  email:         { type: String, required: true, lowercase: true },
  phone:         { type: String, required: true },
  college:       { type: String },                              // optional context
  notes:         { type: String },                              // student's specific requirements

  // What they bought
  projectId:     { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  projectName:   { type: String, required: true },              // snapshot at purchase time
  tier:          { type: String, enum: TIERS, required: true },
  tierLabel:     { type: String },                              // human-readable
  amount:        { type: Number, required: true },              // ₹ paid

  // Payment
  paymentMethod: { type: String, enum: ["upi","manual"], default: "upi" },
  paymentStatus: { type: String, enum: ["pending","paid","refunded","cancelled"], default: "pending" },
  paidAt:        { type: Date },
  paymentNotes:  { type: String },                              // UPI ref, screenshot link, etc.

  // Delivery
  deliveryStatus:{ type: String, enum: ["pending","delivered","needs_action"], default: "pending" },
  deliveredAt:   { type: Date },
  githubInviteSent:  { type: Boolean, default: false },
  zoomBookingLink:   { type: String, default: "" },             // calendly/zoom link given on delivery
  customDocsLink:    { type: String, default: "" },             // override default project docs PDF

  // Coupon
  couponCode:    { type: String },
  discountAmount:{ type: Number, default: 0 },

  adminNotes:    { type: String },
}, { timestamps: true });

// Auto-generate order number
orderSchema.pre("save", async function (next) {
  if (this.orderNumber) return next();
  const count = await mongoose.model("Order").countDocuments();
  this.orderNumber = `BH-${String(count + 1).padStart(5, "0")}`;
  if (this.tier && !this.tierLabel) this.tierLabel = TIER_LABELS[this.tier] || this.tier;
  next();
});

orderSchema.index({ email: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, deliveryStatus: 1 });

module.exports = mongoose.model("Order", orderSchema);
module.exports.TIERS = TIERS;
module.exports.TIER_LABELS = TIER_LABELS;
