const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ModiDashConfig = require("../models/ModiDashConfig");
const { protect, adminOnly } = require("../middleware/auth");
const { cloudinary } = require("../config/cloudinary");

const router = express.Router();
const events = ["bgm", "laneSwitch", "jump", "fastFall", "coin", "damage", "pursuer", "caught", "uiClick"];
const defaultAudio = { bgm: "/games/modi-dash/sounds/1.mp3", laneSwitch: "/games/modi-dash/sounds/2.mp3", jump: "/games/modi-dash/sounds/3.mp3", fastFall: "/games/modi-dash/sounds/4.mp3", coin: "/games/modi-dash/sounds/5.mp3", damage: "/games/modi-dash/sounds/6.mp3", pursuer: "/games/modi-dash/sounds/6.mp3", caught: "/games/modi-dash/sounds/7.mp3", uiClick: "/games/modi-dash/sounds/2.mp3" };
const defaultConfig = () => ({
  key: "modi-dash", title: "Modi Dash", tagline: "Dodge, dash and collect the Savitri treasure.",
  visual: { grass: "#35ed4c", road: "#f8fbfb", sky: "#7bc7e7", runner: "#d5b99b", pursuer: "#263248" },
  movement: { baseSpeed: 15, speedGrowth: 0.12, obstacleRate: 1, invincibilitySeconds: 2 },
  audio: defaultAudio,
});
const publicFields = "key title tagline visual movement audio updatedAt";
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => {
  const allowed = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/ogg", "audio/mp4", "audio/aac"];
  cb(allowed.includes(file.mimetype) ? null : new Error("Choose an MP3, WAV, OGG, M4A or AAC audio file."), allowed.includes(file.mimetype));
} });

router.get("/modi-dash", async (_req, res) => {
  try { const config = await ModiDashConfig.findOne({ key: "modi-dash" }).select(publicFields).lean(); res.json({ success: true, config: { ...defaultConfig(), ...(config || {}), audio: { ...defaultConfig().audio, ...(config?.audio || {}) } } }); }
  catch { res.status(500).json({ success: false, message: "Could not load Modi Dash settings." }); }
});

router.get("/admin/modi-dash", protect, adminOnly, async (_req, res) => {
  try { const config = await ModiDashConfig.findOne({ key: "modi-dash" }).select(publicFields).lean(); res.json({ success: true, config: { ...defaultConfig(), ...(config || {}), audio: { ...defaultConfig().audio, ...(config?.audio || {}) } } }); }
  catch { res.status(500).json({ success: false, message: "Could not load Modi Dash settings." }); }
});

router.put("/admin/modi-dash", protect, adminOnly, async (req, res) => {
  const body = req.body || {};
  const validColor = (color) => /^#[0-9a-f]{6}$/i.test(String(color || ""));
  const inRange = (n, min, max) => Number.isFinite(Number(n)) && Number(n) >= min && Number(n) <= max;
  const visual = body.visual || {};
  const movement = body.movement || {};
  if (!String(body.title || "").trim() || String(body.title).length > 60 || !String(body.tagline || "").trim() || String(body.tagline).length > 140 || ![visual.grass, visual.road, visual.sky, visual.runner, visual.pursuer].every(validColor) || !inRange(movement.baseSpeed, 8, 26) || !inRange(movement.speedGrowth, .01, .4) || !inRange(movement.obstacleRate, .6, 2) || !inRange(movement.invincibilitySeconds, 1, 5)) return res.status(400).json({ success: false, message: "Check the title, visual colors and runner settings." });
  try {
    const config = await ModiDashConfig.findOneAndUpdate({ key: "modi-dash" }, { $set: { title: String(body.title).trim().slice(0, 60), tagline: String(body.tagline).trim().slice(0, 140), visual, movement, updatedBy: req.user._id }, $setOnInsert: { key: "modi-dash" } }, { new: true, upsert: true, runValidators: true }).select(publicFields);
    res.json({ success: true, config: { ...defaultConfig(), ...config.toObject(), audio: { ...defaultConfig().audio, ...config.audio.toObject() } } });
  } catch { res.status(500).json({ success: false, message: "Could not save Modi Dash settings." }); }
});

router.post("/admin/modi-dash/audio/:event", protect, adminOnly, upload.single("audio"), async (req, res) => {
  if (!events.includes(req.params.event)) return res.status(400).json({ success: false, message: "Unknown Modi Dash sound event." });
  if (!req.file) return res.status(400).json({ success: false, message: "Choose an audio file under 15 MB." });
  try {
    const ext = path.extname(req.file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "") || ".mp3";
    let url;
    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
      url = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ resource_type: "video", folder: "savitri-livings/arcade-audio/modi-dash", allowed_formats: ["mp3", "wav", "ogg", "m4a", "aac"], unique_filename: true }, (error, result) => error ? reject(error) : resolve(result.secure_url));
        stream.end(req.file.buffer);
      });
    } else {
      const dir = path.join(__dirname, "..", "public", "uploads", "arcade-audio");
      await fs.promises.mkdir(dir, { recursive: true });
      const filename = `modi-dash-${Date.now()}-${crypto.randomUUID()}${ext}`;
      await fs.promises.writeFile(path.join(dir, filename), req.file.buffer, { flag: "wx" });
      url = `/uploads/arcade-audio/${filename}`;
    }
    const config = await ModiDashConfig.findOneAndUpdate({ key: "modi-dash" }, { $set: { [`audio.${req.params.event}`]: url }, $setOnInsert: { key: "modi-dash" } }, { new: true, upsert: true, runValidators: true }).select(publicFields);
    res.status(201).json({ success: true, url, config });
  } catch (error) { console.error("Modi Dash audio upload failed:", error.message); res.status(500).json({ success: false, message: "Audio upload failed. Check media storage configuration." }); }
});

router.delete("/admin/modi-dash/audio/:event", protect, adminOnly, async (req, res) => {
  if (!events.includes(req.params.event)) return res.status(400).json({ success: false, message: "Unknown Modi Dash sound event." });
  try {
    const config = await ModiDashConfig.findOneAndUpdate({ key: "modi-dash" }, { $set: { [`audio.${req.params.event}`]: defaultAudio[req.params.event] }, $setOnInsert: { key: "modi-dash" } }, { new: true, upsert: true, runValidators: true }).select(publicFields);
    res.json({ success: true, config });
  } catch { res.status(500).json({ success: false, message: "Could not remove the sound." }); }
});

module.exports = router;
