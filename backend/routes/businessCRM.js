const router = require("express").Router();
const { Workspace, Form, Record, Professional, Outreach, stages } = require("../models/BusinessCRM");
const User = require("../models/User");
const { protect, optionalProtect, adminOnly } = require("../middleware/auth");
const validId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
const text = (value, max = 200) => String(value || "").trim().slice(0, max);
const fail = (res, code, message) => res.status(code).json({ success: false, message });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch((err) => err.status === 400 ? fail(res, 400, err.message) : next(err));
const types = ["text", "textarea", "email", "tel", "number", "date", "select", "checkbox", "url"];
const sectionTypes = ["hero", "richText", "featureGrid", "imageBanner", "faq", "splitCards"];
const templates = {
  recruitment: stages, sales: ["New", "Qualified", "Proposal", "Won", "Lost"],
  real_estate: ["New", "Viewing", "Negotiation", "Closed"], custom: ["New", "In progress", "Done"],
};
function formInput(input = {}) {
  if (!text(input.title)) throw Object.assign(new Error("Form title is required"), { status: 400 });
  const fields = Array.isArray(input.fields) ? input.fields.slice(0, 60) : [];
  const keys = new Set();
  const clean = fields.map((f) => {
    const key = text(f.key, 50);
    if (!/^[a-z][a-z0-9_]*$/.test(key) || keys.has(key) || !text(f.label) || !types.includes(f.type))
      throw Object.assign(new Error("Each field needs a unique key, label and supported type"), { status: 400 });
    keys.add(key);
    const options = Array.isArray(f.options) ? f.options.map((o) => text(o, 100)).filter(Boolean).slice(0, 50) : [];
    if (f.type === "select" && !options.length) throw Object.assign(new Error("Dropdown fields need options"), { status: 400 });
    return { key, label: text(f.label, 100), type: f.type, required: !!f.required, options, help: text(f.help, 300) };
  });
  return { title: text(input.title, 120), description: text(input.description, 1000), fields: clean, thankYou: text(input.thankYou, 300) || "Thank you for your response." };
}
function siteInput(input = {}) {
  return { title: text(input.title, 120) || "Careers", description: text(input.description, 1000),
    sections: (Array.isArray(input.sections) ? input.sections : []).slice(0, 30).filter((s) => sectionTypes.includes(s.type)).map((s, index) => ({
      id: text(s.id, 80) || "section-" + index, type: s.type, visible: s.visible !== false, order: index,
      content: { title: text(s.content?.title, 160), description: text(s.content?.description, 3000),
        image: /^https:\/\//i.test(s.content?.image || "") ? text(s.content.image, 1000) : "",
        questions: (Array.isArray(s.content?.questions) ? s.content.questions : []).slice(0, 20).map((q) => ({ title: text(q.title, 180), answer: text(q.answer, 1000) })),
        items: (Array.isArray(s.content?.items) ? s.content.items : []).slice(0, 20).map((i) => ({ title: text(i.title, 120), description: text(i.description, 600) })) },
    })) };
}
async function workspaceFor(req, res, next) {
  if (!validId(req.params.workspaceId)) return fail(res, 404, "Workspace not found");
  const workspace = await Workspace.findOne({ _id: req.params.workspaceId, $or: [{ ownerId: req.user._id }, { "members.userId": req.user._id }] });
  if (!workspace) return fail(res, 404, "Workspace not found");
  if (workspace.paused) return fail(res, 403, "This workspace is paused. Contact Savitri support.");
  req.workspace = workspace;
  req.workspaceRole = String(workspace.ownerId) === String(req.user._id) ? "owner" : workspace.members.find((m) => String(m.userId) === String(req.user._id))?.role;
  next();
}
const owner = (req, res, next) => req.workspaceRole === "owner" ? next() : fail(res, 403, "Workspace owner required");
const editor = (req, res, next) => ["owner", "recruiter"].includes(req.workspaceRole) ? next() : fail(res, 403, "Recruiter access required");

function httpsUrl(value) {
  try { const url = new URL(text(value, 1000)); return url.protocol === "https:" ? url.href : ""; }
  catch { return ""; }
}
router.get("/public/professionals", wrap(async (req, res) => {
  const term = text(req.query.q, 100).replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
  const filter = { published: true };
  if (term) filter.$or = ["name", "title", "company", "category"].map((key) => ({ [key]: new RegExp(term, "i") }));
  const professionals = await Professional.find(filter).sort({ verifiedAt: -1 }).limit(100).lean();
  res.json({ success: true, professionals });
}));
router.get("/mine/outreach", protect, wrap(async (req, res) => {
  const records = await Outreach.find({ userId: req.user._id }).populate("professionalId").sort({ updatedAt: -1 }).lean();
  res.json({ success: true, records });
}));
router.put("/mine/outreach/:id", protect, wrap(async (req, res) => {
  const statuses = ["Saved", "Contacted", "Follow up", "Responded"];
  if (!validId(req.params.id) || !statuses.includes(req.body.status)) return fail(res, 400, "Invalid contact or status");
  if (!await Professional.exists({ _id: req.params.id, published: true })) return fail(res, 404, "Professional not found");
  const record = await Outreach.findOneAndUpdate({ userId: req.user._id, professionalId: req.params.id }, { status: req.body.status }, { upsert: true, new: true });
  res.json({ success: true, record });
}));
router.get("/admin/professionals", protect, adminOnly, wrap(async (_req, res) => {
  res.json({ success: true, professionals: await Professional.find().sort({ updatedAt: -1 }).limit(500).lean() });
}));
function professionalInput(body) {
  const data = { name: text(body.name, 120), title: text(body.title, 160), company: text(body.company, 160),
    category: text(body.category, 80), sourceUrl: httpsUrl(body.sourceUrl), contactUrl: httpsUrl(body.contactUrl),
    published: body.published === true };
  if (!data.name || !data.title || !data.company || !data.category || !data.sourceUrl || (body.contactUrl && !data.contactUrl))
    throw Object.assign(new Error("Name, title, company, category and an HTTPS source URL are required."), { status: 400 });
  if (body.verifiedAt) {
    data.verifiedAt = new Date(body.verifiedAt);
    if (Number.isNaN(data.verifiedAt.getTime())) throw Object.assign(new Error("Invalid verification date"), { status: 400 });
  }
  return data;
}
router.post("/admin/professionals", protect, adminOnly, wrap(async (req, res) => {
  const professional = await Professional.create(professionalInput(req.body));
  res.status(201).json({ success: true, professional });
}));
router.put("/admin/professionals/:id", protect, adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 404, "Professional not found");
  const professional = await Professional.findByIdAndUpdate(req.params.id, professionalInput(req.body), { new: true, runValidators: true });
  if (!professional) return fail(res, 404, "Professional not found");
  res.json({ success: true, professional });
}));
router.get("/public/sites/:slug", wrap(async (req, res) => {
  const workspace = await Workspace.findOne({ slug: req.params.slug, paused: { $ne: true }, sitePublished: { $ne: null } }).select("name slug sitePublished");
  if (!workspace) return fail(res, 404, "Career site not found");
  const [jobs, forms] = await Promise.all([
    Record.find({ workspaceId: workspace._id, kind: "job", "details.published": true }).select("title details source").lean(),
    Form.find({ workspaceId: workspace._id, published: { $ne: null } }).select("published.title recordKind").lean(),
  ]);
  res.json({ success: true, site: workspace.sitePublished, name: workspace.name, slug: workspace.slug, jobs, forms });
}));
router.get("/public/jobs", wrap(async (_req, res) => {
  const jobs = await Record.find({ kind: "job", "details.published": true }).select("workspaceId title details createdAt").sort({ createdAt: -1 }).limit(200).lean();
  const workspaces = await Workspace.find({ _id: { $in: jobs.map((j) => j.workspaceId) }, paused: { $ne: true }, sitePublished: { $ne: null } }).select("name slug").lean();
  const map = new Map(workspaces.map((w) => [String(w._id), w]));
  res.json({ success: true, jobs: jobs.filter((j) => map.has(String(j.workspaceId))).map((j) => ({ ...j, company: map.get(String(j.workspaceId)) })) });
}));
router.get("/public/forms/:id", wrap(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 404, "Form not found");
  const form = await Form.findOne({ _id: req.params.id, published: { $ne: null } }).select("published workspaceId recordKind version");
  if (!form) return fail(res, 404, "Form not found");
  const workspace = await Workspace.findOne({ _id: form.workspaceId, paused: { $ne: true } }).select("name slug");
  if (!workspace) return fail(res, 404, "Workspace not found");
  res.json({ success: true, form: form.published, organization: workspace.name, version: form.version });
}));
router.post("/public/forms/:id/submit", optionalProtect, wrap(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 404, "Form not found");
  const form = await Form.findOne({ _id: req.params.id, published: { $ne: null } });
  if (!form) return fail(res, 404, "Form not found");
  if (!await Workspace.exists({ _id: form.workspaceId, paused: { $ne: true } })) return fail(res, 404, "Form unavailable");
  if (Number(req.body.version) !== form.version) return fail(res, 409, "This form changed. Reload before submitting.");
  const answers = {};
  for (const f of form.published.fields) {
    const raw = req.body.answers?.[f.key];
    const value = f.type === "checkbox" ? raw === true : text(raw, 3000);
    if (f.required && !value) return fail(res, 400, f.label + " is required");
    if (value && f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return fail(res, 400, "Enter a valid email");
    if (value && f.type === "select" && !f.options.includes(value)) return fail(res, 400, "Choose a valid option");
    if (value && f.type === "number" && !Number.isFinite(Number(value))) return fail(res, 400, "Enter a valid number");
    answers[f.key] = value;
  }
  let jobId;
  if (req.body.jobId) {
    if (!validId(req.body.jobId)) return fail(res, 400, "Invalid job");
    const job = await Record.findOne({ _id: req.body.jobId, workspaceId: form.workspaceId, kind: "job", "details.published": true });
    if (!job) return fail(res, 400, "This job is unavailable");
    jobId = job._id;
  }
  const emailField = form.published.fields.find((f) => f.type === "email");
  const email = emailField ? String(answers[emailField.key]).toLowerCase() : "";
  const title = text(answers.name || answers.full_name || email || form.published.title, 180);
  if (email && await Record.exists({ workspaceId: form.workspaceId, formId: form._id, email, jobId: jobId || null, kind: form.recordKind }))
    return res.status(200).json({ success: true, message: form.published.thankYou });
  await Record.create({ workspaceId: form.workspaceId, kind: form.recordKind, title, email, formId: form._id, jobId,
    applicantId: req.user?._id, stage: "New", source: "Published form", details: { answers, formVersion: form.version } });
  res.status(201).json({ success: true, message: form.published.thankYou });
}));
router.get("/mine/applications", protect, wrap(async (req, res) => {
  const records = await Record.find({ applicantId: req.user._id, kind: "candidate" }).select("stage createdAt jobId workspaceId").populate("jobId", "title").populate("workspaceId", "name slug").lean();
  res.json({ success: true, records });
}));
router.get("/admin/overview", protect, adminOnly, wrap(async (_req, res) => {
  const workspaces = await Workspace.find().select("name slug template ownerId createdAt sitePublished paused").populate("ownerId", "fullName email").sort({ createdAt: -1 }).limit(500).lean();
  const counts = await Record.aggregate([{ $group: { _id: { workspace: "$workspaceId", kind: "$kind" }, count: { $sum: 1 } } }]);
  const formCounts = await Form.aggregate([{ $group: { _id: "$workspaceId", count: { $sum: 1 } } }]);
  res.json({ success: true, workspaces, counts, formCounts });
}));
router.patch("/admin/workspaces/:id", protect, adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.id) || typeof req.body.paused !== "boolean") return fail(res, 400, "Choose a workspace and status");
  const workspace = await Workspace.findByIdAndUpdate(req.params.id, { paused: req.body.paused }, { new: true });
  if (!workspace) return fail(res, 404, "Workspace not found");
  res.json({ success: true });
}));
router.get("/workspaces", protect, wrap(async (req, res) => {
  const workspaces = await Workspace.find({ $or: [{ ownerId: req.user._id }, { "members.userId": req.user._id }] }).select("-siteRevisions").sort({ updatedAt: -1 }).lean();
  res.json({ success: true, workspaces });
}));
router.post("/workspaces", protect, wrap(async (req, res) => {
  const name = text(req.body.name, 120), template = Object.hasOwn(templates, req.body.template) ? req.body.template : "recruitment";
  if (!name) return fail(res, 400, "Workspace name is required");
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "workspace";
  const workspace = await Workspace.create({ ownerId: req.user._id, name, template, slug: slug + "-" + new (require("mongoose").Types.ObjectId)().toString().slice(-8), stages: templates[template] });
  res.status(201).json({ success: true, workspace });
}));
router.use("/workspaces/:workspaceId", protect, wrap(workspaceFor));
router.get("/workspaces/:workspaceId/export", editor, wrap(async (req, res) => {
  const ExcelJS = require("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("CRM records");
  sheet.columns = ["Type", "Title", "Email", "Stage", "Source", "Job ID", "Details", "Created"].map((key) => ({ header: key, key, width: 24 }));
  sheet.getRow(1).font = { bold: true };
  const cursor = Record.find({ workspaceId: req.workspace._id }).sort({ createdAt: -1 }).lean().cursor();
  for await (const r of cursor) sheet.addRow({ Type: r.kind, Title: r.title, Email: r.email || "", Stage: r.stage,
    Source: r.source || "", "Job ID": String(r.jobId || ""), Details: JSON.stringify(r.details || {}), Created: r.createdAt });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="savitri-crm-records.xlsx"');
  await workbook.xlsx.write(res); res.end();
}));
router.patch("/workspaces/:workspaceId", owner, wrap(async (req, res) => {
  if (req.body.name) req.workspace.name = text(req.body.name, 120);
  if (Array.isArray(req.body.stages)) {
    const list = [...new Set(req.body.stages.map((s) => text(s, 80)).filter(Boolean))].slice(0, 20);
    if (!list.includes("New")) return fail(res, 400, "Keep the New stage for incoming forms");
    req.workspace.stages = list;
  }
  await req.workspace.save(); res.json({ success: true, workspace: req.workspace });
}));
router.post("/workspaces/:workspaceId/members", owner, wrap(async (req, res) => {
  const user = await User.findOne({ email: text(req.body.email, 254).toLowerCase() }).select("_id fullName email");
  if (!user) return fail(res, 404, "Ask this member to register a Savitri account first");
  if (String(user._id) === String(req.workspace.ownerId)) return fail(res, 400, "This account owns the workspace");
  const role = req.body.role === "reviewer" ? "reviewer" : "recruiter";
  req.workspace.members = req.workspace.members.filter((m) => String(m.userId) !== String(user._id));
  req.workspace.members.push({ userId: user._id, role });
  await req.workspace.save(); res.json({ success: true, workspace: req.workspace });
}));
router.delete("/workspaces/:workspaceId/members/:id", owner, wrap(async (req, res) => {
  req.workspace.members = req.workspace.members.filter((m) => String(m.userId) !== req.params.id);
  await req.workspace.save(); res.json({ success: true });
}));
router.get("/workspaces/:workspaceId/overview", wrap(async (req, res) => {
  const workspaceId = req.workspace._id;
  const [records, forms] = await Promise.all([
    Record.find({ workspaceId }).sort({ createdAt: -1 }).limit(1000).lean(),
    Form.find({ workspaceId }).sort({ updatedAt: -1 }).lean(),
  ]);
  const counts = await Record.aggregate([{ $match: { workspaceId } }, { $group: { _id: { kind: "$kind", stage: "$stage" }, count: { $sum: 1 } } }]);
  res.json({ success: true, workspace: req.workspace, records, forms, counts, recordLimit: 1000, totalRecords: await Record.countDocuments({ workspaceId }) });
}));
router.post("/workspaces/:workspaceId/forms", editor, wrap(async (req, res) => {
  const draft = formInput(req.body.draft);
  const recordKind = ["candidate", "lead", "contact"].includes(req.body.recordKind) ? req.body.recordKind : "candidate";
  const form = await Form.create({ workspaceId: req.workspace._id, draft, recordKind });
  res.status(201).json({ success: true, form });
}));
router.put("/workspaces/:workspaceId/forms/:id", editor, wrap(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 404, "Form not found");
  const form = await Form.findOne({ _id: req.params.id, workspaceId: req.workspace._id });
  if (!form) return fail(res, 404, "Form not found");
  form.draft = formInput(req.body.draft);
  if (req.body.publish) {
    if (!form.draft.fields.length) return fail(res, 400, "Add at least one field before publishing");
    form.published = form.draft.toObject(); form.version += 1;
  }
  if (req.body.unpublish) form.published = null;
  await form.save(); res.json({ success: true, form });
}));
router.post("/workspaces/:workspaceId/records", editor, wrap(async (req, res) => {
  const kind = ["job", "candidate", "lead", "contact", "company"].includes(req.body.kind) ? req.body.kind : "lead";
  if (!text(req.body.title)) return fail(res, 400, "Record title is required");
  const details = { description: text(req.body.description, 5000), location: text(req.body.location, 180), skills: text(req.body.skills, 1000), published: kind === "job" && req.body.published === true };
  const record = await Record.create({ workspaceId: req.workspace._id, kind, title: text(req.body.title, 180), email: text(req.body.email, 254).toLowerCase(), stage: "New", source: text(req.body.source, 160) || "Manual", details });
  res.status(201).json({ success: true, record });
}));
router.post("/workspaces/:workspaceId/import", editor, wrap(async (req, res) => {
  const rows = Array.isArray(req.body.rows) ? req.body.rows.slice(0, 500) : [];
  const kind = ["candidate", "lead", "contact", "company"].includes(req.body.kind) ? req.body.kind : "candidate";
  let imported = 0, skipped = 0;
  for (const row of rows) {
    const title = text(row.title, 180), email = text(row.email, 254).toLowerCase();
    if (!title || (email && await Record.exists({ workspaceId: req.workspace._id, kind, email }))) { skipped++; continue; }
    await Record.create({ workspaceId: req.workspace._id, kind, title, email, stage: "New", source: text(req.body.source, 160) || "CSV import", details: { description: text(row.description, 3000), location: text(row.location, 180) } });
    imported++;
  }
  res.json({ success: true, imported, skipped });
}));
router.patch("/workspaces/:workspaceId/records/:id", wrap(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 404, "Record not found");
  const record = await Record.findOne({ _id: req.params.id, workspaceId: req.workspace._id });
  if (!record) return fail(res, 404, "Record not found");
  if (record.kind === "job" && req.body.job && req.workspaceRole !== "reviewer") {
    const job = req.body.job;
    if (!text(job.title)) return fail(res, 400, "Job title is required");
    record.title = text(job.title, 180);
    record.set("details.description", text(job.description, 5000));
    record.set("details.location", text(job.location, 180));
    record.set("details.skills", text(job.skills, 1000));
    record.markModified("details");
  }
  if (req.body.stage) {
    if (req.workspaceRole === "reviewer") return fail(res, 403, "Recruiter access required");
    if (!req.workspace.stages.includes(req.body.stage)) return fail(res, 400, "Unknown stage");
    record.stage = req.body.stage;
    record.activities.push({ type: "stage", text: "Moved to " + record.stage, by: req.user._id });
  }
  if (req.body.activity) {
    const a = req.body.activity;
    if (!text(a.text, 2000)) return fail(res, 400, "Activity text is required");
    const dueAt = a.dueAt ? new Date(a.dueAt) : undefined;
    if (dueAt && Number.isNaN(dueAt.getTime())) return fail(res, 400, "Invalid date");
    record.activities.push({ type: ["note", "followup", "interview"].includes(a.type) ? a.type : "note", text: text(a.text, 2000), dueAt, by: req.user._id });
  }
  if (typeof req.body.published === "boolean" && record.kind === "job" && req.workspaceRole !== "reviewer") {
    record.set("details.published", req.body.published); record.markModified("details");
  }
  await record.save(); res.json({ success: true, record });
}));
router.put("/workspaces/:workspaceId/site", editor, wrap(async (req, res) => {
  const workspace = req.workspace;
  workspace.siteDraft = siteInput(req.body.site);
  if (req.body.publish || req.body.unpublish) {
    if (workspace.sitePublished) workspace.siteRevisions = [...workspace.siteRevisions, workspace.sitePublished].slice(-20);
    workspace.sitePublished = req.body.unpublish ? null : workspace.siteDraft;
  }
  await workspace.save(); res.json({ success: true, workspace });
}));
router.post("/workspaces/:workspaceId/site/restore", editor, wrap(async (req, res) => {
  const snapshot = req.workspace.siteRevisions[Number(req.body.index)];
  if (!snapshot) return fail(res, 404, "Revision not found");
  req.workspace.siteDraft = snapshot; await req.workspace.save();
  res.json({ success: true, workspace: req.workspace });
}));
module.exports = router;
