// const User = require("../models/User");
// const bcrypt = require("bcryptjs");

// // GET /api/users — admin: all users with role filter
// exports.getAll = async (req, res) => {
//   try {
//     const { role, city, page = 1, limit = 30 } = req.query;
//     const filter = {};
//     if (role) filter.role = role;
//     if (city) filter.city = city;
//     const skip = (page - 1) * limit;
//     const [users, total] = await Promise.all([
//       User.find(filter).select("-password").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
//       User.countDocuments(filter),
//     ]);
//     res.json({ success: true, users, total });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // GET /api/users/delivery — available delivery partners
// exports.getDeliveryPartners = async (req, res) => {
//   try {
//     const { city } = req.query;
//     const filter = { role: "delivery", isActive: true };
//     if (city) filter.city = city;
//     const partners = await User.find(filter).select("-password");
//     res.json({ success: true, partners });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // POST /api/users/partner — admin creates delivery/vendor partner
// exports.createPartner = async (req, res) => {
//   try {
//     const { fullName, phone, email, role, city, password, shopName, shopDescription, commissionRate } = req.body;
//     if (!["delivery","vendor"].includes(role))
//       return res.status(400).json({ success: false, message: "Role must be delivery or vendor" });

//     const exists = await User.findOne({ $or: [{ phone }, { email }].filter(f => Object.values(f)[0]) });
//     if (exists) return res.status(409).json({ success: false, message: "User already exists" });

//     const user = await User.create({ fullName, phone, email, role, city, password: password || "Partner@123", shopName, shopDescription, commissionRate: commissionRate || 10, isApproved: true });
//     res.status(201).json({ success: true, user: { ...user.toObject(), password: undefined } });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // PATCH /api/users/:id — admin update user
// exports.update = async (req, res) => {
//   try {
//     const { password, ...data } = req.body;
//     if (password) data.password = await bcrypt.hash(password, 12);
//     const user = await User.findByIdAndUpdate(req.params.id, data, { new: true }).select("-password");
//     if (!user) return res.status(404).json({ success: false, message: "User not found" });
//     res.json({ success: true, user });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // PATCH /api/users/:id/toggle — activate/deactivate
// exports.toggle = async (req, res) => {
//   try {
//     const user = await User.findById(req.params.id);
//     if (!user) return res.status(404).json({ success: false, message: "User not found" });
//     user.isActive = !user.isActive;
//     await user.save();
//     res.json({ success: true, user: { _id: user._id, isActive: user.isActive } });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };



const User   = require("../models/User");
const bcrypt = require("bcryptjs");

const ADMIN_PERMISSION_KEYS = ["dashboard", "commerce", "customers", "marketing", "analytics", "growth", "content", "ai", "platform", "privacy", "settings", "development"];

exports.getDevelopers = async (_req, res) => {
  try {
    const developers = await User.find({ role: "developer" }).select("-password").sort({ createdAt: -1 });
    res.json({ success: true, developers, permissions: ADMIN_PERMISSION_KEYS });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createDeveloper = async (req, res) => {
  try {
    const fullName = String(req.body.fullName || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const adminPermissions = [...new Set(Array.isArray(req.body.adminPermissions) ? req.body.adminPermissions : [])];
    if (!fullName || !email || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, message: "Enter a name and valid email address" });
    if (password.length < 12) return res.status(400).json({ success: false, message: "Use an initial password with at least 12 characters" });
    if (!adminPermissions.length || adminPermissions.some((permission) => !ADMIN_PERMISSION_KEYS.includes(permission))) return res.status(400).json({ success: false, message: "Choose at least one valid admin section" });
    if (await User.findOne({ email })) return res.status(409).json({ success: false, message: "An account with that email already exists" });
    const developer = await User.create({ fullName, email, password, role: "developer", adminPermissions, isActive: true, source: "direct" });
    const result = developer.toObject(); delete result.password;
    res.status(201).json({ success: true, developer: result });
  } catch (err) { res.status(500).json({ success: false, message: err.code === 11000 ? "An account with that email already exists" : err.message }); }
};

exports.updateDeveloper = async (req, res) => {
  try {
    const developer = await User.findOne({ _id: req.params.id, role: "developer" });
    if (!developer) return res.status(404).json({ success: false, message: "Developer account not found" });
    if (req.body.fullName !== undefined) developer.fullName = String(req.body.fullName).trim();
    if (req.body.email !== undefined) developer.email = String(req.body.email).trim().toLowerCase();
    if (req.body.adminPermissions !== undefined) {
      const permissions = [...new Set(Array.isArray(req.body.adminPermissions) ? req.body.adminPermissions : [])];
      if (permissions.some((permission) => !ADMIN_PERMISSION_KEYS.includes(permission))) return res.status(400).json({ success: false, message: "Invalid admin section" });
      developer.adminPermissions = permissions;
    }
    if (req.body.password !== undefined && req.body.password !== "") {
      if (String(req.body.password).length < 12) return res.status(400).json({ success: false, message: "Use a password with at least 12 characters" });
      developer.password = String(req.body.password);
    }
    if (req.body.isActive !== undefined) developer.isActive = Boolean(req.body.isActive);
    await developer.save();
    const result = developer.toObject(); delete result.password;
    res.json({ success: true, developer: result });
  } catch (err) { res.status(500).json({ success: false, message: err.code === 11000 ? "An account with that email already exists" : err.message }); }
};

// GET /api/users — admin: all users with role filter
exports.getAll = async (req, res) => {
  try {
    const { role, city, page = 1, limit = 30 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (city) filter.city = city;
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(filter).select("-password").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(filter),
    ]);
    res.json({ success: true, users, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/users/delivery — available delivery partners
exports.getDeliveryPartners = async (req, res) => {
  try {
    const { city } = req.query;
    const filter = { role: "delivery", isActive: true };
    if (city) filter.city = city;
    const partners = await User.find(filter).select("-password");
    res.json({ success: true, partners });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/users/partner — admin creates delivery/vendor partner
exports.createPartner = async (req, res) => {
  try {
    const { fullName, phone, email, role, city, password, shopName, shopDescription, commissionRate } = req.body;
    if (!["delivery","vendor"].includes(role))
      return res.status(400).json({ success: false, message: "Role must be delivery or vendor" });

    // ✅ FIXED: build $or array only with values that actually exist
    const orConditions = [];
    if (phone) orConditions.push({ phone });
    if (email) orConditions.push({ email });
    const exists = orConditions.length ? await User.findOne({ $or: orConditions }) : null;
    if (exists) return res.status(409).json({ success: false, message: "User already exists" });

    const user = await User.create({ fullName, phone, email, role, city, password: password || "Partner@123", shopName, shopDescription, commissionRate: commissionRate || 10, isApproved: true });
    res.status(201).json({ success: true, user: { ...user.toObject(), password: undefined } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/users/:id — admin update user
exports.update = async (req, res) => {
  try {
    const { password, ...data } = req.body;
    if (password) data.password = await bcrypt.hash(password, 12);
    const user = await User.findByIdAndUpdate(req.params.id, data, { new: true }).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/users/:id/toggle — activate/deactivate
exports.toggle = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, user: { _id: user._id, isActive: user.isActive } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
