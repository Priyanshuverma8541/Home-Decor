const router = require("express").Router();
const { register, login, adminLogin, getMe } = require("../controllers/authController");
const { protect } = require("../middleware/auth");
router.post("/register", register);
router.post("/login",    login);
router.post("/admin/login", adminLogin);
router.get("/me",        protect, getMe);
router.patch("/profile", protect, async (req, res) => {
  try {
    const User = require("../models/User");
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "Account not found" });
    const fullName = String(req.body.fullName || "").trim().slice(0, 120);
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    const city = String(req.body.city || "").trim().slice(0, 100);
    if (!fullName || (!email && !phone) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
      (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)))
      return res.status(400).json({ success: false, message: "Enter a name and at least one valid email or phone." });
    user.fullName = fullName; user.city = city;
    user.email = email || undefined; user.phone = phone || undefined;
    await user.save();
    res.json({ success: true, user: { _id: user._id, fullName: user.fullName, email: user.email, phone: user.phone, city: user.city, role: user.role, adminPermissions: user.adminPermissions } });
  } catch (err) {
    res.status(err.code === 11000 ? 409 : 400).json({ success: false, message: err.code === 11000 ? "That email or phone is already used by another account." : "Could not update your profile." });
  }
});
module.exports = router;
