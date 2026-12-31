const router = require("express").Router();
const ctrl   = require("../controllers/orderController");
const { protect, optionalProtect, adminOnly, deliveryOrAdmin } = require("../middleware/auth");
const Product = require("../models/Product");
const Shop = require("../models/Shop");
const OrderIntent = require("../models/OrderIntent");
const Settings = require("../models/Settings");
const { ensureOfficialShop } = require("./shops");

router.post("/whatsapp-intent", async (req, res, next) => {
  try {
    await ensureOfficialShop();
    const { productId, quantity = 1, customerNote = "" } = req.body || {};
    if (!productId || !/^[a-f\d]{24}$/i.test(String(productId))) return res.status(400).json({ success: false, message: "A valid product is required" });
    const count = Math.min(Math.max(Number(quantity) || 1, 1), 99);
    const product = await Product.findOne({ _id: productId, tenantId: null, isActive: true, approvalStatus: "approved" }).populate("shopId", "name slug area type");
    if (!product) return res.status(404).json({ success: false, message: "This item is not available" });
    const [settings, intent] = await Promise.all([
      Settings.findOne().select("whatsappNumber"),
      OrderIntent.create({ productId: product._id, shopId: product.shopId?._id || null, listingType: product.listingType || "official_product", quantity: count, customerNote: String(customerNote).slice(0, 500) }),
    ]);
    let number = String(settings?.whatsappNumber || process.env.SAVITRI_WHATSAPP || "6207855397").replace(/\D/g, "");
    if (number.length === 10) number = `91${number}`;
    else if (number.length === 11 && number.startsWith("0")) number = `91${number.slice(1)}`;
    if (!number) return res.status(503).json({ success: false, message: "Savitri Livings WhatsApp ordering is not configured" });
    const shop = product.shopId;
    const area = product.area || shop?.area || "New Town";
    const seller = product.listingType === "thikana_resale" ? product.sellerName : shop?.name || "Savitri Livings Official";
    const publicOrigin = String(process.env.PUBLIC_SITE_URL || process.env.CLIENT_URL || "https://savitrilivings.vercel.app").replace(/\/+$/, "");
    const url = `${publicOrigin}/product/${product._id}`;
    const message = [`Hello Savitri Livings, I’m interested in: ${product.title || product.name}`, `Price: ₹${product.price}`, `Quantity: ${count}`, `Listing: ${product.listingType}`, `Seller: ${seller}`, `Area: ${area}`, `Link: ${url}`, customerNote ? `Note: ${String(customerNote).slice(0, 500)}` : ""].filter(Boolean).join("\n");
    await Promise.all([
      Product.updateOne({ _id: product._id }, { $inc: { "stats.whatsappClicks": 1 } }),
      shop?._id ? Shop.updateOne({ _id: shop._id }, { $inc: { "stats.whatsappClicks": 1 } }) : Promise.resolve(),
    ]);
    res.status(201).json({ success: true, intentId: intent._id, url: `https://wa.me/${number}?text=${encodeURIComponent(message)}` });
  } catch (error) { next(error); }
});
router.post("/",                     optionalProtect, ctrl.create);
router.get("/",                      protect, adminOnly, ctrl.getAll);
router.get("/analytics",             protect, adminOnly, ctrl.getAnalytics);
router.get("/mine",                  protect, ctrl.getMine);
router.get("/delivery",              protect, deliveryOrAdmin, ctrl.getDeliveryOrders);
router.patch("/:id/status",          protect, adminOnly, ctrl.updateStatus);
router.patch("/:id/delivery-update", protect, deliveryOrAdmin, ctrl.deliveryUpdate);
module.exports = router;
