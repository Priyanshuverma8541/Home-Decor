const express = require("express");
const { protect } = require("../middleware/auth");
const publicRateLimit = require("../middleware/publicRateLimit");
const PersonalCRMRecord = require("../models/PersonalCRMRecord");

const router = express.Router();
router.use(protect, publicRateLimit({ windowMs: 60 * 1000, max: 90 }));
const allowedFields = ["kind", "title", "category", "email", "phone", "company", "status", "notes", "dueAt", "fields"];
const pick = (body) => Object.fromEntries(allowedFields.filter((key) => Object.hasOwn(body || {}, key)).map((key) => [key, body[key]]));
const normalize = (data) => {
  if (data.title !== undefined) data.title = String(data.title || "").trim().slice(0, 120);
  if (data.kind !== undefined && !["contact", "tracker"].includes(data.kind)) throw new Error("Choose a contact or tracker record.");
  if (data.email !== undefined) { data.email = String(data.email || "").trim().toLowerCase().slice(0, 254); if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw new Error("Enter a valid email address."); }
  if (data.phone !== undefined) { data.phone = String(data.phone || "").trim().slice(0, 24); if (data.phone && !/^[+0-9 ()-]{5,24}$/.test(data.phone)) throw new Error("Enter a valid phone number."); }
  for (const key of ["category", "company", "status"]) if (data[key] !== undefined) data[key] = String(data[key] || "").trim().slice(0, key === "status" ? 40 : 120);
  if (data.notes !== undefined) data.notes = String(data.notes || "").trim().slice(0, 4000);
  if (data.dueAt !== undefined) { data.dueAt = data.dueAt ? new Date(data.dueAt) : null; if (data.dueAt && Number.isNaN(data.dueAt.getTime())) throw new Error("Choose a valid reminder date."); }
  if (data.fields !== undefined) { if (!data.fields || typeof data.fields !== "object" || Array.isArray(data.fields)) throw new Error("Extra data must be an object."); data.fields = Object.fromEntries(Object.entries(data.fields).slice(0, 30).map(([key, value]) => [String(key).slice(0, 80), String(value ?? "").slice(0, 1000)])); }
  return data;
};
const fail = (res, message, status = 400) => res.status(status).json({ success: false, message });

router.get("/", async (req, res, next) => {
  try {
    const kind = ["contact", "tracker"].includes(req.query.kind) ? req.query.kind : undefined;
    const filter = { ownerId: req.user._id, ...(kind ? { kind } : {}) };
    const [records, totals] = await Promise.all([
      PersonalCRMRecord.find(filter).sort({ updatedAt: -1 }).limit(500).lean(),
      PersonalCRMRecord.aggregate([{ $match: { ownerId: req.user._id } }, { $group: { _id: "$kind", count: { $sum: 1 } } }]),
    ]);
    const counts = Object.fromEntries(totals.map((item) => [item._id, item.count]));
    res.json({ success: true, records, totals: { contacts: counts.contact || 0, trackers: counts.tracker || 0 } });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const data = normalize(pick(req.body));
    if (!data.kind || !data.title || data.title.length < 2) return fail(res, "Add a title and choose a record type.");
    if (data.kind === "contact" && !data.email && !data.phone) return fail(res, "A contact needs an email address or phone number.");
    const record = await PersonalCRMRecord.create({ ...data, ownerId: req.user._id });
    res.status(201).json({ success: true, record });
  } catch (error) { if (error.message.startsWith("Enter ") || error.message.startsWith("Choose ") || error.message.startsWith("Extra ")) return fail(res, error.message); next(error); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const data = normalize(pick(req.body));
    if (!Object.keys(data).length) return fail(res, "There are no changes to save.");
    const record = await PersonalCRMRecord.findOneAndUpdate({ _id: req.params.id, ownerId: req.user._id }, { $set: data }, { new: true, runValidators: true });
    if (!record) return fail(res, "Record not found.", 404);
    res.json({ success: true, record });
  } catch (error) { if (error.message.startsWith("Enter ") || error.message.startsWith("Choose ") || error.message.startsWith("Extra ")) return fail(res, error.message); next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try { const record = await PersonalCRMRecord.findOneAndDelete({ _id: req.params.id, ownerId: req.user._id }); if (!record) return fail(res, "Record not found.", 404); res.json({ success: true }); }
  catch (error) { next(error); }
});

module.exports = router;
