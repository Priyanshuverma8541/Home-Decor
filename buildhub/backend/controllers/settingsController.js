const Settings = require("../models/Settings");

// PUBLIC — safe fields only
exports.getPublic = async (req, res) => {
  try {
    let s = await Settings.findOne();
    if (!s) s = await Settings.create({});
    res.json({
      success: true,
      settings: {
        brandName: s.brandName, tagline: s.tagline,
        heroHeadline: s.heroHeadline, heroSubtext: s.heroSubtext,
        whatsappNumber: s.whatsappNumber, instagramHandle: s.instagramHandle,
        supportEmail: s.supportEmail, supportPhone: s.supportPhone, city: s.city,
        upiId: s.upiId, upiName: s.upiName, qrImageUrl: s.qrImageUrl,
        founderName: s.founderName, founderRole: s.founderRole, founderBio: s.founderBio, founderPhotoUrl: s.founderPhotoUrl,
        serviceTiers: s.serviceTiers,
        showAnnouncement: s.showAnnouncement, announcementText: s.announcementText,
        maintenanceMode: s.maintenanceMode,
        seoTitle: s.seoTitle, seoDescription: s.seoDescription, ogImageUrl: s.ogImageUrl,
      },
    });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

// PUBLIC — validate coupon code (returns discount details, doesn't apply)
exports.validateCoupon = async (req, res) => {
  try {
    const { code, amount } = req.body;
    const s = await Settings.findOne();
    const coupon = s?.activeCoupons?.find(c => c.code?.toUpperCase() === code?.toUpperCase() && c.isActive);
    if (!coupon) return res.json({ valid: false, message: "Invalid code" });
    if (coupon.validUntil && new Date(coupon.validUntil) < new Date())
      return res.json({ valid: false, message: "Code expired" });
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit)
      return res.json({ valid: false, message: "Code limit reached" });

    let discount = 0;
    if (coupon.discountFlat)     discount = coupon.discountFlat;
    else if (coupon.discountPct) discount = Math.round((amount || 0) * coupon.discountPct / 100);
    res.json({ valid: true, discount, code: coupon.code });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

// ── ADMIN ────────────────────────────────────────────────
exports.getAdmin = async (req, res) => {
  try {
    let s = await Settings.findOne();
    if (!s) s = await Settings.create({});
    res.json({ success:true, settings: s });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    let s = await Settings.findOne();
    if (!s) s = new Settings();
    Object.assign(s, req.body);
    await s.save();
    res.json({ success:true, settings: s });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

// POST /api/settings/upload-qr — admin uploads QR image
exports.uploadQR = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success:false, message:"No file uploaded" });
    let s = await Settings.findOne();
    if (!s) s = new Settings();
    s.qrImageUrl = req.file.path;
    await s.save();
    res.json({ success:true, qrImageUrl: req.file.path });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

// POST /api/settings/upload-photo — founder photo
exports.uploadPhoto = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success:false, message:"No file uploaded" });
    let s = await Settings.findOne();
    if (!s) s = new Settings();
    s.founderPhotoUrl = req.file.path;
    await s.save();
    res.json({ success:true, founderPhotoUrl: req.file.path });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};
