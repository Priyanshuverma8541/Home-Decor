const Order    = require("../models/Order");
const Project  = require("../models/Project");
const Settings = require("../models/Settings");
const Lead     = require("../models/Lead");
const { sendEmail, deliveryEmail, adminNewOrderEmail } = require("../utils/email");

const TIER_LABELS = {
  codeOnly:    "Code Only",
  codeAndCall: "Code + 1hr Call",
  mentorship:  "Full Mentorship",
  customBuild: "Custom Build",
};

/**
 * POST /api/orders — create a new order (guest checkout)
 */
exports.create = async (req, res) => {
  try {
    const { projectId, tier, fullName, email, phone, college, notes, couponCode } = req.body;

    if (!projectId || !tier || !fullName || !email || !phone)
      return res.status(400).json({ success:false, message:"Missing required fields" });
    if (!["codeOnly","codeAndCall","mentorship","customBuild"].includes(tier))
      return res.status(400).json({ success:false, message:"Invalid tier" });

    const project = await Project.findById(projectId);
    if (!project || !project.isActive)
      return res.status(404).json({ success:false, message:"Project not found" });

    let amount = project.pricing?.[tier] || 0;
    if (amount <= 0) return res.status(400).json({ success:false, message:"Price not configured for this tier" });

    // Coupon
    let discountAmount = 0;
    if (couponCode) {
      const settings = await Settings.findOne();
      const coupon = settings?.activeCoupons?.find(c => c.code?.toUpperCase() === couponCode.toUpperCase() && c.isActive);
      if (coupon && (!coupon.validUntil || new Date(coupon.validUntil) > new Date())
                  && (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit)) {
        if (coupon.discountFlat) discountAmount = coupon.discountFlat;
        else if (coupon.discountPct) discountAmount = Math.round(amount * coupon.discountPct / 100);
        amount = Math.max(0, amount - discountAmount);
      }
    }

    const order = await Order.create({
      projectId, projectName: project.title,
      tier, tierLabel: TIER_LABELS[tier], amount,
      fullName, email: email.toLowerCase(), phone, college, notes,
      paymentMethod: "upi",
      paymentStatus: "pending",
      couponCode, discountAmount,
    });

    // Auto-create CRM lead
    Lead.create({
      audience:"student", fullName, email, phone, college,
      projectType: project.title, source:"website",
      status:"new", message: `Ordered ${project.title} (${TIER_LABELS[tier]})`,
    }).catch(()=>{});

    // Notify admin (fire-and-forget)
    const settings = await Settings.findOne();
    sendEmail({
      to: settings?.supportEmail || process.env.SUPPORT_EMAIL,
      ...adminNewOrderEmail({
        orderNumber: order.orderNumber, fullName, email, phone,
        projectName: project.title, tier: TIER_LABELS[tier], amount,
        paymentMethod: "UPI",
      }),
    }).catch(()=>{});

    // Return UPI details for the QR/payment screen
    res.status(201).json({
      success:true,
      order: {
        _id: order._id, orderNumber: order.orderNumber,
        projectName: order.projectName, tier, tierLabel: TIER_LABELS[tier],
        amount, fullName, email, phone,
      },
      payment: {
        upiId:   settings?.upiId   || process.env.UPI_ID,
        upiName: settings?.upiName || process.env.UPI_NAME,
        whatsappNumber: settings?.whatsappNumber || process.env.WHATSAPP_NUMBER,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success:false, message: err.message });
  }
};

/**
 * GET /api/orders/:orderNumber — public lookup (for thank-you page)
 */
exports.getByNumber = async (req, res) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber }).populate("projectId","title slug thumbnail");
    if (!order) return res.status(404).json({ success:false, message:"Order not found" });
    res.json({ success:true, order });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

/**
 * ── ADMIN ─────────────────────────────────────────────
 */

exports.adminList = async (req, res) => {
  try {
    const { paymentStatus, deliveryStatus, search, page = 1, limit = 30 } = req.query;
    const filter = {};
    if (paymentStatus)  filter.paymentStatus  = paymentStatus;
    if (deliveryStatus) filter.deliveryStatus = deliveryStatus;
    if (search) filter.$or = [
      { orderNumber: { $regex: search, $options: "i" } },
      { fullName:    { $regex: search, $options: "i" } },
      { email:       { $regex: search, $options: "i" } },
    ];
    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
      Order.find(filter).populate("projectId","title slug").sort({ createdAt:-1 }).skip(skip).limit(Number(limit)),
      Order.countDocuments(filter),
    ]);
    res.json({ success:true, orders, total });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.adminUpdate = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("projectId","title privateGithubUrl docsPdfUrl");
    if (!order) return res.status(404).json({ success:false, message:"Order not found" });

    const { paymentStatus, deliveryStatus, paymentNotes, adminNotes, zoomBookingLink, customDocsLink, githubInviteSent } = req.body;

    const wasUndelivered = order.deliveryStatus !== "delivered";

    if (paymentStatus)         { order.paymentStatus = paymentStatus; if (paymentStatus === "paid" && !order.paidAt) order.paidAt = new Date(); }
    if (deliveryStatus)        order.deliveryStatus  = deliveryStatus;
    if (paymentNotes !== undefined) order.paymentNotes = paymentNotes;
    if (adminNotes   !== undefined) order.adminNotes   = adminNotes;
    if (zoomBookingLink !== undefined) order.zoomBookingLink = zoomBookingLink;
    if (customDocsLink  !== undefined) order.customDocsLink  = customDocsLink;
    if (typeof githubInviteSent === "boolean") order.githubInviteSent = githubInviteSent;

    await order.save();

    // Trigger delivery email when status changes to "delivered"
    if (wasUndelivered && order.deliveryStatus === "delivered") {
      order.deliveredAt = new Date();
      await order.save();

      const settings = await Settings.findOne();
      const githubLink = order.projectId?.privateGithubUrl || "";
      const docsLink   = order.customDocsLink || order.projectId?.docsPdfUrl || "";
      const zoomLink   = order.zoomBookingLink || "";

      sendEmail({
        to: order.email,
        ...deliveryEmail({
          orderNumber: order.orderNumber,
          fullName:    order.fullName,
          projectName: order.projectName,
          tier:        order.tierLabel,
          githubLink, docsLink, zoomLink,
          supportPhone: settings?.supportPhone || process.env.WHATSAPP_NUMBER,
        }),
      }).catch(()=>{});

      // Increment project purchase count
      Project.findByIdAndUpdate(order.projectId, { $inc: { purchases: 1 } }).catch(()=>{});
    }

    res.json({ success:true, order });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.adminStats = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const month = new Date(today); month.setDate(1);

    const [total, paid, pending, delivered, todayCount, monthRevenue, byProject] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ paymentStatus: "paid" }),
      Order.countDocuments({ paymentStatus: "pending" }),
      Order.countDocuments({ deliveryStatus: "delivered" }),
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.aggregate([
        { $match: { paymentStatus: "paid", createdAt: { $gte: month } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: "paid" } },
        { $group: { _id: "$projectName", count: { $sum: 1 }, revenue: { $sum: "$amount" } } },
        { $sort: { revenue: -1 } },
        { $limit: 5 },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        total, paid, pending, delivered, todayCount,
        monthRevenue: monthRevenue?.[0]?.total || 0,
      },
      byProject,
    });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};
