const User = require("../models/User");
const jwt  = require("jsonwebtoken");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRY || "30d" });

// POST /api/auth/login — admin login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success:false, message:"Email and password required" });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ success:false, message:"Invalid credentials" });
    if (!user.isActive)
      return res.status(403).json({ success:false, message:"Account disabled" });

    const token = signToken(user._id);
    res.json({
      success:true, token,
      user: { _id:user._id, fullName:user.fullName, email:user.email, role:user.role },
    });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.getMe = async (req, res) => res.json({ success:true, user: req.user });
