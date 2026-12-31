const router = require("express").Router();
const Shop = require("../models/Shop");
const Product = require("../models/Product");
const ShopVisit = require("../models/ShopVisit");

let officialShopPromise = null;
function ensureOfficialShop() {
  if (!officialShopPromise) officialShopPromise = (async () => {
    const official = await Shop.findOneAndUpdate(
      { slug: "savitri-livings-official" },
      { $setOnInsert: { name: "Savitri Livings Official", slug: "savitri-livings-official", type: "official", category: "Official Store", area: "New Town, Kolkata", isActive: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    await Product.updateMany({ tenantId: null, shopId: null, listingType: { $ne: "thikana_resale" } }, { $set: { shopId: official._id, listingType: "official_product", approvalStatus: "approved" } });
    return official;
  })().catch((error) => { officialShopPromise = null; throw error; });
  return officialShopPromise;
}

router.get("/", async (req, res, next) => {
  try {
    await ensureOfficialShop();
    const query = { isActive: true };
    if (req.query.category) query.category = String(req.query.category);
    if (req.query.featured === "true") query.isFeatured = true;
    const shops = await Shop.find(query).select("name slug type tagline category description area timings logoUrl bannerUrl isFeatured featuredUntil stats").sort({ isFeatured: -1, name: 1 }).limit(200).lean();
    const now = Date.now();
    res.json({ success: true, shops: shops.map((shop) => ({ ...shop, isFeatured: Boolean(shop.isFeatured && (!shop.featuredUntil || new Date(shop.featuredUntil).getTime() > now)) })) });
  } catch (error) { next(error); }
});

router.get("/:slug", async (req, res, next) => {
  try {
    await ensureOfficialShop();
    const shop = await Shop.findOneAndUpdate({ slug: req.params.slug, isActive: true }, { $inc: { "stats.storeViews": 1 } }, { new: true }).select("-phone -whatsappNumber -email -instagramHandle");
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });
    await ShopVisit.create({ shopId: shop._id, type: "store" });
    const products = await Product.find({ tenantId: null, shopId: shop._id, isActive: true, approvalStatus: "approved" }).select("-sellerPhone").sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, shop, products });
  } catch (error) { next(error); }
});

module.exports = { router, ensureOfficialShop };
