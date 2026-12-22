const express = require("express");
const router = express.Router();

const {
  register,
  login,
  getProfile,
} = require("../controllers/userController");

const { protect, adminOnly } = require("../controllers/authMiddleware");

// AUTH
router.post("/register", register);
router.post("/login", login);

// USER
router.get("/me", protect, getProfile);

// ADMIN
router.get("/", protect, adminOnly, async (req, res) => {
  const users = await require("../models/User")
    .find()
    .select("-password");
  res.json(users);
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  await require("../models/User").findByIdAndDelete(req.params.id);
  res.json({ message: "User deleted successfully" });
});

module.exports = router;