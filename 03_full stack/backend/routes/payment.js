const express = require("express");
const router = express.Router();

const {
  createOrder,
  verifyPayment,
  getMyOrders,
} = require("../controllers/paymentController");

const { protect } = require("../controllers/authMiddleware");

// Create order
router.post("/create-order", protect, createOrder);

// Verify payment
router.post("/verify", protect, verifyPayment);

// Get user orders
router.get("/my-orders", protect, getMyOrders);

module.exports = router;