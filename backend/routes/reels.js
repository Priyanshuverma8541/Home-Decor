const express = require("express");
const axios = require("axios");
const { protect, adminOnly, optionalProtect } = require("../middleware/auth");
const Reel = require("../models/Reel");

const router = express.Router();
const submissionWindow = new Map();
const getEmbed = (url) => {
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error("Enter a valid public video URL."); }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "instagram.com" && /^\/(reel|reels|p)\/[A-Za-z0-9_-]+\/?$/.test(parsed.pathname)) return { platform: "instagram", embedUrl: `https://www.instagram.com${parsed.pathname.replace(/\/$/, "")}/embed/` };
  if (["youtube.com", "m.youtube.com", "youtu.be"].includes(host)) {
    const id = host === "youtu.be" ? parsed.pathname.slice(1) : parsed.pathname.match(/^\/(?:shorts|watch)\/([^/]+)/)?.[1] || parsed.searchParams.get("v");
    if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) return { platform: "youtube", embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${id}&enablejsapi=1&origin=${encodeURIComponent(process.env.CLIENT_URL || "https://savitrilivings.com")}` };
  }
  if (["tiktok.com", "vm.tiktok.com"].includes(host) && /^\/@[\w.-]+\/video\/\d+\/?$/.test(parsed.pathname)) return { platform: "tiktok", embedUrl: `https://www.tiktok.com${parsed.pathname.replace(/\/$/, "")}/embed` };
  if (["facebook.com", "m.facebook.com", "fb.watch"].includes(host) && /\/(?:reel|watch|videos)\//.test(parsed.pathname)) return { platform: "facebook", embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(parsed.toString())}&show_text=false` };
  throw new Error("Supported links: public Instagram Reels, YouTube Shorts, TikTok videos, and Facebook Reels.");
};

async function enrich(reel) {
  const item = { id: String(reel._id), url: reel.url, platform: reel.platform, ...getEmbed(reel.url), createdAt: reel.createdAt };
  if (reel.platform === "instagram") {
    const token = process.env.META_OEMBED_TOKEN;
    if (!token) return { ...item, unavailable: true, message: "Instagram embedding is not configured yet." };
    try {
      const graphVersion = process.env.META_GRAPH_API_VERSION || "v23.0";
      const { data } = await axios.get(`https://graph.facebook.com/${graphVersion}/instagram_oembed`, { params: { url: reel.url, access_token: token, omitscript: true }, timeout: 9000 });
      return { ...item, unavailable: false, authorName: data.author_name || "Instagram creator", authorImage: data.thumbnail_url || "", caption: data.title || "" };
    } catch (error) {
      const status = error.response?.status;
      return { ...item, unavailable: true, message: status === 404 ? "This Reel is unavailable or no longer public." : "This Reel could not be embedded." };
    }
  }
  return item;
}

router.get("/", async (_req, res) => {
  try {
    const reels = await Reel.find({ status: "approved" }).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, reels: await Promise.all(reels.map(enrich)) });
  } catch { res.status(500).json({ success: false, message: "Unable to load Reels." }); }
});

router.get("/pending", protect, adminOnly, async (_req, res) => {
  try { const pending = await Reel.find({ status: "pending" }).sort({ createdAt: -1 }).limit(100).lean(); res.json({ success: true, reels: pending }); }
  catch { res.status(500).json({ success: false, message: "Unable to load review queue." }); }
});

router.post("/", optionalProtect, async (req, res) => {
  try {
    const url = String(req.body.url || "").trim();
    const { platform } = getEmbed(url);
    const admin = req.user?.role === "admin";
    const existing = await Reel.findOne({ url });
    if (existing && !admin) return res.status(200).json({ success: true, status: existing.status });
    if (!admin) {
      const key = req.ip;
      const now = Date.now();
      const previous = submissionWindow.get(key) || [];
      const recent = previous.filter((time) => now - time < 60 * 60 * 1000);
      if (recent.length >= 6) return res.status(429).json({ success: false, message: "You’ve reached the hourly submission limit. Try again later." });
      submissionWindow.set(key, [...recent, now]);
    }
    const status = admin ? "approved" : "pending";
    const reel = await Reel.findOneAndUpdate({ url }, { $set: { platform, status, ...(req.user?._id ? { addedBy: req.user._id } : {}) } }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
    res.status(201).json({ success: true, status: reel.status, ...(admin ? { reel: await enrich(reel) } : {}) });
  } catch (error) { res.status(400).json({ success: false, message: error.message || "Unable to add Reel." }); }
});

router.patch("/:id/approve", protect, adminOnly, async (req, res) => {
  try { const reel = await Reel.findByIdAndUpdate(req.params.id, { status: "approved" }, { new: true, runValidators: true }); if (!reel) return res.status(404).json({ success: false, message: "Submission not found." }); res.json({ success: true, reel: await enrich(reel) }); }
  catch { res.status(400).json({ success: false, message: "Unable to approve this video." }); }
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try { await Reel.findByIdAndDelete(req.params.id); res.json({ success: true }); }
  catch { res.status(400).json({ success: false, message: "Unable to remove Reel." }); }
});

module.exports = router;
