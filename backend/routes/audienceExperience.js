const router = require("express").Router();
const mongoose = require("mongoose");
const { protect, optionalProtect, adminOnly } = require("../middleware/auth");
const publicRateLimit = require("../middleware/publicRateLimit");
const AudienceSession = require("../models/AudienceSession");
const AudienceEvent = require("../models/AudienceEvent");
const UserPreference = require("../models/UserPreference");
const AudienceReview = require("../models/AudienceReview");
const AudienceLike = require("../models/AudienceLike");
const Order = require("../models/Order");
const PrivacyConsent = require("../models/PrivacyConsent");
const User = require("../models/User");

const INTERESTS = new Set(["careers", "properties", "buildhub", "shopping", "services", "business", "entertainment", "learning"]);
const ACTIVITY = { "/career-growth": "Exploring Jobs", "/living": "Exploring Properties", "/buildhub": "Exploring BuildHub", "/shop": "Shopping Products", "/marketplace": "Exploring Marketplace", "/games": "Playing Games", "/development": "Learning & Exploration" };
const validVisitor = (value) => typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);
const safePage = (value) => {
  const path = String(value || "/").split(/[?#]/)[0].replace(/\/{2,}/g, "/").slice(0, 180);
  return path.startsWith("/") && !path.includes("..") ? path : "/";
};
const activityFor = (page, type) => {
  if (type !== "page_view") return "Browsing";
  if (page.startsWith("/product/")) return "Viewing Products";
  if (page.startsWith("/career-growth/")) return "Exploring Jobs";
  if (page.startsWith("/living/")) return "Exploring Properties";
  return ACTIVITY[page] || `Viewing ${page.split("/").filter(Boolean).at(-1)?.replace(/[-_]/g, " ") || "Homepage"}`;
};
const cleanText = (value, max) => String(value || "").replace(/[<>]/g, "").trim().slice(0, max);

router.post("/track", publicRateLimit({ windowMs: 60 * 1000, max: 90 }), optionalProtect, async (req, res, next) => {
  try {
    const { visitorId } = req.body || {};
    if (!validVisitor(visitorId)) return res.status(400).json({ success: false, message: "Visitor session is invalid." });
    const subjectId = req.get("x-privacy-subject-id");
    if (typeof subjectId !== "string" || !/^[a-zA-Z0-9_-]{16,80}$/.test(subjectId)) return res.status(403).json({ success: false, message: "Audience analytics consent is required." });
    const consentRecord = await PrivacyConsent.findOne({ subjectId, "decisions.key": "audienceAnalytics" }).select("userId decisions").lean();
    const analyticsConsent = consentRecord?.decisions?.find((decision) => decision.key === "audienceAnalytics");
    if (!analyticsConsent || !["consented", "granted"].includes(analyticsConsent.status) || (consentRecord.userId && String(consentRecord.userId) !== String(req.user?._id || ""))) return res.status(403).json({ success: false, message: "Audience analytics consent is required." });
    const page = safePage(req.body.page);
    const type = req.body.type === "page_view" ? "page_view" : req.body.type === "engagement" ? "engagement" : "heartbeat";
    const now = new Date();
    const activity = type === "engagement" ? (req.body.activity === "Clicked link" ? "Clicked link" : "Clicked action") : activityFor(page, type);
    const sessionActivity = activityFor(page, "page_view");
    const userId = req.user?._id || null;
    const city = userId ? cleanText(req.user.city, 80) : "";
    const session = await AudienceSession.findOneAndUpdate({ visitorId }, { $set: { userId, page, activity: sessionActivity, city, lastSeen: now, expiresAt: new Date(now.getTime() + 2 * 60 * 1000) }, $setOnInsert: { startedAt: now } }, { upsert: true, new: true, runValidators: true }).select("visitorId userId page activity city startedAt lastSeen");
    const campaign = type === "page_view" ? cleanText(req.body?.campaign, 120) : "";
    if (type === "page_view" || type === "engagement") await AudienceEvent.create({ visitorId, userId, type, page, activity, campaign });
    const io = req.app.get("io");
    if (io && type !== "engagement") io.to("admin:audience").emit("audience:session", { visitorId: session.visitorId, userId: session.userId, name: req.user?.fullName || "", page: session.page, activity: session.activity, city: session.city, startedAt: session.startedAt, lastSeen: session.lastSeen });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.post("/track/revoke", publicRateLimit({ windowMs: 60 * 1000, max: 20 }), async (req, res, next) => {
  try {
    const visitorId = req.body?.visitorId;
    if (!validVisitor(visitorId)) return res.status(400).json({ success: false, message: "Visitor session is invalid." });
    await Promise.all([AudienceSession.deleteOne({ visitorId }), AudienceEvent.deleteMany({ visitorId })]);
    req.app.get("io")?.to("admin:audience").emit("audience:session:end", { visitorId });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.get("/preferences", optionalProtect, async (req, res, next) => {
  try {
    const visitorId = validVisitor(req.query.visitorId) ? req.query.visitorId : "";
    let preferences = req.user?._id ? await UserPreference.findOne({ userId: req.user._id }).select("interests personalizationConsent updatedAt").lean() : null;
    if (!preferences && visitorId) preferences = await UserPreference.findOne({ visitorId }).select("interests personalizationConsent updatedAt").lean();
    res.json({ success: true, preferences: preferences || { interests: [], personalizationConsent: false } });
  } catch (error) { next(error); }
});

router.put("/preferences", publicRateLimit({ windowMs: 60 * 60 * 1000, max: 20 }), optionalProtect, async (req, res, next) => {
  try {
    const visitorId = validVisitor(req.body?.visitorId) ? req.body.visitorId : "";
    if (!req.user?._id && !visitorId) return res.status(400).json({ success: false, message: "A visitor session is required." });
    const interests = Array.isArray(req.body?.interests) ? [...new Set(req.body.interests.filter((item) => INTERESTS.has(item)))].slice(0, 8) : [];
    const personalizationConsent = req.body?.personalizationConsent === true && interests.length > 0;
    const filter = req.user?._id ? { userId: req.user._id } : { visitorId };
    let mergedInterests = interests;
    if (req.user?._id && visitorId) {
      const anonymous = await UserPreference.findOne({ visitorId, userId: null });
      if (anonymous) { mergedInterests = [...new Set([...anonymous.interests, ...interests])].filter((item) => INTERESTS.has(item)); await anonymous.deleteOne(); }
    }
    const preferences = await UserPreference.findOneAndUpdate(filter, { $set: { interests: personalizationConsent ? mergedInterests : [], personalizationConsent, visitorId: req.user?._id ? "" : visitorId, userId: req.user?._id || null, updatedAt: new Date() } }, { upsert: true, new: true, runValidators: true }).select("interests personalizationConsent updatedAt");
    res.json({ success: true, preferences });
  } catch (error) { next(error); }
});

router.get("/marketing-preferences", protect, async (req, res, next) => {
  try { const user = await User.findById(req.user._id).select("marketingConsent").lean(); res.json({ success: true, preferences: user?.marketingConsent || { granted: false, channels: [] } }); }
  catch (error) { next(error); }
});

router.put("/marketing-preferences", protect, async (req, res, next) => {
  try {
    const channels = [...new Set(Array.isArray(req.body?.channels) ? req.body.channels.filter((channel) => ["whatsapp", "email"].includes(channel)) : [])];
    const granted = req.body?.granted === true && channels.length > 0;
    const marketingConsent = { granted, grantedAt: granted ? new Date() : null, channels: granted ? channels : [], purpose: "Savitri Livings product and service updates" };
    await User.updateOne({ _id: req.user._id }, { $set: { marketingConsent } });
    res.json({ success: true, preferences: marketingConsent });
  } catch (error) { next(error); }
});

router.get("/engagement/:targetType/:targetId", optionalProtect, async (req, res, next) => {
  try {
    const { targetType } = req.params, targetId = cleanText(req.params.targetId, 120);
    if (!["product", "service"].includes(targetType) || !targetId) return res.status(400).json({ success: false, message: "Invalid content." });
    const [likes, reviews, viewerLike] = await Promise.all([
      AudienceLike.countDocuments({ targetType, targetId }),
      AudienceReview.aggregate([{ $match: { targetType, targetId, status: "approved" } }, { $group: { _id: null, count: { $sum: 1 }, averageRating: { $avg: "$rating" } } }]),
      req.user?._id ? AudienceLike.exists({ targetType, targetId, userId: req.user._id }) : false,
    ]);
    res.json({ success: true, likes, liked: Boolean(viewerLike), reviewCount: reviews[0]?.count || 0, averageRating: Number((reviews[0]?.averageRating || 0).toFixed(1)) });
  } catch (error) { next(error); }
});

router.post("/engagement/:targetType/:targetId/like", protect, async (req, res, next) => {
  try {
    const { targetType } = req.params, targetId = cleanText(req.params.targetId, 120);
    if (!["product", "service"].includes(targetType) || !targetId) return res.status(400).json({ success: false, message: "Invalid content." });
    const existing = await AudienceLike.findOneAndDelete({ targetType, targetId, userId: req.user._id });
    const liked = !existing;
    if (liked) await AudienceLike.create({ targetType, targetId, targetName: cleanText(req.body?.targetName, 160), userId: req.user._id });
    const likes = await AudienceLike.countDocuments({ targetType, targetId });
    res.json({ success: true, liked, likes });
  } catch (error) { if (error.code === 11000) return res.json({ success: true, liked: true }); next(error); }
});

router.get("/engagement/:targetType/:targetId/reviews", async (req, res, next) => {
  try {
    const { targetType } = req.params, targetId = cleanText(req.params.targetId, 120);
    const reviews = await AudienceReview.find({ targetType, targetId, status: "approved" }).sort({ createdAt: -1 }).limit(50).populate("userId", "fullName").lean();
    res.json({ success: true, reviews: reviews.map(({ _id, userId, rating, text, verifiedCustomer, createdAt }) => ({ _id, name: userId?.fullName?.split(" ")[0] || "Customer", rating, text, verifiedCustomer, createdAt })) });
  } catch (error) { next(error); }
});

router.post("/engagement/:targetType/:targetId/reviews", protect, async (req, res, next) => {
  try {
    const { targetType } = req.params, targetId = cleanText(req.params.targetId, 120);
    const rating = Number(req.body?.rating), text = cleanText(req.body?.text, 2000), targetName = cleanText(req.body?.targetName, 160);
    if (!["product", "service"].includes(targetType) || !targetId || !Number.isInteger(rating) || rating < 1 || rating > 5 || !text) return res.status(400).json({ success: false, message: "Choose a rating and write a short review." });
    const verifiedCustomer = targetType === "product" && mongoose.isValidObjectId(targetId) ? Boolean(await Order.exists({ customerId: req.user._id, status: "delivered", "items.productId": targetId })) : false;
    const review = await AudienceReview.findOneAndUpdate({ targetType, targetId, userId: req.user._id }, { $set: { targetName, rating, text, verifiedCustomer, status: "pending", reportCount: 0 } }, { upsert: true, new: true, runValidators: true }).select("targetType targetId rating text status verifiedCustomer createdAt");
    res.status(201).json({ success: true, review, message: "Your review was submitted for moderation." });
  } catch (error) { next(error); }
});

router.post("/reviews/:id/report", protect, async (req, res, next) => {
  try {
    const review = await AudienceReview.findOneAndUpdate({ _id: req.params.id, userId: { $ne: req.user._id }, status: "approved" }, { $inc: { reportCount: 1 }, $set: { status: "reported" } }, { new: true });
    if (!review) return res.status(404).json({ success: false, message: "Review not found." });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.get("/admin/live", protect, adminOnly, async (_req, res, next) => {
  try {
    const cutoff = new Date(Date.now() - 90 * 1000);
    const sessions = await AudienceSession.find({ lastSeen: { $gte: cutoff }, expiresAt: { $gt: new Date() } }).sort({ lastSeen: -1 }).populate("userId", "fullName city role").lean();
    res.json({ success: true, sessions: sessions.map((s) => ({ visitorId: s.visitorId, name: s.userId?.fullName || "Anonymous visitor", authenticated: Boolean(s.userId), page: s.page, activity: s.activity, city: s.userId ? (s.city || "Location not provided") : "Location not collected", startedAt: s.startedAt, lastSeen: s.lastSeen, secondsOnSite: Math.max(0, Math.floor((Date.now() - new Date(s.startedAt).getTime()) / 1000)) })) });
  } catch (error) { next(error); }
});

router.get("/admin/activity", protect, adminOnly, async (_req, res, next) => {
  try {
    const events = await AudienceEvent.find({ createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }).sort({ createdAt: -1 }).limit(100).populate("userId", "fullName").lean();
    res.json({ success: true, events: events.map((e) => ({ type: e.type, activity: e.activity, page: e.page, visitor: e.userId?.fullName || "Anonymous visitor", createdAt: e.createdAt })) });
  } catch (error) { next(error); }
});

router.get("/admin/analytics", protect, adminOnly, async (req, res, next) => {
  try {
    const period = ["7d", "30d", "90d"].includes(req.query.period) ? req.query.period : "30d";
    const daysCount = Number(period.slice(0, -1));
    const since = new Date(Date.now() - daysCount * 24 * 60 * 60 * 1000);
    const match = { createdAt: { $gte: since } };
    const localNow = new Date(Date.now() + 330 * 60 * 1000);
    localNow.setUTCHours(0, 0, 0, 0);
    const todayStart = new Date(localNow.getTime() - 330 * 60 * 1000);
    const todayMatch = { createdAt: { $gte: todayStart } };
    const [pageViews, interactions, inquiries, registrations, likes, reviews, onlineSessions, daily, visitors, returning, topPages, sources, todayPageViews, todayVisitors, todayInteractions] = await Promise.all([
      AudienceEvent.countDocuments({ ...match, type: "page_view" }),
      AudienceEvent.countDocuments({ ...match, type: "engagement" }),
      require("../models/Lead").countDocuments({ createdAt: { $gte: since } }),
      require("../models/User").countDocuments({ role: "customer", createdAt: { $gte: since } }),
      AudienceLike.countDocuments({ createdAt: { $gte: since } }),
      AudienceReview.countDocuments({ createdAt: { $gte: since } }),
      AudienceSession.find({ lastSeen: { $gte: new Date(Date.now() - 90 * 1000) }, expiresAt: { $gt: new Date() } }).select("startedAt").lean(),
      AudienceEvent.aggregate([{ $match: { ...match, type: "page_view" } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } }, visitorIds: { $addToSet: "$visitorId" }, pageViews: { $sum: 1 } } }, { $project: { _id: 1, visitors: { $size: "$visitorIds" }, pageViews: 1 } }, { $sort: { _id: 1 } }]),
      AudienceEvent.distinct("visitorId", { ...match, type: "page_view" }),
      AudienceEvent.aggregate([{ $match: { ...match, type: "page_view" } }, { $group: { _id: "$visitorId", views: { $sum: 1 } } }, { $match: { views: { $gt: 1 } } }, { $count: "count" }]),
      AudienceEvent.aggregate([{ $match: { ...match, type: "page_view" } }, { $group: { _id: "$page", views: { $sum: 1 } } }, { $sort: { views: -1 } }, { $limit: 8 }]),
      AudienceEvent.aggregate([{ $match: { ...match, type: "page_view" } }, { $group: { _id: { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ["$campaign", ""] } }, 0] }, "$campaign", "Unattributed"] }, visitors: { $addToSet: "$visitorId" }, views: { $sum: 1 } } }, { $project: { source: "$_id", uniqueVisitors: { $size: "$visitors" }, views: 1, _id: 0 } }, { $sort: { views: -1 } }, { $limit: 8 }]),
      AudienceEvent.countDocuments({ ...todayMatch, type: "page_view" }),
      AudienceEvent.distinct("visitorId", { ...todayMatch, type: "page_view" }),
      AudienceEvent.countDocuments({ ...todayMatch, type: "engagement" }),
    ]);
    const averageActiveSeconds = onlineSessions.length ? Math.round(onlineSessions.reduce((sum, session) => sum + Math.max(0, (Date.now() - new Date(session.startedAt).getTime()) / 1000), 0) / onlineSessions.length) : 0;
    res.json({ success: true, period, analytics: { today: { pageViews: todayPageViews, uniqueVisitors: todayVisitors.length, interactions: todayInteractions }, pageViews, uniqueVisitors: visitors.length, returningVisitors: returning[0]?.count || 0, interactions, inquiries, registrations, likes, reviews, activeVisitors: onlineSessions.length, averageActiveSeconds, daily, topPages, sources } });
  } catch (error) { next(error); }
});

router.get("/admin/reviews", protect, adminOnly, async (_req, res, next) => {
  try {
    const [reviews, likes, byTarget, recent] = await Promise.all([
      AudienceReview.find().sort({ createdAt: -1 }).limit(250).populate("userId", "fullName email").lean(),
      AudienceLike.countDocuments(),
      AudienceReview.aggregate([{ $match: { status: "approved" } }, { $group: { _id: { targetType: "$targetType", targetId: "$targetId", targetName: "$targetName" }, reviews: { $sum: 1 }, averageRating: { $avg: "$rating" }, likes: { $sum: 0 } } }, { $sort: { reviews: -1 } }, { $limit: 12 }]),
      AudienceReview.aggregate([{ $match: { status: "approved" } }, { $group: { _id: null, count: { $sum: 1 }, averageRating: { $avg: "$rating" } } }]),
    ]);
    const topLikes = await AudienceLike.aggregate([{ $group: { _id: { targetType: "$targetType", targetId: "$targetId", targetName: "$targetName" }, likes: { $sum: 1 } } }, { $sort: { likes: -1 } }, { $limit: 12 }]);
    res.json({ success: true, reviews: reviews.map((r) => ({ ...r, customer: r.userId?.fullName || "Customer", email: r.userId?.email || "", userId: undefined })), totals: { likes, reviews: recent[0]?.count || 0, averageRating: Number((recent[0]?.averageRating || 0).toFixed(1)), pending: reviews.filter((r) => r.status === "pending").length, reported: reviews.filter((r) => r.status === "reported").length }, topReviewed: byTarget, topLiked: topLikes });
  } catch (error) { next(error); }
});

router.patch("/admin/reviews/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !["approved", "rejected", "pending"].includes(req.body?.status)) return res.status(400).json({ success: false, message: "Review update is invalid." });
    const review = await AudienceReview.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status, moderatedBy: req.user._id, moderatedAt: new Date() } }, { new: true });
    if (!review) return res.status(404).json({ success: false, message: "Review not found." });
    res.json({ success: true, review });
  } catch (error) { next(error); }
});

router.get("/admin/preferences", protect, adminOnly, async (_req, res, next) => {
  try {
    const [preferences, total] = await Promise.all([UserPreference.find({ personalizationConsent: true }).sort({ updatedAt: -1 }).limit(500).populate("userId", "fullName city").lean(), UserPreference.countDocuments({ personalizationConsent: true })]);
    res.json({ success: true, total, preferences: preferences.map((p) => ({ name: p.userId?.fullName || "Anonymous visitor", city: p.userId?.city || "Not provided", interests: p.interests, updatedAt: p.updatedAt, signedIn: Boolean(p.userId) })) });
  } catch (error) { next(error); }
});

module.exports = router;
