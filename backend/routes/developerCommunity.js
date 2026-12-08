const router = require("express").Router();
const mongoose = require("mongoose");
const { protect } = require("../middleware/auth");
const User = require("../models/User");
const DeveloperProfile = require("../models/DeveloperProfile");
const DeveloperFriend = require("../models/DeveloperFriend");
const DeveloperMessage = require("../models/DeveloperMessage");

const cleanText = (value, limit) => String(value || "").trim().slice(0, limit);
const safeWebUrl = (value) => {
  const raw = cleanText(value, 500);
  if (!raw) return "";
  try { const url = new URL(raw); return ["https:", "http:"].includes(url.protocol) ? url.toString() : ""; } catch { return ""; }
};
const publicProfile = (profile, user) => ({
  userId: String(user._id), name: user.fullName, headline: profile.headline, bio: profile.bio,
  skills: profile.skills, achievements: profile.achievements, portfolioUrl: profile.portfolioUrl,
  githubUrl: profile.githubUrl, linkedinUrl: profile.linkedinUrl,
});
const pairIds = (a, b) => [String(a), String(b)].sort();
const directRoom = (a, b) => `dm:${pairIds(a, b).join(":")}`;

router.use(protect);

router.get("/profile", async (req, res, next) => {
  try {
    let profile = await DeveloperProfile.findOne({ userId: req.user._id }).lean();
    if (!profile) profile = { headline: "Developer", bio: "", skills: [], achievements: [], portfolioUrl: "", githubUrl: "", linkedinUrl: "", discoverable: false };
    res.json({ success: true, profile: { ...profile, userId: String(req.user._id), name: req.user.fullName } });
  } catch (error) { next(error); }
});

router.patch("/profile", async (req, res, next) => {
  try {
    const input = req.body || {};
    const profile = await DeveloperProfile.findOneAndUpdate({ userId: req.user._id }, { $set: {
      headline: cleanText(input.headline, 140) || "Developer", bio: cleanText(input.bio, 800),
      skills: Array.isArray(input.skills) ? [...new Set(input.skills.map((x) => cleanText(x, 50)).filter(Boolean))].slice(0, 20) : [],
      achievements: Array.isArray(input.achievements) ? [...new Set(input.achievements.map((x) => cleanText(x, 160)).filter(Boolean))].slice(0, 12) : [],
      portfolioUrl: safeWebUrl(input.portfolioUrl), githubUrl: safeWebUrl(input.githubUrl), linkedinUrl: safeWebUrl(input.linkedinUrl),
      discoverable: input.discoverable === true,
    } }, { new: true, upsert: true, runValidators: true }).lean();
    res.json({ success: true, profile: { ...profile, userId: String(req.user._id), name: req.user.fullName } });
  } catch (error) { next(error); }
});

router.get("/members", async (req, res, next) => {
  try {
    const profiles = await DeveloperProfile.find({ userId: { $ne: req.user._id }, discoverable: true }).sort({ updatedAt: -1 }).limit(100).lean();
    const ids = profiles.map((item) => item.userId);
    const users = await User.find({ _id: { $in: ids }, isActive: { $ne: false } }).select("fullName").lean();
    const byId = new Map(users.map((user) => [String(user._id), user]));
    res.json({ success: true, members: profiles.map((profile) => byId.get(String(profile.userId))).filter(Boolean).map((user) => publicProfile(profiles.find((item) => String(item.userId) === String(user._id)), user)) });
  } catch (error) { next(error); }
});

router.get("/friends", async (req, res, next) => {
  try {
    const rows = await DeveloperFriend.find({ $or: [{ requester: req.user._id }, { recipient: req.user._id }] }).sort({ updatedAt: -1 }).limit(200).lean();
    const ids = [...new Set(rows.flatMap((row) => [String(row.requester), String(row.recipient)]).filter((id) => id !== String(req.user._id)))].map((id) => new mongoose.Types.ObjectId(id));
    const [users, profiles] = await Promise.all([User.find({ _id: { $in: ids } }).select("fullName").lean(), DeveloperProfile.find({ userId: { $in: ids } }).lean()]);
    const userMap = new Map(users.map((user) => [String(user._id), user])); const profileMap = new Map(profiles.map((profile) => [String(profile.userId), profile]));
    res.json({ success: true, friends: rows.map((row) => { const otherId = String(row.requester) === String(req.user._id) ? String(row.recipient) : String(row.requester); const user = userMap.get(otherId); const profile = profileMap.get(otherId); return user ? { ...publicProfile(profile || { headline: "Developer", bio: "", skills: [], achievements: [], portfolioUrl: "", githubUrl: "", linkedinUrl: "" }, user), status: row.status, direction: String(row.requester) === String(req.user._id) ? "sent" : "received", updatedAt: row.updatedAt } : null; }).filter(Boolean) });
  } catch (error) { next(error); }
});

router.post("/friends/:userId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId) || String(req.user._id) === req.params.userId) return res.status(400).json({ success: false, message: "Choose another developer." });
    const target = await DeveloperProfile.findOne({ userId: req.params.userId, discoverable: true }).select("_id").lean();
    if (!target) return res.status(404).json({ success: false, message: "This developer is not available for connection requests." });
    let connection = await DeveloperFriend.findOne({ $or: [{ requester: req.user._id, recipient: req.params.userId }, { requester: req.params.userId, recipient: req.user._id }] });
    if (!connection) connection = await DeveloperFriend.create({ requester: req.user._id, recipient: req.params.userId, status: "pending" });
    else if (connection.status === "declined" && String(connection.requester) === String(req.user._id)) { connection.status = "pending"; await connection.save(); }
    res.status(connection.isNew ? 201 : 200).json({ success: true, connection });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ success: false, message: "A connection request already exists." }); next(error); }
});

router.patch("/friends/:userId", async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!mongoose.isValidObjectId(req.params.userId) || !["accepted", "declined"].includes(status)) return res.status(400).json({ success: false, message: "Choose accept or decline." });
    const connection = await DeveloperFriend.findOneAndUpdate({ requester: req.params.userId, recipient: req.user._id, status: "pending" }, { $set: { status } }, { new: true });
    if (!connection) return res.status(404).json({ success: false, message: "Pending request not found." });
    res.json({ success: true, connection });
  } catch (error) { next(error); }
});

router.get("/rooms/:room/messages", async (req, res, next) => {
  try {
    const room = req.params.room;
    if (room !== "community" && !/^dm:[a-f\d]{24}:[a-f\d]{24}$/i.test(room)) return res.status(400).json({ success: false, message: "Invalid chat room." });
    if (room.startsWith("dm:")) {
      const [, left, right] = room.split(":");
      if (![left, right].includes(String(req.user._id))) return res.status(403).json({ success: false, message: "This is not your conversation." });
      const pair = pairIds(left, right);
      const connection = await DeveloperFriend.findOne({ requester: { $in: pair }, recipient: { $in: pair }, status: "accepted" }).lean();
      if (!connection || !pair.includes(String(connection.requester)) || !pair.includes(String(connection.recipient))) return res.status(403).json({ success: false, message: "Connect before messaging privately." });
    }
    const messages = await DeveloperMessage.find({ room }).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, messages: messages.reverse() });
  } catch (error) { next(error); }
});

router.get("/rooms/:room", async (req, res, next) => {
  try {
    const room = req.params.room;
    if (room !== "community" && !/^dm:[a-f\d]{24}:[a-f\d]{24}$/i.test(room)) return res.status(400).json({ success: false, message: "Invalid chat room." });
    if (room.startsWith("dm:")) {
      const [, left, right] = room.split(":");
      if (![left, right].includes(String(req.user._id))) return res.status(403).json({ success: false, message: "This is not your conversation." });
      const pair = pairIds(left, right);
      const connection = await DeveloperFriend.findOne({ requester: { $in: pair }, recipient: { $in: pair }, status: "accepted" }).lean();
      if (!connection || !pair.includes(String(connection.requester)) || !pair.includes(String(connection.recipient))) return res.status(403).json({ success: false, message: "Connect before messaging privately." });
    }
    res.json({ success: true, room });
  } catch (error) { next(error); }
});

module.exports = router;
module.exports.directRoom = directRoom;
