const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const { protect, adminOnly } = require("../middleware/auth");
const Device = require("../models/DeviceIntelligenceDevice");
const Pairing = require("../models/DeviceIntelligencePairing");
const Audit = require("../models/DeviceIntelligenceAudit");
const Action = require("../models/DeviceIntelligenceAction");

const router = express.Router();
const CAPABILITIES = new Set(["notifications", "clipboard", "camera", "microphone", "files", "screen_share", "location", "device_info", "app_integrations"]);
const hash = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const online = (device) => device.state === "paired" && device.lastSeenAt && Date.now() - new Date(device.lastSeenAt).getTime() < 45_000;
const deviceView = (device) => ({
  id: String(device._id), deviceName: device.deviceName, platform: device.platform, appVersion: device.appVersion,
  state: device.state, online: Boolean(online(device)), lastSeenAt: device.lastSeenAt, batteryPercent: device.batteryPercent,
  isCharging: device.isCharging, capabilities: device.capabilities, pairedAt: device.pairedAt, revokedAt: device.revokedAt,
});
const safeAudit = async (ownerId, deviceId, actor, action, capability = "", details = {}) => Audit.create({ ownerId, deviceId, actor, action, capability, details });
const ownDevice = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.deviceId)) { res.status(400).json({ success: false, message: "Invalid device ID" }); return null; }
  const device = await Device.findOne({ _id: req.params.deviceId, ownerId: req.user._id, state: "paired" });
  if (!device) res.status(404).json({ success: false, message: "Paired device not found" });
  return device;
};

// Admin dashboard and pairing management.
router.get("/admin/overview", protect, adminOnly, async (req, res, next) => {
  try {
    const [devices, audit] = await Promise.all([
      Device.find({ ownerId: req.user._id }).sort({ pairedAt: -1 }).limit(50).lean(),
      Audit.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).limit(50).populate("deviceId", "deviceName").lean(),
    ]);
    res.json({ success: true, devices: devices.map(deviceView), audit });
  } catch (error) { next(error); }
});

router.post("/admin/pairings", protect, adminOnly, async (req, res, next) => {
  try {
    const count = await Device.countDocuments({ ownerId: req.user._id, state: "paired" });
    if (count >= 10) return res.status(409).json({ success: false, message: "This account has reached the 10-device limit. Revoke a device before pairing another." });
    const code = crypto.randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + 5 * 60_000);
    await Pairing.create({ ownerId: req.user._id, codeHash: hash(code), expiresAt });
    await safeAudit(req.user._id, null, "admin", "pairing.created", "", { expiresAt });
    res.status(201).json({ success: true, code, expiresAt });
  } catch (error) { next(error); }
});

router.post("/pair/claim", async (req, res, next) => {
  try {
    const code = String(req.body?.code || "");
    const deviceName = String(req.body?.deviceName || "").trim().slice(0, 80);
    const platform = String(req.body?.platform || "android");
    if (!/^[A-Za-z0-9_-]{32,80}$/.test(code) || !deviceName || !["android", "ios", "web"].includes(platform))
      return res.status(400).json({ success: false, message: "A valid pairing code, device name and supported platform are required" });
    const pairing = await Pairing.findOneAndUpdate({ codeHash: hash(code), claimedAt: null, expiresAt: { $gt: new Date() } }, { $set: { claimedAt: new Date() } }, { new: true });
    if (!pairing) return res.status(410).json({ success: false, message: "Pairing code is expired or has already been used" });
    const rawToken = `sl_device_${crypto.randomBytes(32).toString("base64url")}`;
    const device = await Device.create({ ownerId: pairing.ownerId, deviceName, platform, appVersion: String(req.body?.appVersion || "").slice(0, 32), credentialHash: hash(rawToken), lastSeenAt: new Date() });
    pairing.deviceId = device._id;
    await pairing.save();
    await safeAudit(pairing.ownerId, device._id, "device", "device.paired", "", { platform });
    res.status(201).json({ success: true, device: deviceView(device), deviceToken: rawToken, message: "Save this device token securely. It will not be shown again." });
  } catch (error) { next(error); }
});

// Device credentials are scoped to exactly one paired device. Never accept an admin JWT as a device credential.
const deviceAuth = async (req, res, next) => {
  try {
    const bearer = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : "";
    if (!bearer.startsWith("sl_device_") || bearer.length > 160) return res.status(401).json({ success: false, message: "Device authentication required" });
    const device = await Device.findOne({ credentialHash: hash(bearer), state: "paired" });
    if (!device) return res.status(401).json({ success: false, message: "Device credential is invalid or revoked" });
    req.device = device;
    next();
  } catch (error) { next(error); }
};

router.post("/device/heartbeat", deviceAuth, async (req, res, next) => {
  try {
    const batteryPercent = req.body?.batteryPercent;
    if (batteryPercent !== undefined && (!Number.isInteger(batteryPercent) || batteryPercent < 0 || batteryPercent > 100)) return res.status(400).json({ success: false, message: "Battery must be an integer from 0 to 100" });
    const wasOffline = !online(req.device);
    if (batteryPercent !== undefined) req.device.batteryPercent = batteryPercent;
    if (typeof req.body?.isCharging === "boolean") req.device.isCharging = req.body.isCharging;
    req.device.lastSeenAt = new Date();
    await req.device.save();
    if (wasOffline) await safeAudit(req.device.ownerId, req.device._id, "device", "device.online");
    req.app.get("io")?.to(`device-owner:${req.device.ownerId}`).emit("device-intelligence:changed", { device: deviceView(req.device) });
    res.json({ success: true, device: deviceView(req.device) });
  } catch (error) { next(error); }
});

router.put("/device/consents", deviceAuth, async (req, res, next) => {
  try {
    const decisions = req.body?.decisions;
    if (!Array.isArray(decisions) || decisions.length > CAPABILITIES.size) return res.status(400).json({ success: false, message: "Submit a valid capability decision list" });
    const seen = new Set();
    for (const item of decisions) {
      if (!CAPABILITIES.has(item?.key) || seen.has(item.key) || !["granted", "denied", "revoked", "unsupported", "not-requested"].includes(item.status)) return res.status(400).json({ success: false, message: "Invalid or duplicate capability decision" });
      seen.add(item.key);
    }
    const now = new Date();
    for (const item of decisions) {
      const existing = req.device.capabilities.find((capability) => capability.key === item.key);
      const capability = { key: item.key, status: item.status, grantedAt: item.status === "granted" ? (existing?.grantedAt || now) : null, updatedAt: now };
      if (existing) Object.assign(existing, capability); else req.device.capabilities.push(capability);
      await safeAudit(req.device.ownerId, req.device._id, "device", `permission.${item.status}`, item.key);
    }
    req.device.lastSeenAt = now;
    await req.device.save();
    req.app.get("io")?.to(`device-owner:${req.device.ownerId}`).emit("device-intelligence:changed", { device: deviceView(req.device) });
    res.json({ success: true, capabilities: req.device.capabilities });
  } catch (error) { next(error); }
});

router.post("/device/actions/:actionId/decision", deviceAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.actionId)) return res.status(400).json({ success: false, message: "Invalid action ID" });
    const decision = String(req.body?.decision || "");
    if (!["approved", "denied", "completed", "failed"].includes(decision)) return res.status(400).json({ success: false, message: "Invalid action decision" });
    const action = await Action.findOne({ _id: req.params.actionId, deviceId: req.device._id, status: { $in: ["awaiting_user", "approved"] }, expiresAt: { $gt: new Date() } });
    if (!action) return res.status(404).json({ success: false, message: "Pending device action not found" });
    action.status = decision;
    action.result = String(req.body?.result || "").slice(0, 500);
    if (["completed", "failed"].includes(decision)) action.completedAt = new Date();
    await action.save();
    await safeAudit(req.device.ownerId, req.device._id, "device", `action.${decision}`, "", { actionId: String(action._id), kind: action.kind });
    req.app.get("io")?.to(`device-owner:${req.device.ownerId}`).emit("device-intelligence:action", { action });
    res.json({ success: true, action });
  } catch (error) { next(error); }
});

// Admin actions are proposals: the companion app must show the exact action and get a fresh on-device approval.
router.post("/admin/devices/:deviceId/actions", protect, adminOnly, async (req, res, next) => {
  try {
    const device = await ownDevice(req, res);
    if (!device) return;
    const kind = String(req.body?.kind || "");
    if (!["open_url", "request_status"].includes(kind)) return res.status(400).json({ success: false, message: "Unsupported action" });
    if (!online(device)) return res.status(409).json({ success: false, message: "This device is offline" });
    const payload = {};
    if (kind === "open_url") {
      const value = String(req.body?.url || "");
      let url;
      try { url = new URL(value); } catch { return res.status(400).json({ success: false, message: "Enter a valid HTTPS link" }); }
      if (url.protocol !== "https:") return res.status(400).json({ success: false, message: "Only HTTPS links can be sent to a device" });
      payload.url = url.toString();
    }
    const action = await Action.create({ ownerId: req.user._id, deviceId: device._id, kind, payload, status: "awaiting_user", expiresAt: new Date(Date.now() + 2 * 60_000) });
    await safeAudit(req.user._id, device._id, "admin", "action.proposed", "", { actionId: String(action._id), kind });
    req.app.get("io")?.to(`device:${device._id}`).emit("device-intelligence:action-proposed", { id: String(action._id), kind, payload, expiresAt: action.expiresAt });
    res.status(202).json({ success: true, action: { id: String(action._id), kind, status: action.status, expiresAt: action.expiresAt }, message: "Sent to the companion app for on-device approval." });
  } catch (error) { next(error); }
});

router.get("/admin/devices/:deviceId/actions", protect, adminOnly, async (req, res, next) => {
  try {
    const device = await ownDevice(req, res);
    if (!device) return;
    const actions = await Action.find({ ownerId: req.user._id, deviceId: device._id }).sort({ createdAt: -1 }).limit(30).lean();
    res.json({ success: true, actions });
  } catch (error) { next(error); }
});

router.patch("/admin/devices/:deviceId/capabilities/:capability/revoke", protect, adminOnly, async (req, res, next) => {
  try {
    const device = await ownDevice(req, res);
    if (!device) return;
    const key = String(req.params.capability || "");
    if (!CAPABILITIES.has(key)) return res.status(400).json({ success: false, message: "Unknown capability" });
    const item = device.capabilities.find((capability) => capability.key === key);
    if (item) { item.status = "revoked"; item.updatedAt = new Date(); item.grantedAt = null; }
    await device.save();
    await safeAudit(req.user._id, device._id, "admin", "permission.revocation_requested", key);
    req.app.get("io")?.to(`device:${device._id}`).emit("device-intelligence:permission-revocation", { capability: key });
    res.json({ success: true, device: deviceView(device), message: "Revocation request sent. Android may still require the user to switch the permission off in system settings." });
  } catch (error) { next(error); }
});

router.delete("/admin/devices/:deviceId", protect, adminOnly, async (req, res, next) => {
  try {
    const device = await ownDevice(req, res);
    if (!device) return;
    device.state = "revoked";
    device.revokedAt = new Date();
    device.credentialHash = `revoked_${crypto.randomBytes(24).toString("hex")}`;
    await device.save();
    await safeAudit(req.user._id, device._id, "admin", "device.disconnected");
    req.app.get("io")?.to(`device:${device._id}`).emit("device-intelligence:disconnect", { reason: "Disconnected by Savitri Livings administrator" });
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = { router, deviceAuth, hash, deviceView };
