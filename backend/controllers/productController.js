const Product  = require("../models/Product");
const Shop = require("../models/Shop");
const ShopVisit = require("../models/ShopVisit");
const { ensureOfficialShop } = require("../routes/shops");
const { cloudinary } = require("../config/cloudinary");

const asBoolean = (value) => value === true || value === "true" || value === 1 || value === "1";

const validateMeeshoUrl = (value) => {
  if (!value) return "A Meesho product URL is required when Meesho purchase is enabled";
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return "Meesho URL must use HTTP or HTTPS";
    return null;
  } catch {
    return "Enter a valid Meesho product URL";
  }
};

const normalizeProductData = (data = {}) => {
  const cleaned = { ...data };
  const booleanFields = ["isFeatured","isSeasonal","isActive","kolkataVisible","meeshoEnabled","shareEnabled","referralEnabled","inStock"];
  booleanFields.forEach((field) => {
    if (cleaned[field] !== undefined) cleaned[field] = asBoolean(cleaned[field]);
  });
  if (typeof cleaned.availableCities === "string") cleaned.availableCities = [cleaned.availableCities];
  if (typeof cleaned.tags === "string") cleaned.tags = cleaned.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  if (typeof cleaned.images === "string") cleaned.images = [cleaned.images];
  if (cleaned.title && !cleaned.name) cleaned.name = cleaned.title;
  if (cleaned.name && !cleaned.title) cleaned.title = cleaned.name;
  if (!cleaned.purchaseMode) cleaned.purchaseMode = cleaned.meeshoEnabled ? "meesho" : "direct";
  cleaned.meeshoEnabled = ["meesho", "both"].includes(cleaned.purchaseMode);
  if (typeof cleaned.meeshoUrl === "string") cleaned.meeshoUrl = cleaned.meeshoUrl.trim();
  return cleaned;
};

// GET /api/products
exports.getAll = async (req, res) => {
  try {
    await ensureOfficialShop();
    const { category, city, search, featured, seasonal, storefront, page = 1, limit = 20, tab, shopSlug, sort } = req.query;
    const filter = { isActive: true, tenantId: null, approvalStatus: "approved" };

    if (storefront === "kolkata") filter.kolkataVisible = { $ne: false };

    if (category)               filter.category       = category;
    // Product availability is Pan-India. The city query is intentionally ignored
    // so older storefronts do not hide catalogue items by location.
    if (featured === "true")    filter.isFeatured      = true;
    if (seasonal === "true")    filter.isSeasonal      = true;
    if (tab === "shops") filter.listingType = "shop_product";
    if (tab === "official") filter.listingType = "official_product";
    if (tab === "thikana") filter.listingType = "thikana_resale";
    if (shopSlug) {
      const shop = await Shop.findOne({ slug: String(shopSlug), isActive: true }).select("_id type").lean();
      if (!shop) return res.json({ success: true, products: [], total: 0, page: Number(page), pages: 0 });
      filter.shopId = shop._id;
      filter.listingType = shop.type === "official" ? "official_product" : "shop_product";
    }
    if (search) {
      const safe = String(search).trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matchingShops = await Shop.find({ isActive: true, name: { $regex: safe, $options: "i" } }).distinct("_id");
      filter.$or = [{ name: { $regex: safe, $options: "i" } }, { category: { $regex: safe, $options: "i" } }, { description: { $regex: safe, $options: "i" } }, ...(matchingShops.length ? [{ shopId: { $in: matchingShops } }] : [])];
    }

    const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;
    const ordering = sort === "price_asc" ? { price: 1, createdAt: -1 } : sort === "price_desc" ? { price: -1, createdAt: -1 } : { createdAt: -1 };
    const [products, total] = await Promise.all([
      Product.find(filter).select("-sellerPhone").populate("vendorId","fullName shopName").populate("shopId","name slug logoUrl area isFeatured type").sort(ordering).skip(skip).limit(take),
      Product.countDocuments(filter),
    ]);
    res.json({ success: true, products, total, page: Number(page), pages: Math.ceil(total / take) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/products/:id
exports.getOne = async (req, res) => {
  try {
    await ensureOfficialShop();
    const product = await Product.findOneAndUpdate({ _id: req.params.id, tenantId: null, isActive: true, approvalStatus: "approved" }, { $inc: { "stats.views": 1 } }, { new: true }).select("-sellerPhone").populate("vendorId","fullName shopName").populate("shopId","name slug logoUrl area type");
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    if (product.shopId?._id) await Promise.all([Shop.updateOne({ _id: product.shopId._id }, { $inc: { "stats.productViews": 1 } }), ShopVisit.create({ shopId: product.shopId._id, type: "product" })]);
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.submitThikana = async (req, res) => {
  try {
    const { title, name, price, category, description = "", images = [], condition = "used", sellerName, sellerPhone, area = "New Town" } = req.body || {};
    const cleanTitle = String(title || name || "").trim();
    const numericPrice = Number(price);
    const allowedConditions = ["new", "like_new", "used"];
    if (!cleanTitle || cleanTitle.length > 120 || !category || !Number.isFinite(numericPrice) || numericPrice < 0 || !sellerName || !sellerPhone) {
      return res.status(400).json({ success: false, message: "Title, category, valid price, seller name and phone are required" });
    }
    if (!Array.isArray(images) || images.length > 8 || images.some((image) => typeof image !== "string" || (!image.startsWith("/") && !/^https:\/\//i.test(image)))) {
      return res.status(400).json({ success: false, message: "Use up to 8 secure image URLs" });
    }
    const product = await Product.create({ name: cleanTitle, title: cleanTitle, price: numericPrice, category: String(category).trim(), description: String(description).slice(0, 2000), images, condition: allowedConditions.includes(condition) ? condition : "used", sellerName: String(sellerName).trim().slice(0, 100), sellerPhone: String(sellerPhone).trim().slice(0, 40), area: String(area).trim().slice(0, 120) || "New Town", listingType: "thikana_resale", shopId: null, approvalStatus: "pending", isActive: false, inStock: true, tenantId: null, stock: 1 });
    res.status(201).json({ success: true, message: "Your listing has been submitted for quick verification on Savitri Livings.", product: { _id: product._id, title: product.title, approvalStatus: product.approvalStatus } });
  } catch (error) { res.status(500).json({ success: false, message: "Could not submit the listing" }); }
};

// POST /api/products (admin)
exports.create = async (req, res) => {
  try {
    const images = req.files?.map(f => f.path) || [];
    const data   = normalizeProductData({ ...req.body, images, tenantId: null });
    if (data.shopId && !await Shop.exists({ _id: data.shopId, isActive: true })) return res.status(400).json({ success: false, message: "Choose an active shop" });
    if (data.listingType === "thikana_resale") { data.shopId = null; data.approvalStatus = data.approvalStatus || "pending"; }
    else if (!data.shopId) { const official = await ensureOfficialShop(); data.shopId = official._id; data.listingType ||= "official_product"; }
    if (data.meeshoEnabled) {
      const validationError = validateMeeshoUrl(data.meeshoUrl);
      if (validationError) return res.status(400).json({ success: false, message: validationError });
    }
    const product = await Product.create(data);
    res.status(201).json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/products/:id (admin)
exports.update = async (req, res) => {
  try {
    const data = normalizeProductData({ ...req.body });
    if (data.shopId && !await Shop.exists({ _id: data.shopId, isActive: true })) return res.status(400).json({ success: false, message: "Choose an active shop" });
    if (data.listingType === "thikana_resale") data.shopId = null;
    if (data.meeshoEnabled) {
      const validationError = validateMeeshoUrl(data.meeshoUrl);
      if (validationError) return res.status(400).json({ success: false, message: validationError });
    }
    if (req.files?.length) data.images = req.files.map(f => f.path);
    delete data.tenantId;
    const product = await Product.findOneAndUpdate({ _id: req.params.id, tenantId: null }, data, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/products/:id (admin)
exports.remove = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, tenantId: null });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    // Delete from Cloudinary
    for (const url of product.images) {
      const publicId = url.split("/").slice(-2).join("/").split(".")[0];
      await cloudinary.uploader.destroy(publicId);
    }
    await product.deleteOne();
    res.json({ success: true, message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/products/:id/toggle — activate/deactivate
exports.toggle = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, tenantId: null });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    product.isActive = !product.isActive;
    await product.save();
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
