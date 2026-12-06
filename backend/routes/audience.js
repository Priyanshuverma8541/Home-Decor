const router = require("express").Router();
const { protect, adminOnly } = require("../middleware/auth");
const User = require("../models/User");
const Order = require("../models/Order");
const Lead = require("../models/Lead");
const Subscription = require("../models/WebPushSubscription");
const ArcadePlay = require("../models/ArcadePlay");
const PartnerBusiness = require("../models/PartnerBusiness");
const Campaign = require("../models/Campaign");
const AudienceEvent = require("../models/AudienceEvent");
const UserPreference = require("../models/UserPreference");
const crypto = require("crypto");
const publicRateLimit = require("../middleware/publicRateLimit");

const clean = (value) => String(value || "").trim().toLowerCase();
const identityKey = (record) => record.gameParticipantId ? `participant:${record.gameParticipantId}` : record.userId ? `user:${record.userId}` : record.email ? `email:${clean(record.email)}` : record.phone ? `phone:${String(record.phone).replace(/\D/g, "")}` : record.visitorId ? `visitor:${record.visitorId}` : record.id;
const validParticipantId = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const participantSignature = (id) => crypto.createHmac("sha256", process.env.JWT_SECRET).update(id).digest();
const verifyParticipant = (id, signature) => {
  if (!validParticipantId(id) || typeof signature !== "string" || !/^[0-9a-f]{64}$/i.test(signature || "") || !process.env.JWT_SECRET) return false;
  const expected = participantSignature(id), supplied = Buffer.from(signature, "hex");
  return expected.length === supplied.length && crypto.timingSafeEqual(expected, supplied);
};

router.post("/arcade-signup", publicRateLimit({ max: 8 }), async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim().replace(/\s+/g, " ").slice(0, 60) : "";
    const participantId = typeof req.body?.participantId === "string" ? req.body.participantId : "";
    const optedIn = req.body?.notificationsOptIn === true;
    if (name.length < 2 || !/^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,59}$/u.test(name)) return res.status(400).json({ success: false, message: "Enter a name using 2 to 60 letters." });
    if (!validParticipantId(participantId) || !process.env.JWT_SECRET) return res.status(400).json({ success: false, message: "Please refresh the game and try again." });
    const now = new Date();
    const update = {
      $set: { name, source: "event", status: "new", tags: ["hit-machar-player"], "acquisition.source": "hit-machar", "acquisition.medium": "game", "notificationConsent.granted": optedIn, "notificationConsent.grantedAt": optedIn ? now : null, "notificationConsent.context": "Hit Machar game entry", "notificationConsent.version": "2026-11-30" },
      $setOnInsert: { gameParticipantId: participantId, interestedIn: ["Hit Machar arcade"], "gameStats.gamesPlayed": 0, "gameStats.bestScore": 0, "gameStats.lastScore": 0, "gameStats.totalKills": 0 },
    };
    const lead = await Lead.findOneAndUpdate({ gameParticipantId: participantId }, update, { new: true, upsert: true, runValidators: true }).select("name source tags acquisition notificationConsent createdAt updatedAt");
    const signature = participantSignature(participantId).toString("hex");
    const players = await Lead.countDocuments({ gameParticipantId: { $exists: true }, "gameStats.gamesPlayed": { $gt: 0 }, tags: "hit-machar-player" });
    res.status(200).json({ success: true, participant: { id: participantId, signature }, players, consent: { notifications: Boolean(lead.notificationConsent?.granted) } });
  } catch (error) { next(error); }
});

router.get("/arcade-stats", publicRateLimit({ windowMs: 60 * 1000, max: 60 }), async (_req, res, next) => {
  try {
    const [players, rounds] = await Promise.all([
      Lead.countDocuments({ gameParticipantId: { $exists: true }, "gameStats.gamesPlayed": { $gt: 0 }, tags: "hit-machar-player" }),
      ArcadePlay.countDocuments(),
    ]);
    res.json({ success: true, players, rounds });
  } catch (error) { next(error); }
});

router.post("/arcade-start", publicRateLimit({ max: 60 }), async (req, res, next) => {
  try {
    const { participantId, signature, sessionId } = req.body || {};
    if (!verifyParticipant(participantId, signature) || !validParticipantId(sessionId)) return res.status(403).json({ success: false, message: "Game player could not be verified." });
    if (!await Lead.exists({ gameParticipantId: participantId })) return res.status(404).json({ success: false, message: "Player profile was not found." });
    let inserted = false;
    try { await ArcadePlay.create({ sessionId, participantId, score: 0, outcome: "active" }); inserted = true; }
    catch (error) { if (error.code !== 11000) throw error; }
    if (inserted) await Lead.updateOne({ gameParticipantId: participantId }, { $inc: { "gameStats.gamesPlayed": 1 }, $set: { "gameStats.lastPlayedAt": new Date() } });
    const players = await Lead.countDocuments({ gameParticipantId: { $exists: true }, "gameStats.gamesPlayed": { $gt: 0 }, tags: "hit-machar-player" });
    res.json({ success: true, players, started: inserted });
  } catch (error) { next(error); }
});

router.post("/arcade-score", publicRateLimit({ max: 60 }), async (req, res, next) => {
  try {
    const { participantId, signature, sessionId, outcome } = req.body || {};
    const score = Number(req.body?.score);
    if (!verifyParticipant(participantId, signature) || !validParticipantId(sessionId) || !Number.isInteger(score) || score < 0 || score > 100000) return res.status(400).json({ success: false, message: "Game score data is invalid." });
    const finished = await ArcadePlay.findOneAndUpdate({ sessionId, participantId, outcome: "active" }, { $set: { score, outcome: outcome === "quit" ? "quit" : "bite" } }, { new: true });
    if (finished) await Lead.updateOne({ gameParticipantId: participantId }, { $max: { "gameStats.bestScore": score }, $set: { "gameStats.lastScore": score, "gameStats.lastPlayedAt": new Date() }, $inc: { "gameStats.totalKills": score } });
    res.json({ success: true, recorded: Boolean(finished) });
  } catch (error) { next(error); }
});

router.get("/admin", protect, adminOnly, async (_req, res, next) => {
  try {
    const [users, orders, leads, subscriptions, arcadeRounds, partners, campaignCount, events, preferences] = await Promise.all([
      User.find({ role: "customer" }).select("fullName email phone city source createdAt marketingConsent").lean(),
      Order.find().select("customerId guestName guestPhone guestCity city grandTotal status createdAt").sort({ createdAt: -1 }).lean(),
      Lead.find().select("name email phone city source status userId gameParticipantId acquisition notificationConsent gameStats createdAt").lean(),
      Subscription.find().select("userId audienceParticipantId status device createdAt updatedAt").lean(),
      ArcadePlay.countDocuments(),
      PartnerBusiness.find().select("businessName contactPerson email phone location status collaborationStatus createdAt").lean(),
      Campaign.countDocuments(),
      AudienceEvent.find({ createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }).select("visitorId userId page activity campaign createdAt").sort({ createdAt: -1 }).limit(10000).lean(),
      UserPreference.find({ personalizationConsent: true }).select("visitorId userId interests").lean(),
    ]);
    const records = new Map();
    const aliases = new Map();
    const ambiguousAliases = new Set();
    const registerAlias = (alias, key) => {
      if (!alias || ambiguousAliases.has(alias)) return;
      const existing = aliases.get(alias);
      if (existing && existing !== key) { aliases.delete(alias); ambiguousAliases.add(alias); }
      else aliases.set(alias, key);
    };
    const upsert = (record) => {
      const emailKey = record.email ? `email:${clean(record.email)}` : "";
      const phoneKey = record.phone ? `phone:${String(record.phone).replace(/\D/g, "")}` : "";
      const participantKey = record.gameParticipantId ? `participant:${record.gameParticipantId}` : "";
      const visitorKey = record.visitorId && !record.userId ? `visitor:${record.visitorId}` : "";
      const key = (record.userId && aliases.get(`user:${record.userId}`)) || (participantKey && aliases.get(participantKey)) || (emailKey && aliases.get(emailKey)) || (phoneKey && aliases.get(phoneKey)) || (visitorKey && aliases.get(visitorKey)) || identityKey(record);
      let item = records.get(key);
      if (!item) {
        item = { id: key, name: "", email: "", phone: "", city: "", company: "", relationships: new Set(), sources: new Set(), campaignNames: new Set(), interests: new Set(), marketingChannels: new Set(), marketingConsent: false, activityCount: 0, lastActivity: "", lastActivityAt: null, orderCount: 0, lifetimeValue: 0, leadStatuses: new Set(), partnerStatuses: new Set(), pushStatus: "not subscribed", notificationConsent: false, gameStats: { gamesPlayed: 0, bestScore: 0, lastScore: 0, totalKills: 0 }, pushDevices: [], firstSeen: null, lastOrderAt: null };
        records.set(key, item);
      }
      for (const field of ["name", "email", "phone", "city", "company"]) if (!item[field] && record[field]) item[field] = record[field];
      if (record.relationship) item.relationships.add(record.relationship);
      if (record.campaign) item.campaignNames.add(record.campaign);
      for (const interest of record.interests || []) item.interests.add(interest);
      if (record.marketingConsent?.granted === true) { item.marketingConsent = true; for (const channel of record.marketingConsent.channels || []) item.marketingChannels.add(channel); }
      if (record.activity) { item.activityCount += 1; if (!item.lastActivityAt || record.createdAt > item.lastActivityAt) { item.lastActivity = record.activity; item.lastActivityAt = record.createdAt; } }
      if (record.source) item.sources.add(record.source);
      if (record.createdAt && (!item.firstSeen || record.createdAt < item.firstSeen)) item.firstSeen = record.createdAt;
      if (record.userId) aliases.set(`user:${record.userId}`, key);
      if (record.gameParticipantId) aliases.set(`participant:${record.gameParticipantId}`, key);
      if (visitorKey) aliases.set(visitorKey, key);
      registerAlias(emailKey, key);
      registerAlias(phoneKey, key);
      if (record.notificationConsent?.granted === true) item.notificationConsent = true;
      if (record.gameStats) item.gameStats = { gamesPlayed: Number(record.gameStats.gamesPlayed || 0), bestScore: Number(record.gameStats.bestScore || 0), lastScore: Number(record.gameStats.lastScore || 0), totalKills: Number(record.gameStats.totalKills || 0) };
      return item;
    };
    for (const user of users) upsert({ id: String(user._id), userId: String(user._id), name: user.fullName, email: user.email, phone: user.phone, city: user.city, source: user.source, relationship: "Customer", marketingConsent: user.marketingConsent, createdAt: user.createdAt });
    for (const lead of leads) {
      const item = upsert({ id: String(lead._id), userId: lead.userId && String(lead.userId), gameParticipantId: lead.gameParticipantId, name: lead.name, email: lead.email, phone: lead.phone, city: lead.city, source: lead.acquisition?.source || lead.source, campaign: lead.acquisition?.campaign, relationship: "Lead", marketingConsent: lead.marketingConsent, notificationConsent: lead.notificationConsent, gameStats: lead.gameStats, createdAt: lead.createdAt });
      item.leadStatuses.add(lead.status);
    }
    for (const order of orders) {
      const item = upsert({ id: String(order._id), userId: order.customerId && String(order.customerId), name: order.guestName, phone: order.guestPhone, city: order.guestCity || order.city });
      item.orderCount += 1;
      item.lifetimeValue += Number(order.grandTotal || 0);
      if (!item.lastOrderAt || order.createdAt > item.lastOrderAt) item.lastOrderAt = order.createdAt;
    }
    for (const partner of partners) {
      const item = upsert({ id: String(partner._id), name: partner.contactPerson, email: partner.email, phone: partner.phone, city: partner.location, company: partner.businessName, source: "partner network", relationship: "Partner", createdAt: partner.createdAt });
      item.partnerStatuses.add(partner.collaborationStatus || partner.status || "application");
    }
    for (const sub of subscriptions) {
      const item = upsert({ id: String(sub._id), userId: sub.userId && String(sub.userId), gameParticipantId: sub.audienceParticipantId });
      if (sub.status === "active") item.pushStatus = "subscribed";
      else if (item.pushStatus !== "subscribed") item.pushStatus = sub.status;
      if (sub.status === "active" && sub.device) item.pushDevices.push({ browser: sub.device.browser || "", platform: sub.device.platform || "", language: sub.device.language || "" });
    }
    for (const event of events) upsert({ id: `visitor:${event.visitorId}`, visitorId: event.visitorId, userId: event.userId && String(event.userId), relationship: "Website visitor", source: "website analytics", activity: event.activity, campaign: event.campaign, createdAt: event.createdAt });
    for (const preference of preferences) upsert({ id: `visitor:${preference.visitorId || preference.userId}`, visitorId: preference.visitorId || "", userId: preference.userId && String(preference.userId), relationship: "Personalized", interests: preference.interests });
    const audience = [...records.values()].map((item) => ({ ...item, relationships: [...item.relationships], sources: [...item.sources], campaignNames: [...item.campaignNames], interests: [...item.interests], marketingChannels: [...item.marketingChannels], leadStatuses: [...item.leadStatuses], partnerStatuses: [...item.partnerStatuses], pushDevices: item.pushDevices.slice(0, 5) }));
    res.json({ success: true, contacts: audience, totals: { contacts: audience.length, customers: users.length, leads: leads.length, partners: partners.length, campaigns: campaignCount, pushSubscribers: subscriptions.filter((s) => s.status === "active").length, arcadePlayers: audience.filter((item) => item.sources.includes("hit-machar") && item.gameStats.gamesPlayed > 0).length, arcadeRounds, notificationConsents: audience.filter((item) => item.notificationConsent).length } });
  } catch (error) { next(error); }
});

module.exports = router;
