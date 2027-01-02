const express    = require("express");
const http       = require("http");
const { Server } = require("socket.io");
const cors       = require("cors");
const dotenv     = require("dotenv");
const path       = require("path");
const mongoose   = require("mongoose");

dotenv.config();

const connectDB  = require("./config/db");
const pushNotificationsRouter = require("./routes/pushNotifications");
const PlatformApplication = require("./platform/models/Application");
const Tenant = require("./models/Tenant");
const app        = express();
const server     = http.createServer(app);
const PORT       = process.env.PORT || 8081;

// ── CORS ─────────────────────────────────────────────────────────────────────
const ALLOWED = [
  "https://home-decor-n2z6.vercel.app/",
  "https://home-decor-inky.vercel.app/",
  "https://savitrilivings.vercel.app",
  "https://online-delivery-wxjr.vercel.app/",
  "https://thikana-marketplace.vercel.app/",
  // Maa Vindhwashni production apps. Keep these exact-origin entries so the
  // admin can bootstrap its tenant before its domain is registered in MongoDB.
  "https://admin-mauve-three-74.vercel.app",
  "https://maa-vindhwashni-jewellery.vercel.app",
  "http://localhost:5175",
  "http://localhost:5176",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5177",
  "http://localhost:5178",
  "http://localhost:5179",
  "http://localhost:5181",
  process.env.ADMIN_URL,
  process.env.CLIENT_URL,
  process.env.SAVINEXA_URL,
  process.env.KOLKATA_COMMERCE_URL,
  process.env.MAA_ADMIN_URL,
  process.env.MAA_CLIENT_URL,
  process.env.PORTFOLIO_BUILDER_URL,
  process.env.PRIYANSHU_PORTFOLIO_URL,
  ...(process.env.GROWTH_ALLOWED_ORIGINS || "").split(","),
].filter(Boolean).map(u => u.trim().replace(/\/$/, ""));

// Allow deployments of these two Savitri-owned Vercel projects. Preview URLs
// receive a new deployment hash on each build, so exact-origin entries alone
// would break CORS after every redeploy. Keep the project and team suffixes
// exact to avoid allowing arbitrary *.vercel.app sites.
const TRUSTED_VERCEL_PREVIEW_HOSTS = [
  /^home-decor-[a-z0-9]+-priyanshuverma8541s-projects\.vercel\.app$/i,
  /^trust-them-[a-z0-9]+-priyanshuverma8541s-projects\.vercel\.app$/i,
];

console.log("✅ CORS origins:", ALLOWED);

const corsOptions = {
  origin: async (origin, cb) => {
    if (!origin) return cb(null, true);
    const clean = origin.trim().replace(/\/$/, "");
    if (ALLOWED.includes(clean)) return cb(null, true);
    try {
      const parsedOrigin = new URL(clean);
      const host = parsedOrigin.host.toLowerCase();
      const hostname = parsedOrigin.hostname.toLowerCase();
      if (parsedOrigin.protocol === "https:" && TRUSTED_VERCEL_PREVIEW_HOSTS.some(pattern => pattern.test(hostname))) return cb(null, true);
      const registered = await PlatformApplication.exists({ status: "active", allowedDomains: host });
      const tenantDomain = await Tenant.exists({ status: "active", $or: [{ published: true, $or: [{ domain: host }, { aliases: host }] }, { adminDomain: host }] });
      if (registered || tenantDomain) return cb(null, true);
    } catch (_error) { /* reject malformed or unregistered origins below */ }
    console.warn("🚫 CORS blocked:", origin);
    cb(new Error(`CORS: ${origin} not allowed`));
  },
  credentials: true,
  methods: ["GET","POST","PUT","DELETE","OPTIONS","PATCH"],
  allowedHeaders: ["Content-Type","Authorization","X-Page-Preview","X-Privacy-Subject-Id","X-Savitri-Public-Key","X-Tenant-Session"],
  exposedHeaders: ["Content-Disposition"],
  optionsSuccessStatus: 200,
};

app.options("*", cors(corsOptions));
app.use(cors(corsOptions));

// GitHub signs the exact request bytes. Mount this route before express.json parses the body.
app.use("/api/modules/github/webhook", express.raw({ type: "application/json", limit: "1mb" }), require("./routes/moduleGithubWebhook"));

// ── BODY PARSERS ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ── HEALTH ────────────────────────────────────────────────────────────────────
app.get("/health", (req, res) => res.json({ status: "ok", brand: "Savitri Livings", allowedOrigins: ALLOWED }));

// ── ROUTES ────────────────────────────────────────────────────────────────────
app.use("/api/auth",      require("./routes/auth"));
app.use("/api/products",  require("./routes/products"));
app.use("/api/shops", require("./routes/shops").router);
app.use("/api/admin", require("./routes/shopAdmin"));
app.use("/api/orders",    require("./routes/orders"));
app.use("/api/leads",     require("./routes/leads"));
app.use("/api/users",     require("./routes/users"));
app.use("/api/campaigns", require("./routes/campaigns"));
app.use("/api/settings",  require("./routes/settings"));
app.use("/api/site-config", require("./routes/siteConfig"));
app.use("/api/site-pages", require("./routes/sitePages"));
app.use("/api/privacy",   require("./routes/privacy"));
app.use("/api/device-intelligence", require("./routes/deviceIntelligence").router);
app.use("/api/marketplace", require("./routes/marketplace"));
app.use("/api/thikana", require("./routes/thikana"));
app.use("/api/marketing", require("./routes/marketing"));
app.use("/api/ecosystem", require("./routes/ecosystem"));
app.use("/api/partner-businesses", require("./routes/partnerBusinesses"));
app.use("/api/push", pushNotificationsRouter);
app.use("/api/platform/v1/admin/applications", require("./platform/routes/adminApplications"));
app.use("/api/platform/v1", require("./platform/routes/v1"));
app.use("/api/audience", require("./routes/audience"));
app.use("/api/audience-experience", require("./routes/audienceExperience"));
app.use("/api/overview", require("./routes/overview"));
app.use("/api/website-operations", require("./routes/websiteOperations"));
app.use("/api/development-desk", require("./routes/developmentDesk"));
app.use("/api/intelligence", require("./routes/intelligence"));
app.use("/api/entertainment", require("./routes/entertainment"));
app.use("/api/arcade", require("./routes/arcade"));
app.use("/api/arcade", require("./routes/modiDash"));
app.use("/api/my-crm", require("./routes/personalCRM"));
app.use("/api/business-crm", require("./routes/businessCRM"));
app.use("/api/seo", require("./routes/seo"));
app.use("/api/reels", require("./routes/reels"));
app.use("/api/pages",      require("./routes/pages"));
app.use("/api/buildhub", require("./modules/buildhub/routes"));
app.use("/api/savinexa",   require("./modules/savinexa/routes"));
app.use("/api/tenants", require("./routes/tenants"));
app.use("/api/checklists", require("./routes/checklists"));
app.use("/api/livings-ai", require("./routes/livingsAI"));
app.use("/api/alia", require("./routes/aliaOperations"));
app.use("/api/livings-ai/learning", require("./routes/livingsAILearning"));
app.use("/api/site-information", require("./routes/siteInformation"));
app.use("/api/growth-livings", require("./modules/growthLivings/routes"));
app.use("/api/explorer/admin/hr", require("./routes/explorerHR"));
app.use("/api/career-growth", require("./routes/careerGrowth"));
app.use("/api/skillup", require("./routes/skillUp"));
app.use("/api/earn", require("./routes/earn"));
app.use("/api/wallet", require("./routes/wallet"));
app.use("/api/portfolio-builder", require("./modules/portfolioBuilder/routes"));
app.use("/api/archana-portfolio", require("./routes/archanaPortfolio"));
app.use("/api/modules", require("./routes/modules"));
app.use("/api/developer-community", require("./routes/developerCommunity"));
app.use("/api/media-downloader", require("./routes/mediaDownloader"));

// ── 404 & ERROR ───────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use((err, req, res, next) => {  // eslint-disable-line no-unused-vars
  console.error("❌", err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || "Internal server error" });
});

// ── SOCKET.IO ─────────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: ALLOWED, methods: ["GET","POST"], credentials: true },
});

io.use(async (socket, next) => {
  try {
    const deviceToken = socket.handshake.auth?.deviceToken;
    if (deviceToken) {
      const Device = require("./models/DeviceIntelligenceDevice");
      const { hash } = require("./routes/deviceIntelligence");
      const device = await Device.findOne({ credentialHash: hash(String(deviceToken)), state: "paired" }).select("ownerId deviceName state").lean();
      if (device) socket.data.device = device;
      else return next(new Error("Invalid or revoked device credential"));
      return next();
    }
    const token = socket.handshake.auth?.token;
    if (token) {
      const jwt = require("jsonwebtoken");
      const User = require("./models/User");
      const decoded = jwt.verify(String(token), process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("fullName email role isActive adminPermissions").lean();
      if (user && user.isActive !== false) socket.data.developerUser = user;
    }
  } catch (_error) { /* Existing guest sockets remain available; developer events require auth. */ }
  next();
});

io.on("connection", (socket) => {
  console.log("🔌 Socket connected:", socket.id);
  if (socket.data.device) {
    const device = socket.data.device;
    socket.join(`device:${device._id}`);
    socket.join(`device-owner:${device.ownerId}`);
    const Device = require("./models/DeviceIntelligenceDevice");
    const Audit = require("./models/DeviceIntelligenceAudit");
    Device.findByIdAndUpdate(device._id, { $set: { lastSeenAt: new Date() } }).catch(() => {});
    Audit.create({ ownerId: device.ownerId, deviceId: device._id, actor: "device", action: "device.online" }).catch(() => {});
    socket.on("device-intelligence:heartbeat", async (body = {}, acknowledge = () => {}) => {
      try {
        if (body.batteryPercent !== undefined && (!Number.isInteger(body.batteryPercent) || body.batteryPercent < 0 || body.batteryPercent > 100)) return acknowledge({ success: false, message: "Invalid battery value" });
        const fields = { lastSeenAt: new Date() };
        if (body.batteryPercent !== undefined) fields.batteryPercent = body.batteryPercent;
        if (typeof body.isCharging === "boolean") fields.isCharging = body.isCharging;
        const updated = await Device.findByIdAndUpdate(device._id, { $set: fields }, { new: true });
        const { deviceView } = require("./routes/deviceIntelligence");
        const snapshot = deviceView(updated);
        io.to(`device-owner:${device.ownerId}`).emit("device-intelligence:changed", { device: snapshot });
        acknowledge({ success: true, device: snapshot });
      } catch (_error) { acknowledge({ success: false, message: "Heartbeat could not be saved" }); }
    });
    socket.on("device-intelligence:consents", async (decisions = [], acknowledge = () => {}) => {
      try {
        const allowed = new Set(["notifications", "clipboard", "camera", "microphone", "files", "screen_share", "location", "device_info", "app_integrations"]);
        if (!Array.isArray(decisions) || decisions.length > allowed.size || decisions.some((item) => !allowed.has(item?.key) || !["granted", "denied", "revoked", "unsupported", "not-requested"].includes(item.status))) return acknowledge({ success: false, message: "Invalid permission status list" });
        const record = await Device.findById(device._id);
        const now = new Date();
        for (const item of decisions) {
          const found = record.capabilities.find((capability) => capability.key === item.key);
          const value = { key: item.key, status: item.status, grantedAt: item.status === "granted" ? (found?.grantedAt || now) : null, updatedAt: now };
          if (found) Object.assign(found, value); else record.capabilities.push(value);
          await Audit.create({ ownerId: device.ownerId, deviceId: device._id, actor: "device", action: `permission.${item.status}`, capability: item.key });
        }
        record.lastSeenAt = now;
        await record.save();
        const { deviceView } = require("./routes/deviceIntelligence");
        io.to(`device-owner:${device.ownerId}`).emit("device-intelligence:changed", { device: deviceView(record) });
        acknowledge({ success: true });
      } catch (_error) { acknowledge({ success: false, message: "Permission statuses could not be saved" }); }
    });
    socket.on("device-intelligence:action-decision", async ({ actionId, decision, result = "" } = {}, acknowledge = () => {}) => {
      try {
        if (!mongoose.isValidObjectId(actionId) || !["approved", "denied", "completed", "failed"].includes(decision)) return acknowledge({ success: false, message: "Invalid action response" });
        const Action = require("./models/DeviceIntelligenceAction");
        const action = await Action.findOne({ _id: actionId, deviceId: device._id, expiresAt: { $gt: new Date() }, status: { $in: ["awaiting_user", "approved"] } });
        if (!action) return acknowledge({ success: false, message: "Action expired or no longer pending" });
        action.status = decision;
        action.result = String(result).slice(0, 500);
        if (["completed", "failed"].includes(decision)) action.completedAt = new Date();
        await action.save();
        await Audit.create({ ownerId: device.ownerId, deviceId: device._id, actor: "device", action: `action.${decision}`, details: { actionId: String(action._id), kind: action.kind } });
        io.to(`device-owner:${device.ownerId}`).emit("device-intelligence:action", { action });
        acknowledge({ success: true });
      } catch (_error) { acknowledge({ success: false, message: "Action response could not be saved" }); }
    });
  }
  socket.on("device-intelligence:admin:join", (acknowledge = () => {}) => {
    const user = socket.data.developerUser;
    if (!user || user.isActive === false || (user.role !== "admin" && !(user.role === "developer" && user.adminPermissions?.includes("platform")))) return acknowledge({ success: false });
    socket.join(`device-owner:${user._id}`);
    acknowledge({ success: true });
  });
  socket.on("joinRoom", (roomId) => { socket.join(String(roomId)); console.log(`👤 ${socket.id} → room ${roomId}`); });
  socket.on("developer:join", async (room, acknowledge = () => {}) => {
    try {
      const user = socket.data.developerUser;
      if (!user) return acknowledge({ success: false, message: "Sign in to join developer chat." });
      const value = String(room || "");
      if (value !== "community" && !/^dm:[a-f\d]{24}:[a-f\d]{24}$/i.test(value)) return acknowledge({ success: false, message: "Invalid chat room." });
      if (value.startsWith("dm:")) {
        const [, left, right] = value.split(":"); const id = String(user._id);
        if (![left, right].includes(id)) return acknowledge({ success: false, message: "This is not your conversation." });
        const DeveloperFriend = require("./models/DeveloperFriend");
        const pair = [left, right].sort();
        const relation = await DeveloperFriend.findOne({ requester: { $in: pair }, recipient: { $in: pair }, status: "accepted" }).lean();
        if (!relation || !pair.includes(String(relation.requester)) || !pair.includes(String(relation.recipient))) return acknowledge({ success: false, message: "Connect before messaging privately." });
      }
      if (socket.data.developerRoom) socket.leave(socket.data.developerRoom);
      socket.data.developerRoom = value;
      socket.join(value);
      acknowledge({ success: true, room: value });
      const participants = await io.in(value).fetchSockets();
      io.to(value).emit("developer:presence", { online: new Set(participants.map((participant) => String(participant.data.developerUser?._id || "")).filter(Boolean)).size });
    } catch (_error) { acknowledge({ success: false, message: "Could not join developer chat." }); }
  });
  socket.on("developer:message", async (body, acknowledge = () => {}) => {
    try {
      const user = socket.data.developerUser; const room = socket.data.developerRoom;
      const message = String(body || "").trim().slice(0, 1200);
      if (!user || !room) return acknowledge({ success: false, message: "Join a developer chat before sending a message." });
      if (!message) return acknowledge({ success: false, message: "Type a message first." });
      const now = Date.now(); const recent = (socket.data.developerMessageTimes || []).filter((time) => now - time < 60_000);
      if (recent.length >= 30) return acknowledge({ success: false, message: "You’re sending messages quickly. Wait a moment and try again." });
      recent.push(now); socket.data.developerMessageTimes = recent;
      const DeveloperMessage = require("./models/DeveloperMessage");
      const DeveloperProfile = require("./models/DeveloperProfile");
      const profile = await DeveloperProfile.findOne({ userId: user._id }).select("headline").lean();
      const saved = await DeveloperMessage.create({ room, sender: user._id, senderName: user.fullName, senderHeadline: profile?.headline || "Developer", body: message });
      const result = { _id: String(saved._id), room, senderId: String(user._id), senderName: saved.senderName, senderHeadline: saved.senderHeadline, body: saved.body, createdAt: saved.createdAt };
      io.to(room).emit("developer:message", result);
      acknowledge({ success: true, message: result });
    } catch (_error) { acknowledge({ success: false, message: "Message could not be sent." }); }
  });
  socket.on("audience:admin:join", async (token, acknowledge = () => {}) => {
    try {
      const jwt = require("jsonwebtoken");
      const AdminUser = require("./models/User");
      const decoded = jwt.verify(String(token || ""), process.env.JWT_SECRET);
      const admin = await AdminUser.findById(decoded.id).select("role isActive").lean();
      if (!admin || admin.role !== "admin" || admin.isActive === false) return acknowledge({ success: false });
      socket.join("admin:audience");
      const AudienceSession = require("./models/AudienceSession");
      const cutoff = new Date(Date.now() - 90 * 1000);
      const sessions = await AudienceSession.find({ lastSeen: { $gte: cutoff }, expiresAt: { $gt: new Date() } }).sort({ lastSeen: -1 }).populate("userId", "fullName city").lean();
      acknowledge({ success: true, sessions: sessions.map((s) => ({ visitorId: s.visitorId, name: s.userId?.fullName || "Anonymous visitor", authenticated: Boolean(s.userId), page: s.page, activity: s.activity, city: s.userId ? (s.city || "Location not provided") : "Location not collected", startedAt: s.startedAt, lastSeen: s.lastSeen, secondsOnSite: Math.max(0, Math.floor((Date.now() - new Date(s.startedAt).getTime()) / 1000)) })) });
    } catch (_error) { acknowledge({ success: false }); }
  });
  socket.on("disconnect", () => console.log("🔌 Disconnected:", socket.id));
});

app.set("io", io);

// ── START ─────────────────────────────────────────────────────────────────────
(async () => {
  await connectDB();
  await require("./scripts/ensureBusinessTenants")();
  try {
    const careerDirectory = await require("./scripts/ensureCareerDirectory")();
    if (careerDirectory.inserted) console.log(`📚 Career directory: added ${careerDirectory.inserted} source records`);
  } catch (error) {
    console.warn("⚠️ Career directory source import deferred:", error?.message || "database write failed");
  }
  pushNotificationsRouter.startScheduledCampaigns();
  server.listen(PORT, () => console.log(`🚀 Savitri Livings backend on port ${PORT}`));
})();

// ── GRACEFUL SHUTDOWN ─────────────────────────────────────────────────────────
const shutdown = async () => {
  const mongoose = require("mongoose");
  await mongoose.disconnect();
  server.close(() => process.exit(0));
};
process.on("SIGINT",  shutdown);
process.on("SIGTERM", shutdown);
process.on("uncaughtException",  (e) => console.error("⚠️ Uncaught:",  e));
process.on("unhandledRejection", (e) => console.error("⚠️ Unhandled:", e));
