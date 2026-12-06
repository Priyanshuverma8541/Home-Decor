const express    = require("express");
const http       = require("http");
const { Server } = require("socket.io");
const cors       = require("cors");
const dotenv     = require("dotenv");
const path       = require("path");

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

console.log("✅ CORS origins:", ALLOWED);

const corsOptions = {
  origin: async (origin, cb) => {
    if (!origin) return cb(null, true);
    const clean = origin.trim().replace(/\/$/, "");
    if (ALLOWED.includes(clean)) return cb(null, true);
    try {
      const host = new URL(clean).host.toLowerCase();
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
app.use("/api/orders",    require("./routes/orders"));
app.use("/api/leads",     require("./routes/leads"));
app.use("/api/users",     require("./routes/users"));
app.use("/api/campaigns", require("./routes/campaigns"));
app.use("/api/settings",  require("./routes/settings"));
app.use("/api/site-config", require("./routes/siteConfig"));
app.use("/api/site-pages", require("./routes/sitePages"));
app.use("/api/privacy",   require("./routes/privacy"));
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
app.use("/api/entertainment", require("./routes/entertainment"));
app.use("/api/arcade", require("./routes/arcade"));
app.use("/api/arcade", require("./routes/modiDash"));
app.use("/api/my-crm", require("./routes/personalCRM"));
app.use("/api/reels", require("./routes/reels"));
app.use("/api/pages",      require("./routes/pages"));
app.use("/api/buildhub", require("./modules/buildhub/routes"));
app.use("/api/savinexa",   require("./modules/savinexa/routes"));
app.use("/api/tenants", require("./routes/tenants"));
app.use("/api/checklists", require("./routes/checklists"));
app.use("/api/livings-ai", require("./routes/livingsAI"));
app.use("/api/site-information", require("./routes/siteInformation"));
app.use("/api/growth-livings", require("./modules/growthLivings/routes"));
app.use("/api/explorer/admin/hr", require("./routes/explorerHR"));
app.use("/api/career-growth", require("./routes/careerGrowth"));
app.use("/api/skillup", require("./routes/skillUp"));
app.use("/api/earn", require("./routes/earn"));
app.use("/api/wallet", require("./routes/wallet"));
app.use("/api/portfolio-builder", require("./modules/portfolioBuilder/routes"));
app.use("/api/modules", require("./routes/modules"));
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

io.on("connection", (socket) => {
  console.log("🔌 Socket connected:", socket.id);
  socket.on("joinRoom", (roomId) => { socket.join(String(roomId)); console.log(`👤 ${socket.id} → room ${roomId}`); });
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
