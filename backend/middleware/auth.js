// const jwt  = require("jsonwebtoken");
// const User = require("../models/User");

// exports.protect = async (req, res, next) => {
//   try {
//     const token = req.headers.authorization?.startsWith("Bearer ")
//       ? req.headers.authorization.split(" ")[1]
//       : null;
//     if (!token) return res.status(401).json({ success: false, message: "Not authenticated" });

//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     req.user = await User.findById(decoded.id).select("-password");
//     if (!req.user) return res.status(401).json({ success: false, message: "User not found" });
//     next();
//   } catch {
//     return res.status(401).json({ success: false, message: "Invalid token" });
//   }
// };

// exports.adminOnly = (req, res, next) => {
//   if (req.user?.role !== "admin")
//     return res.status(403).json({ success: false, message: "Admin access required" });
//   next();
// };

// exports.deliveryOrAdmin = (req, res, next) => {
//   if (!["admin", "delivery"].includes(req.user?.role))
//     return res.status(403).json({ success: false, message: "Not authorised" });
//   next();
// };

// exports.vendorOrAdmin = (req, res, next) => {
//   if (!["admin", "vendor"].includes(req.user?.role))
//     return res.status(403).json({ success: false, message: "Not authorised" });
//   next();
// };

const jwt  = require("jsonwebtoken");
const User = require("../models/User");

exports.protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null;
    if (!token) return res.status(401).json({ success: false, message: "Not authenticated" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
    if (!req.user) return res.status(401).json({ success: false, message: "User not found" });
    if (!req.user.isActive) return res.status(401).json({ success: false, message: "Account deactivated" });
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
};

// Optional auth — attaches req.user if a valid token is present, but never blocks the request
exports.optionalProtect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select("-password") || undefined;
    }
  } catch {
    // Invalid token — treat as guest, don't block
  }
  next();
};

exports.adminOnly = (req, res, next) => {
  if (req.user?.role === "admin") return next();
  const prefix = String(req.baseUrl || "").replace(/^\/api\//, "").split("/")[0];
  const fullPath = `${req.baseUrl || ""}${req.path || ""}`;
  // Staff may inspect customer records, but only a super admin may create or modify platform accounts.
  if (prefix === "users" && req.method !== "GET")
    return res.status(403).json({ success: false, message: "Only a super admin can change platform accounts" });
  // Platform API keys are credentials and remain super-admin-only even when app metadata is delegated.
  if (prefix === "platform" && /\/keys(?:\/|$)/.test(fullPath))
    return res.status(403).json({ success: false, message: "Only a super admin can manage platform API keys" });
  const scopeByRoute = {
    overview: "dashboard", admin: "commerce", shops: "commerce", orders: "commerce", products: "commerce", marketplace: "commerce", thikana: "commerce",
    users: "customers", leads: "customers", audience: "customers", "audience-experience": "customers", "my-crm": "customers", "partner-businesses": "customers",
    campaigns: "marketing", marketing: "marketing", push: "marketing",
    explorer: "growth", "career-growth": "growth", "growth-livings": "growth", skillup: "growth", earn: "growth", wallet: "growth", ecosystem: "growth", buildhub: "growth",
    "site-config": "content", "site-pages": "content", "site-information": "content", pages: "content", savinexa: "content", reels: "content", entertainment: "content",
    "livings-ai": "ai", platform: "platform", modules: "platform", "portfolio-builder": "platform",
    privacy: "privacy", "device-intelligence": "platform", intelligence: "platform", settings: "settings", checklists: "platform", tenants: "platform", arcade: "content", "media-downloader": "platform", "website-operations": "dashboard", "development-desk": "development",
  };
  const scopes = prefix === "orders" && req.path === "/analytics" ? ["analytics", "commerce"] : [scopeByRoute[prefix]];
  if (req.user?.role !== "developer" || !scopes.some((scope) => scope && req.user.adminPermissions?.includes(scope)))
    return res.status(403).json({ success: false, message: "You do not have access to this admin section" });
  next();
};

exports.deliveryOrAdmin = (req, res, next) => {
  if (!["admin", "delivery"].includes(req.user?.role))
    return res.status(403).json({ success: false, message: "Not authorised" });
  next();
};

exports.vendorOrAdmin = (req, res, next) => {
  if (!["admin", "vendor"].includes(req.user?.role))
    return res.status(403).json({ success: false, message: "Not authorised" });
  next();
};

