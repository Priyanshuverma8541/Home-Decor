const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ArcadeConfig = require("../models/ArcadeConfig");
const { protect, adminOnly } = require("../middleware/auth");
const { cloudinary } = require("../config/cloudinary");

const router = express.Router();
const audioEvents = new Set(["punch", "impact", "knockout", "roundStart", "voice"]);
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowed = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/ogg", "audio/mp4", "audio/aac"];
    callback(allowed.includes(file.mimetype) ? null : new Error("Use an MP3, WAV, OGG, M4A or AAC sound file."), allowed.includes(file.mimetype));
  },
});
const defaults = () => ({ key: "sl-knockout", title: "SL Knockout", tagline: "Step into the Savitri Arcade ring.", status: "upcoming", visual: { primary: "#36234b", accent: "#f1844d", background: "#20162d" }, movement: { playerSpeed: 1, opponentSpeed: 1, punchCooldown: 650, roundSeconds: 60 }, audio: { punch: "", impact: "", knockout: "", roundStart: "", voice: "" } });
const publicFields = "title tagline status visual movement audio updatedAt";

router.get("/sl-knockout", async (_req, res) => {
  try { const config = await ArcadeConfig.findOne({ key: "sl-knockout" }).select(publicFields).lean(); res.json({ success: true, config: config || defaults() }); }
  catch { res.status(500).json({ success: false, message: "Could not load arcade settings." }); }
});

router.get("/admin/sl-knockout", protect, adminOnly, async (_req, res) => {
  try { const config = await ArcadeConfig.findOne({ key: "sl-knockout" }).select(publicFields).lean(); res.json({ success: true, config: config || defaults() }); }
  catch { res.status(500).json({ success: false, message: "Could not load arcade settings." }); }
});

router.put("/admin/sl-knockout", protect, adminOnly, async (req, res) => {
  const body = req.body || {};
  const title = String(body.title || "").trim().slice(0, 60);
  const tagline = String(body.tagline || "").trim().slice(0, 140);
  const hex = /^#[0-9a-f]{6}$/i;
  const num = (value, min, max) => Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max;
  if (!title || !tagline || ![body.visual?.primary, body.visual?.accent, body.visual?.background].every((color) => hex.test(color || "")) || !num(body.movement?.playerSpeed, 0.5, 2.5) || !num(body.movement?.opponentSpeed, 0.5, 2.5) || !num(body.movement?.punchCooldown, 200, 2000) || !num(body.movement?.roundSeconds, 20, 180)) {
    return res.status(400).json({ success: false, message: "Check the title, colors, and movement values." });
  }
  try {
    const config = await ArcadeConfig.findOneAndUpdate({ key: "sl-knockout" }, {
      $set: { title, tagline, status: body.status === "preview" ? "preview" : "upcoming", visual: body.visual, movement: body.movement, updatedBy: req.user._id },
      $setOnInsert: { key: "sl-knockout" },
    }, { new: true, upsert: true, runValidators: true }).select(publicFields);
    res.json({ success: true, config });
  } catch { res.status(500).json({ success: false, message: "Could not save arcade settings." }); }
});

router.post("/admin/sl-knockout/audio/:event", protect, adminOnly, audioUpload.single("audio"), async (req, res) => {
  if (!audioEvents.has(req.params.event)) return res.status(400).json({ success: false, message: "Unknown sound event." });
  if (!req.file) return res.status(400).json({ success: false, message: "Choose a sound file under 15 MB." });
  try {
    const ext = path.extname(req.file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "") || ".mp3";
    let url;
    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
      url = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ resource_type: "video", folder: "savitri-livings/arcade-audio", allowed_formats: ["mp3", "wav", "ogg", "m4a", "aac"], unique_filename: true }, (error, result) => error ? reject(error) : resolve(result.secure_url));
        stream.end(req.file.buffer);
      });
    } else {
      const directory = path.join(__dirname, "..", "public", "uploads", "arcade-audio");
      await fs.promises.mkdir(directory, { recursive: true });
      const filename = `${Date.now()}-${crypto.randomUUID()}${ext}`;
      await fs.promises.writeFile(path.join(directory, filename), req.file.buffer, { flag: "wx" });
      url = `/uploads/arcade-audio/${filename}`;
    }
    const config = await ArcadeConfig.findOneAndUpdate({ key: "sl-knockout" }, { $set: { [`audio.${req.params.event}`]: url }, $setOnInsert: { key: "sl-knockout" } }, { new: true, upsert: true, runValidators: true }).select(publicFields);
    res.status(201).json({ success: true, url, config });
  } catch (error) { console.error("Arcade audio upload failed:", error.message); res.status(500).json({ success: false, message: "Sound upload failed. Check media storage configuration." }); }
});

router.delete("/admin/sl-knockout/audio/:event", protect, adminOnly, async (req, res) => {
  if (!audioEvents.has(req.params.event)) return res.status(400).json({ success: false, message: "Unknown sound event." });
  try {
    const config = await ArcadeConfig.findOneAndUpdate({ key: "sl-knockout" }, { $set: { [`audio.${req.params.event}`]: "" }, $setOnInsert: { key: "sl-knockout" } }, { new: true, upsert: true, runValidators: true }).select(publicFields);
    res.json({ success: true, config });
  } catch { res.status(500).json({ success: false, message: "Could not remove the sound." }); }
});

module.exports = router;
