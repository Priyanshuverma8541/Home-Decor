const express   = require("express");
const cors      = require("cors");
const dotenv    = require("dotenv");
const rateLimit = require("express-rate-limit");

dotenv.config();

const connectDB = require("./config/db");
const app = express();
const PORT = process.env.PORT || 8083;

const ALLOWED = [
  "http://localhost:5179","http://localhost:5180",
  "http://localhost:5173","http://localhost:5174",
  "http://localhost:5175","http://localhost:5176",
  "https://build-hub-odv6.vercel.app/login","http://localhost:5178",
  process.env.ADMIN_URL, process.env.CLIENT_URL,
].filter(Boolean).map(u => u.replace(/\/$/, ""));

console.log("✅ CORS allowed:", ALLOWED);

app.use(cors({
  origin: (origin, cb) => { if (!origin || ALLOWED.includes(origin.replace(/\/$/,""))) return cb(null, true); return cb(null, true); },
  credentials: true,
  methods: ["GET","POST","PUT","DELETE","OPTIONS","PATCH"],
  allowedHeaders: ["Content-Type","Authorization"],
}));

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Public form endpoints — light rate limit
const publicLimiter = rateLimit({
  windowMs: 60 * 1000, max: 30,
  message: { success:false, message:"Too many requests. Please try again in a minute." },
});

app.get("/health", (_req, res) => res.json({ status:"ok", brand:"BuildHub", uptime: process.uptime() }));

app.use("/api/auth",      require("./routes/auth"));
app.use("/api/projects",  require("./routes/projects"));
app.use("/api/orders",    publicLimiter, require("./routes/orders"));
app.use("/api/leads",     publicLimiter, require("./routes/leads"));
app.use("/api/settings",  require("./routes/settings"));

app.use((_req, res) => res.status(404).json({ success:false, message:"Route not found" }));
app.use((err, _req, res, _next) => {
  console.error("❌", err.stack || err.message);
  res.status(err.status || 500).json({ success:false, message: err.message || "Internal server error" });
});

(async () => {
  await connectDB();
  app.listen(PORT, () => console.log(`🚀 BuildHub backend on port ${PORT}`));
})();

process.on("uncaughtException",  (e) => console.error("⚠️ Uncaught:",  e));
process.on("unhandledRejection", (e) => console.error("⚠️ Unhandled:", e));
