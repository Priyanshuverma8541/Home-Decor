const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const { protect } = require("../controllers/authMiddleware");

// 🔹 GET CART (SECURE)
router.get("/", protect, async (req, res) => {
  try {
    const userId = req.user._id;

    let cart = await Cart.findOne({ userId }).populate("items.productId");

    if (!cart) {
      return res.status(200).json({ items: [] });
    }

    res.json(cart);
  } catch (err) {
    console.error("GET CART ERROR:", err);
    res.status(500).json({ message: "Failed to fetch cart" });
  }
});

// 🔹 ADD TO CART
router.post("/add", protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const { productId, quantity } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid productId" });
    }

    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({ userId, items: [] });
    }

    const index = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (index > -1) {
      cart.items[index].quantity += quantity;
    } else {
      cart.items.push({ productId, quantity });
    }

    await cart.save();

    const populated = await cart.populate("items.productId");
    res.json(populated);
  } catch (err) {
    console.error("ADD CART ERROR:", err);
    res.status(500).json({ message: "Failed to add to cart" });
  }
});

// 🔹 REMOVE ITEM
router.delete("/remove/:productId", protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const { productId } = req.params;

    let cart = await Cart.findOne({ userId });

    if (!cart) return res.status(404).json({ message: "Cart not found" });

    cart.items = cart.items.filter(
      (item) => item.productId.toString() !== productId
    );

    await cart.save();

    const populated = await cart.populate("items.productId");
    res.json(populated);
  } catch (err) {
    console.error("REMOVE ERROR:", err);
    res.status(500).json({ message: "Failed to remove item" });
  }
});

module.exports = router;