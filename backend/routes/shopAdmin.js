const router = require("express").Router();
const Shop = require("../models/Shop");
const Product = require("../models/Product");
const OrderIntent = require("../models/OrderIntent");
const MarketingLead = require("../models/MarketingLead");
const MarketingTemplate = require("../models/MarketingTemplate");
const MarketingSend = require("../models/MarketingSend");
const ShopVisit = require("../models/ShopVisit");
const { ensureOfficialShop } = require("./shops");
const productController = require("../controllers/productController");
const { upload } = require("../config/cloudinary");
const { protect, adminOnly } = require("../middleware/auth");

router.use(protect, adminOnly);
const respondError = (res, error) => {
  if (error?.code === 11000) return res.status(409).json({ success: false, message: "A shop with this name or slug already exists" });
  return res.status(500).json({ success: false, message: "The shop admin request could not be completed" });
};
const slugify = (value = "") => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 100);
const text = (value, max = 2000) => String(value || "").trim().slice(0, max);

router.get("/shops", async (req, res) => {
  try {
    await ensureOfficialShop();
    const { search = "", active } = req.query;
    const query = {};
    if (active === "true" || active === "false") query.isActive = active === "true";
    if (search) query.name = { $regex: text(search, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const shops = await Shop.find(query).sort({ type: 1, createdAt: -1 }).limit(250).lean();
    const ids = shops.map((shop) => shop._id);
    const counts = await Product.aggregate([{ $match: { shopId: { $in: ids }, tenantId: null } }, { $group: { _id: "$shopId", total: { $sum: 1 } } }]);
    const byShop = new Map(counts.map((item) => [String(item._id), item.total]));
    res.json({ success: true, shops: shops.map((shop) => ({ ...shop, totalProducts: byShop.get(String(shop._id)) || 0 })) });
  } catch (error) { respondError(res, error); }
});

router.post("/shops", async (req, res) => {
  try {
    const data = req.body || {};
    const name = text(data.name, 120), category = text(data.category, 80);
    if (!name || !category) return res.status(400).json({ success: false, message: "Shop name and category are required" });
    const slug = slugify(data.slug || name);
    if (!slug) return res.status(400).json({ success: false, message: "Enter a valid shop name" });
    const shop = await Shop.create({ ...data, name, category, slug, type: data.type === "official" ? "official" : "partner_shop", tagline: text(data.tagline, 180), description: text(data.description), area: text(data.area, 160) || "New Town, Kolkata", featuredUntil: data.isFeatured ? new Date(Date.now() + 7 * 86400000) : null });
    res.status(201).json({ success: true, shop });
  } catch (error) { respondError(res, error); }
});

router.put("/shops/:id", async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.name) data.name = text(data.name, 120);
    if (data.category) data.category = text(data.category, 80);
    if (data.slug || data.name) data.slug = slugify(data.slug || data.name);
    if (data.isFeatured === true) data.featuredUntil = new Date(Date.now() + 7 * 86400000);
    if (data.isFeatured === false) data.featuredUntil = null;
    ["tagline", "description", "phone", "whatsappNumber", "email", "instagramHandle", "address", "area", "timings", "logoUrl", "bannerUrl"].forEach((key) => { if (data[key] !== undefined) data[key] = text(data[key], key === "description" ? 2000 : 500); });
    delete data.stats; delete data._id; delete data.createdAt; delete data.updatedAt;
    const shop = await Shop.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });
    res.json({ success: true, shop });
  } catch (error) { respondError(res, error); }
});

router.delete("/shops/:id", async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id);
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });
    if (shop.type === "official") return res.status(400).json({ success: false, message: "The official shop cannot be deleted" });
    shop.isActive = false;
    await shop.save();
    res.json({ success: true, shop });
  } catch (error) { respondError(res, error); }
});
router.patch("/shops/:id/active", async (req, res) => {
  try { const shop = await Shop.findById(req.params.id); if (!shop) return res.status(404).json({ success: false, message: "Shop not found" }); if (shop.type === "official" && req.body?.isActive === false) return res.status(400).json({ success: false, message: "The official shop must remain active" }); shop.isActive = req.body?.isActive === true; await shop.save(); res.json({ success: true, shop }); }
  catch (error) { respondError(res, error); }
});

router.get("/products", async (req, res) => {
  try {
    await ensureOfficialShop();
    const query = { tenantId: null };
    if (["shop_product", "official_product", "thikana_resale"].includes(req.query.listingType)) query.listingType = req.query.listingType;
    if (req.query.shopId) query.shopId = req.query.shopId;
    if (req.query.stock === "in") query.inStock = true;
    if (req.query.stock === "out") query.inStock = false;
    const products = await Product.find(query).select("+sellerPhone").populate("shopId", "name slug type").sort({ createdAt: -1 }).limit(500).lean();
    res.json({ success: true, products });
  } catch (error) { respondError(res, error); }
});
router.post("/products", upload.array("images", 8), productController.create);
router.put("/products/:id", upload.array("images", 8), productController.update);
router.delete("/products/:id", productController.remove);

router.patch("/products/:id/approval", async (req, res) => {
  try {
    if (!["approved", "rejected"].includes(req.body?.status)) return res.status(400).json({ success: false, message: "Choose approved or rejected" });
    const status = req.body.status;
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: { approvalStatus: status, isActive: status === "approved" } }, { new: true, runValidators: true }).select("+sellerPhone");
    if (!product) return res.status(404).json({ success: false, message: "Listing not found" });
    res.json({ success: true, product });
  } catch (error) { respondError(res, error); }
});

router.get("/analytics/shops", async (_req, res) => {
  try {
    const shops = await Shop.find().sort({ name: 1 }).lean();
    const rows = await Promise.all(shops.map(async (shop) => {
      const [totalProducts, pendingProducts, recentIntents] = await Promise.all([
        Product.countDocuments({ shopId: shop._id, tenantId: null }),
        Product.countDocuments({ shopId: shop._id, tenantId: null, approvalStatus: "pending" }),
        OrderIntent.countDocuments({ shopId: shop._id, createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } }),
      ]);
      const weeklyStoreViews = await ShopVisit.countDocuments({ shopId: shop._id, type: "store", createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } });
      return { ...shop, totalProducts, pendingProducts, weeklyStoreViews, weeklyWhatsappClicks: recentIntents };
    }));
    res.json({ success: true, shops: rows });
  } catch (error) { respondError(res, error); }
});

router.get("/marketing/leads", async (req, res) => {
  try {
    const query = {};
    if (["shop_owner", "customer"].includes(req.query.audienceType)) query.audienceType = req.query.audienceType;
    if (req.query.status) query.status = req.query.status;
    if (req.query.search) { const safe = text(req.query.search, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); query.$or = ["name", "businessName", "whatsapp", "email", "area"].map((key) => ({ [key]: { $regex: safe, $options: "i" } })); }
    const leads = await MarketingLead.find(query).sort({ createdAt: -1 }).limit(500).lean();
    res.json({ success: true, leads });
  } catch (error) { respondError(res, error); }
});
router.post("/marketing/leads", async (req, res) => {
  try { const data = req.body || {}; if (!data.name || !["shop_owner", "customer"].includes(data.audienceType)) return res.status(400).json({ success: false, message: "Name and audience type are required" }); const lead = await MarketingLead.create(data); res.status(201).json({ success: true, lead }); } catch (error) { respondError(res, error); }
});
router.put("/marketing/leads/:id", async (req, res) => {
  try { const data = { ...req.body }; delete data._id; delete data.createdAt; delete data.updatedAt; delete data.lastContactedAt; const lead = await MarketingLead.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true }); if (!lead) return res.status(404).json({ success: false, message: "Lead not found" }); res.json({ success: true, lead }); } catch (error) { respondError(res, error); }
});
router.delete("/marketing/leads/:id", async (req, res) => { try { const lead = await MarketingLead.findByIdAndDelete(req.params.id); if (!lead) return res.status(404).json({ success: false, message: "Lead not found" }); res.json({ success: true }); } catch (error) { respondError(res, error); } });

const defaultTemplates = [
  { name: "Free shop mini-site invitation", audienceType: "shop_owner", channel: "whatsapp", subject: "", body: "Hi {{name}}, we’d love to feature {{businessName}} on Savitri Livings. Get a free mini-website at {{shopLink}} with zero setup — just send your photos on WhatsApp. Enjoy a free 7-day Featured Spotlight and weekly views and inquiry proof. Interested?" },
  { name: "Local shop-owner email", audienceType: "shop_owner", channel: "email", subject: "A free online storefront for {{businessName}}", body: "Hello {{name}},\n\nSavitri Livings is inviting local businesses to create a free mini-website at {{shopLink}}. There is zero setup: send your product photos and we can help you get started. Your shop can receive a free 7-day Featured Spotlight plus weekly store-view and WhatsApp inquiry reporting.\n\nRegards,\nSavitri Livings" },
  { name: "Instagram shop-owner DM", audienceType: "shop_owner", channel: "instagram_dm", subject: "", body: "Hi {{name}}! We’d love to feature {{businessName}} on Savitri Livings. Free mini-site, zero setup, a 7-day Featured Spotlight and weekly view/inquiry proof. Shop link: {{shopLink}}" },
  { name: "Local discovery Reel caption", audienceType: "customer", channel: "instagram_reel", subject: "", body: "Discover thoughtful finds from local businesses around {{area}} on Savitri Livings. Shop local, ask on WhatsApp, and explore {{category}}. #SavitriLivings #ShopLocal #Kolkata" },
  { name: "Customer local deals WhatsApp", audienceType: "customer", channel: "whatsapp", subject: "", body: "Hi {{name}}, explore local finds and new listings around {{area}} on Savitri Livings: {{shopLink}}" },
  { name: "Customer welcome email", audienceType: "customer", channel: "email", subject: "Explore local finds near {{area}}", body: "Hello {{name}},\n\nDiscover products from Savitri Livings Official, partner shops and Thikana local listings near {{area}}. Explore here: {{shopLink}}\n\nSavitri Livings" },
];
async function seedTemplates() {
  await MarketingTemplate.bulkWrite(defaultTemplates.map((template) => ({ updateOne: { filter: { name: template.name, channel: template.channel }, update: { $setOnInsert: template }, upsert: true } })), { ordered: false });
}
router.get("/marketing/templates", async (_req, res) => { try { await seedTemplates(); res.json({ success: true, templates: await MarketingTemplate.find().sort({ channel: 1, name: 1 }).lean() }); } catch (error) { respondError(res, error); } });
router.post("/marketing/templates", async (req, res) => { try { const data = req.body || {}; if (!data.name || !data.body || !data.audienceType || !data.channel) return res.status(400).json({ success: false, message: "Name, audience, channel and body are required" }); const template = await MarketingTemplate.create(data); res.status(201).json({ success: true, template }); } catch (error) { respondError(res, error); } });
router.put("/marketing/templates/:id", async (req, res) => { try { const data = { ...req.body }; delete data.usageCount; delete data._id; const template = await MarketingTemplate.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true }); if (!template) return res.status(404).json({ success: false, message: "Template not found" }); res.json({ success: true, template }); } catch (error) { respondError(res, error); } });
router.delete("/marketing/templates/:id", async (req, res) => { try { const template = await MarketingTemplate.findByIdAndDelete(req.params.id); if (!template) return res.status(404).json({ success: false, message: "Template not found" }); res.json({ success: true }); } catch (error) { respondError(res, error); } });
router.post("/marketing/log-send", async (req, res) => {
  try {
    const { leadId, templateId, channel } = req.body || {};
    if (!leadId || !["whatsapp", "email", "instagram_dm", "instagram_reel"].includes(channel)) return res.status(400).json({ success: false, message: "Lead and valid channel are required" });
    const lead = await MarketingLead.findByIdAndUpdate(leadId, { $set: { lastContactedAt: new Date(), status: "contacted" } }, { new: true });
    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    if (templateId) await MarketingTemplate.findByIdAndUpdate(templateId, { $inc: { usageCount: 1 } });
    await MarketingSend.create({ leadId, templateId: templateId || null, channel, sentBy: req.user?._id || null });
    res.json({ success: true, lead });
  } catch (error) { respondError(res, error); }
});

module.exports = router;
