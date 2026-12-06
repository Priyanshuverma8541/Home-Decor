const Campaign = require("../models/Campaign");
const Lead     = require("../models/Lead");
const User     = require("../models/User");
const MarketingAudience = require("../models/MarketingAudience");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Subscription = require("../models/WebPushSubscription");

exports.getAll = async (req, res) => {
  try {
    const campaigns = await Campaign.find().populate("createdBy","fullName").sort({ createdAt: -1 });
    res.json({ success: true, campaigns });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const targetSegment = req.body.targetAudience === "saved-segment" ? req.body.targetSegment : null;
    if (req.body.targetAudience === "saved-segment" && (!mongoose.isValidObjectId(targetSegment) || !await MarketingAudience.exists({ _id: targetSegment, kind: "saved-filter" }))) return res.status(400).json({ success: false, message: "Choose a valid saved audience segment." });
    const mediaUrl = req.file?.path || req.body.mediaUrl;
    const campaign = await Campaign.create({ ...req.body, targetSegment, mediaUrl, createdBy: req.user._id });
    res.status(201).json({ success: true, campaign });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const data = { ...req.body };
    if (req.file) data.mediaUrl = req.file.path;
    const campaign = await Campaign.findByIdAndUpdate(req.params.id, data, { new: true });
    if (!campaign) return res.status(404).json({ success: false, message: "Campaign not found" });
    res.json({ success: true, campaign });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/campaigns/:id/send — build recipient list + mark sent
exports.send = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).json({ success: false, message: "Campaign not found" });

    // Build recipient list
    let phones = [];
    const cityFilter = campaign.targetCity !== "all" ? { city: campaign.targetCity } : {};
    const consentChannel = campaign.type === "email" ? "email" : "whatsapp";
    const optedLeads = await Lead.find({ tenantId: null, ...cityFilter, phone: { $exists: true, $ne: "" }, "marketingConsent.granted": true, "marketingConsent.channels": consentChannel }).select("phone status notificationConsent tags interestedIn").lean();

    if (campaign.targetAudience === "saved-segment") {
      if (!campaign.targetSegment) return res.status(400).json({ success: false, message: "Choose a saved audience segment." });
      const segment = await MarketingAudience.findOne({ _id: campaign.targetSegment, kind: "saved-filter" });
      if (!segment) return res.status(404).json({ success: false, message: "Saved audience segment not found." });
      const rules = segment.filters?.audienceRules?.length ? segment.filters.audienceRules : [segment.filters?.audienceRule].filter(Boolean);
      if (!rules.length || rules.some((rule) => !["no-orders", "customers", "leads", "subscribed", "partners", "marketable"].includes(rule))) return res.status(400).json({ success: false, message: "This audience segment rule cannot be used for campaigns." });
      const matchesRule = (lead, rule) => rule === "no-orders" ? lead.status !== "converted" : rule === "customers" ? lead.status === "converted" : rule === "subscribed" ? lead.notificationConsent?.granted === true : rule === "partners" ? (lead.tags || []).includes("partner") : rule === "marketable" ? lead.marketingConsent?.granted === true : rule === "leads";
      const matchesSegment = (lead) => { const outcomes = rules.map((rule) => matchesRule(lead, rule)); return segment.filters?.audienceOperator === "OR" ? outcomes.some(Boolean) : outcomes.every(Boolean); };
      phones = optedLeads.filter(matchesSegment).map((lead) => lead.phone).filter(Boolean);
      const optedUsers = await User.find({ ...cityFilter, role: "customer", phone: { $exists: true, $ne: "" }, "marketingConsent.granted": true, "marketingConsent.channels": consentChannel }).select("_id phone").lean();
      const [userOrders, subscribedUsers] = await Promise.all([Order.aggregate([{ $match: { customerId: { $ne: null } } }, { $group: { _id: "$customerId", orders: { $sum: 1 } } }]), Subscription.distinct("userId", { status: "active", userId: { $ne: null } })]);
      const orderCounts = new Map(userOrders.map((item) => [String(item._id), item.orders]));
      const subscribedIds = new Set(subscribedUsers.map(String));
      const matchesUser = (user) => { const count = orderCounts.get(String(user._id)) || 0; const outcomes = rules.map((rule) => rule === "no-orders" ? count === 0 : rule === "customers" ? count > 0 : rule === "subscribed" ? subscribedIds.has(String(user._id)) : rule === "marketable"); return segment.filters?.audienceOperator === "OR" ? outcomes.some(Boolean) : outcomes.every(Boolean); };
      phones.push(...optedUsers.filter(matchesUser).map((user) => user.phone));
    } else if (campaign.targetAudience === "leads" || campaign.targetAudience === "interested") {
      phones = optedLeads.filter((lead) => campaign.targetAudience !== "interested" || (lead.interestedIn || []).length > 0).map((lead) => lead.phone).filter(Boolean);
    } else {
      const userFilter = { ...cityFilter, role: "customer", phone: { $exists: true, $ne: "" }, "marketingConsent.granted": true, "marketingConsent.channels": consentChannel };
      let users = await User.find(userFilter).select("phone").lean();
      if (campaign.targetAudience === "repeat") {
        const repeatCustomers = await Order.aggregate([{ $match: { customerId: { $ne: null } } }, { $group: { _id: "$customerId", orders: { $sum: 1 } } }, { $match: { orders: { $gt: 1 } } }]);
        const repeatIds = new Set(repeatCustomers.map((item) => String(item._id)));
        users = users.filter((user) => repeatIds.has(String(user._id)));
      }
      phones = users.map(u => u.phone).filter(Boolean);
      if (campaign.targetAudience === "all") phones.push(...optedLeads.map((lead) => lead.phone));
    }

    // Remove duplicates
    phones = [...new Set(phones)];

    campaign.recipients  = phones;
    campaign.sentCount   = phones.length;
    campaign.status      = "sent";
    campaign.sentAt      = new Date();
    await campaign.save();

    // Generate WhatsApp broadcast link (for manual send via WA Business)
    const waLink = `https://wa.me/?text=${encodeURIComponent(campaign.message)}`;

    res.json({ success: true, campaign, recipientCount: phones.length, phones, waLink });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await Campaign.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Campaign deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
