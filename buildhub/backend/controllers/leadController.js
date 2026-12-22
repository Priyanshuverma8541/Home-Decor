const Lead     = require("../models/Lead");
const Settings = require("../models/Settings");
const { sendEmail, leadConfirmationEmail } = require("../utils/email");

// PUBLIC — create lead from contact form / business inquiry form
exports.create = async (req, res) => {
  try {
    const { fullName, email, phone, company, college, city, projectType, budget, timeline, message, audience, source } = req.body;
    if (!fullName || !email)
      return res.status(400).json({ success:false, message:"Name and email required" });

    const lead = await Lead.create({
      audience: audience || "business",
      fullName, email: email.toLowerCase(), phone, company, college, city,
      projectType, budget, timeline, message,
      source: source || "website",
      status: "new",
    });

    // Confirmation email to user (best-effort)
    const settings = await Settings.findOne();
    sendEmail({
      to: email,
      ...leadConfirmationEmail({ name: fullName, supportPhone: settings?.supportPhone || process.env.WHATSAPP_NUMBER }),
    }).catch(()=>{});

    // Notify admin
    sendEmail({
      to: settings?.supportEmail || process.env.SUPPORT_EMAIL,
      subject: `🔔 New ${audience || "business"} lead: ${fullName}`,
      html: `
        <div style="font-family:sans-serif;padding:20px;">
          <h2>New lead from website</h2>
          <p><strong>Name:</strong> ${fullName}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Phone:</strong> ${phone || "—"}</p>
          ${company ? `<p><strong>Company:</strong> ${company}</p>` : ""}
          ${college ? `<p><strong>College:</strong> ${college}</p>` : ""}
          ${projectType ? `<p><strong>Project Type:</strong> ${projectType}</p>` : ""}
          ${budget ? `<p><strong>Budget:</strong> ${budget}</p>` : ""}
          ${timeline ? `<p><strong>Timeline:</strong> ${timeline}</p>` : ""}
          ${message ? `<p><strong>Message:</strong><br/>${message}</p>` : ""}
        </div>`,
    }).catch(()=>{});

    res.status(201).json({ success:true, lead: { _id: lead._id }, message:"Thanks! We'll be in touch within 24 hours." });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

// ── ADMIN ────────────────────────────────────────────────
exports.list = async (req, res) => {
  try {
    const { audience, status, search, page = 1, limit = 30 } = req.query;
    const filter = {};
    if (audience) filter.audience = audience;
    if (status)   filter.status   = status;
    if (search) filter.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { email:    { $regex: search, $options: "i" } },
      { company:  { $regex: search, $options: "i" } },
    ];
    const skip = (page - 1) * limit;
    const [leads, total] = await Promise.all([
      Lead.find(filter).sort({ createdAt:-1 }).skip(skip).limit(Number(limit)),
      Lead.countDocuments(filter),
    ]);
    res.json({ success:true, leads, total });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { status, nextFollowUpAt, convertedAmount, addNote } = req.body;
    const lead = await Lead.findById(req.params.id);
    if (!lead) return res.status(404).json({ success:false, message:"Lead not found" });

    if (status)            lead.status = status;
    if (nextFollowUpAt)    lead.nextFollowUpAt = nextFollowUpAt;
    if (convertedAmount)   lead.convertedAmount = convertedAmount;
    if (addNote)           lead.notes.push({ text: addNote });
    await lead.save();
    res.json({ success:true, lead });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await Lead.findByIdAndDelete(req.params.id);
    res.json({ success:true });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};

exports.stats = async (req, res) => {
  try {
    const [total, byStatus, byAudience] = await Promise.all([
      Lead.countDocuments(),
      Lead.aggregate([{ $group: { _id: "$status",   count: { $sum: 1 } } }]),
      Lead.aggregate([{ $group: { _id: "$audience", count: { $sum: 1 } } }]),
    ]);
    res.json({ success:true, total, byStatus, byAudience });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message });
  }
};
