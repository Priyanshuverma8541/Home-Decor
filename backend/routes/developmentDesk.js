const { formatChatReply, CHAT_STYLE } = require("../services/chatReplyFormat");
const router = require("express").Router();
const mongoose = require("mongoose");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const axios = require("axios");
const { protect, adminOnly } = require("../middleware/auth");
const DevelopmentTask = require("../models/DevelopmentTask");
const User = require("../models/User");
const seeds = require("../services/developmentDeskSeeds");
const { ensureSeeded } = require("../services/developmentDeskSeed");
const AIConfig = require("../models/LivingsAIConfig");
const { generate } = require("../services/llmGateway");
const { cloudinary } = require("../config/cloudinary");

router.use(protect, adminOnly);

const priorities = ["Critical", "High", "Medium", "Low"];
const statuses = ["New", "Planned", "In Progress", "On Hold", "In Review", "Done", "Closed"];
const categories = ["Feature", "Bug", "Improvement", "Research", "Operations", "Documentation", "Integration", "Foundation", "Product"];
const clean = (value, max = 8000) => typeof value === "string" ? value.trim().slice(0, max) : "";
const actor = (user) => ({ actor: user?._id || null, actorName: clean(user?.fullName || user?.email || "Admin", 100) });
const addActivity = (task, user, action, field = "", from = "", to = "", note = "") => {
  task.activity.push({ ...actor(user), action, field, from: String(from || "").slice(0, 500), to: String(to || "").slice(0, 500), note: clean(note, 1000) });
  if (task.activity.length > 500) task.activity = task.activity.slice(-500);
};
const makeTaskId = () => `DD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => {
  const allowed = new Set(["application/pdf", "text/plain", "text/csv", "application/zip", "application/json", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "image/png", "image/jpeg", "image/webp"]);
  cb(allowed.has(file.mimetype) ? null : new Error("Use a PDF, Office document, text, CSV, ZIP, JSON or image attachment."), allowed.has(file.mimetype));
} });
const attachmentUpload = (req, res, next) => upload.single("file")(req, res, (error) => error ? res.status(400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? "Attachments must be 10 MB or smaller." : error.message || "Invalid attachment." }) : next());

function buildFilter(query) {
  const filter = {};
  if (query.project) filter.project = clean(query.project, 100);
  if (priorities.includes(query.priority)) filter.priority = query.priority;
  if (statuses.includes(query.status)) filter.status = query.status;
  if (query.assignee === "unassigned") filter.assignee = null;
  else if (mongoose.isValidObjectId(query.assignee)) filter.assignee = query.assignee;
  if (query.from || query.to || query.due === "overdue" || query.due === "upcoming") {
    filter.dueDate = {};
    if (query.from && !Number.isNaN(Date.parse(query.from))) filter.dueDate.$gte = new Date(query.from);
    if (query.to && !Number.isNaN(Date.parse(query.to))) { const end = new Date(query.to); end.setHours(23, 59, 59, 999); filter.dueDate.$lte = end; }
    if (query.due === "overdue") { filter.dueDate.$lt = new Date(); filter.status = { $nin: ["Done", "Closed"] }; }
    if (query.due === "upcoming") filter.dueDate.$gte = new Date();
  }
  if (query.q) { const safe = clean(query.q, 120).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); const regex = new RegExp(safe, "i"); filter.$or = [{ title: regex }, { description: regex }, { taskId: regex }, { project: regex }, { category: regex }]; }
  if (query.mine) filter.assignee = query.userId;
  if (query.completed === "true") filter.status = { $in: ["Done", "Closed"] };
  if (query.completed === "false") filter.status = { $nin: ["Done", "Closed"] };
  return filter;
}

router.get("/summary", async (_req, res, next) => {
  try {
    await ensureSeeded();
    const now = new Date();
    const [total, byStatus, byPriority, projectRows, overdue, upcoming, recentRows] = await Promise.all([
      DevelopmentTask.countDocuments(),
      DevelopmentTask.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      DevelopmentTask.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),
      DevelopmentTask.aggregate([{ $group: { _id: "$project", total: { $sum: 1 }, done: { $sum: { $cond: [{ $in: ["$status", ["Done", "Closed"]] }, 1, 0] } }, active: { $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] } } } }, { $sort: { _id: 1 } }]),
      DevelopmentTask.countDocuments({ dueDate: { $lt: now }, status: { $nin: ["Done", "Closed"] } }),
      DevelopmentTask.find({ dueDate: { $gte: now }, status: { $nin: ["Done", "Closed"] } }).sort({ dueDate: 1 }).limit(10).select("taskId title project dueDate priority status").lean(),
      DevelopmentTask.aggregate([{ $unwind: "$activity" }, { $sort: { "activity.createdAt": -1 } }, { $limit: 18 }, { $project: { taskObjectId: "$_id", taskId: 1, title: 1, project: 1, activity: 1 } }]),
    ]);
    const statusCount = Object.fromEntries(byStatus.map((row) => [row._id, row.count]));
    const priorityCount = Object.fromEntries(byPriority.map((row) => [row._id, row.count]));
    res.json({ success: true, summary: { total, pending: statuses.filter((s) => !["In Progress", "Done", "Closed"].includes(s)).reduce((n, s) => n + (statusCount[s] || 0), 0), inProgress: statusCount["In Progress"] || 0, completed: (statusCount.Done || 0) + (statusCount.Closed || 0), overdue, byStatus: statusCount, byPriority: priorityCount, projects: projectRows.map((item) => ({ name: item._id, total: item.total, done: item.done, active: item.active, percent: item.total ? Math.round(item.done / item.total * 100) : 0 })), upcoming, recentActivities: recentRows.map((item) => ({ ...item.activity, taskObjectId: item.taskObjectId, taskId: item.taskId, title: item.title, project: item.project })) } });
  } catch (error) { next(error); }
});

router.get("/assignees", async (_req, res, next) => {
  try { const users = await User.find({ role: { $in: ["admin", "developer"] }, isActive: true }).select("fullName email role").sort({ fullName: 1 }).limit(150).lean(); res.json({ success: true, users }); }
  catch (error) { next(error); }
});

router.get("/tasks", async (req, res, next) => {
  try {
    await ensureSeeded();
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 50));
    const filter = buildFilter({ ...req.query, userId: req.user._id });
    const [tasks, total] = await Promise.all([DevelopmentTask.find(filter).populate("assignee", "fullName email role").populate("dependencies", "taskId title status").sort({ dueDate: 1, priority: 1, updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), DevelopmentTask.countDocuments(filter)]);
    res.json({ success: true, tasks, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
});

router.get("/tasks/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Task not found." });
    const task = await DevelopmentTask.findById(req.params.id).populate("assignee", "fullName email role").populate("dependencies", "taskId title status").populate("comments.author", "fullName email").sort({ "activity.createdAt": -1 });
    if (!task) return res.status(404).json({ success: false, message: "Task not found." });
    res.json({ success: true, task });
  } catch (error) { next(error); }
});

router.post("/tasks", async (req, res, next) => {
  try {
    const title = clean(req.body?.title, 180);
    if (!title) return res.status(400).json({ success: false, message: "A task title is required." });
    const priority = priorities.includes(req.body.priority) ? req.body.priority : "Medium";
    const status = statuses.includes(req.body.status) ? req.body.status : "New";
    const dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
    if (dueDate && Number.isNaN(dueDate.getTime())) return res.status(400).json({ success: false, message: "Enter a valid due date." });
    if (req.body.assignee && !mongoose.isValidObjectId(req.body.assignee)) return res.status(400).json({ success: false, message: "Select an active admin or developer as assignee." });
    const assignee = req.body.assignee || null;
    if (assignee && !await User.exists({ _id: assignee, isActive: true, role: { $in: ["admin", "developer"] } })) return res.status(400).json({ success: false, message: "Select an active admin or developer as assignee." });
    const deps = Array.isArray(req.body.dependencies) ? req.body.dependencies.filter((id) => mongoose.isValidObjectId(id)).map(String) : [];
    if (deps.length && await DevelopmentTask.countDocuments({ _id: { $in: deps } }) !== new Set(deps).size) return res.status(400).json({ success: false, message: "One or more dependencies could not be found." });
    const task = new DevelopmentTask({ taskId: makeTaskId(), title, description: clean(req.body.description), project: clean(req.body.project, 100) || "Platform", category: categories.includes(req.body.category) ? req.body.category : "Feature", priority, status, assignee, dueDate, dependencies: [...new Set(deps)], completionNotes: clean(req.body.completionNotes, 4000), completedAt: status === "Done" ? new Date() : null, closedAt: status === "Closed" ? new Date() : null, createdBy: req.user._id });
    addActivity(task, req.user, "created", "status", "", status);
    if (assignee) addActivity(task, req.user, "assigned", "assignee", "", String(assignee));
    await task.save();
    const saved = await DevelopmentTask.findById(task._id).populate("assignee", "fullName email role").populate("dependencies", "taskId title status").lean();
    res.status(201).json({ success: true, task: saved });
  } catch (error) { next(error); }
});

router.patch("/tasks/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Task not found." });
    const task = await DevelopmentTask.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found." });
    const body = req.body || {};
    if (body.title !== undefined) { const value = clean(body.title, 180); if (!value) return res.status(400).json({ success: false, message: "Task title cannot be empty." }); if (value !== task.title) { addActivity(task, req.user, "updated", "title", task.title, value); task.title = value; } }
    if (body.description !== undefined) task.description = clean(body.description);
    if (body.project !== undefined) task.project = clean(body.project, 100) || "Platform";
    if (body.category !== undefined) { if (!categories.includes(body.category)) return res.status(400).json({ success: false, message: "Choose a valid task category." }); task.category = body.category; }
    if (body.priority !== undefined) { if (!priorities.includes(body.priority)) return res.status(400).json({ success: false, message: "Choose a valid priority." }); if (body.priority !== task.priority) { addActivity(task, req.user, "priority_changed", "priority", task.priority, body.priority); task.priority = body.priority; } }
    if (body.status !== undefined) { if (!statuses.includes(body.status)) return res.status(400).json({ success: false, message: "Choose a valid task status." }); if (body.status !== task.status) { addActivity(task, req.user, body.status === "Done" || body.status === "Closed" ? "completed" : task.status === "Done" || task.status === "Closed" ? "reopened" : "status_changed", "status", task.status, body.status, body.completionNotes || ""); task.status = body.status; if (body.status === "Done") { task.completedAt = new Date(); task.closedAt = null; } if (body.status === "Closed") task.closedAt = new Date(); if (!['Done', 'Closed'].includes(body.status)) { task.completedAt = null; task.closedAt = null; } } }
    if (body.assignee !== undefined) { if (body.assignee && !mongoose.isValidObjectId(body.assignee)) return res.status(400).json({ success: false, message: "Select an active admin or developer as assignee." }); const next = body.assignee ? String(body.assignee) : null; if (next && !await User.exists({ _id: next, isActive: true, role: { $in: ["admin", "developer"] } })) return res.status(400).json({ success: false, message: "Select an active admin or developer as assignee." }); if (String(task.assignee || "") !== String(next || "")) { const names = await User.find({ _id: { $in: [task.assignee, next].filter(Boolean) } }).select("_id fullName email").lean(); const nameById = new Map(names.map((user) => [String(user._id), user.fullName || user.email])); addActivity(task, req.user, "assigned", "assignee", nameById.get(String(task.assignee)) || "Unassigned", nameById.get(String(next)) || "Unassigned"); task.assignee = next; } }
    if (body.dueDate !== undefined) { const next = body.dueDate ? new Date(body.dueDate) : null; if (next && Number.isNaN(next.getTime())) return res.status(400).json({ success: false, message: "Enter a valid due date." }); if (String(task.dueDate || "") !== String(next || "")) addActivity(task, req.user, "updated", "dueDate", task.dueDate?.toISOString?.() || "None", next?.toISOString?.() || "None"); task.dueDate = next; }
    if (body.dependencies !== undefined) {
      const deps = Array.isArray(body.dependencies) ? [...new Set(body.dependencies.map(String))] : [];
      if (deps.includes(String(task._id))) return res.status(400).json({ success: false, message: "A task cannot depend on itself." });
      if (deps.some((id) => !mongoose.isValidObjectId(id)) || (deps.length && await DevelopmentTask.countDocuments({ _id: { $in: deps } }) !== deps.length)) return res.status(400).json({ success: false, message: "One or more dependencies could not be found." });
      const visited = new Set(); let pending = deps;
      while (pending.length) {
        if (pending.includes(String(task._id))) return res.status(400).json({ success: false, message: "These dependencies would create a cycle." });
        const batch = pending.filter((id) => !visited.has(id)); pending = []; batch.forEach((id) => visited.add(id));
        const linked = batch.length ? await DevelopmentTask.find({ _id: { $in: batch } }).select("dependencies").lean() : [];
        for (const linkedTask of linked) for (const id of linkedTask.dependencies || []) if (!visited.has(String(id))) pending.push(String(id));
      }
      task.dependencies = deps;
    }
    if (body.completionNotes !== undefined) task.completionNotes = clean(body.completionNotes, 4000);
    await task.save();
    const saved = await DevelopmentTask.findById(task._id).populate("assignee", "fullName email role").populate("dependencies", "taskId title status").lean();
    res.json({ success: true, task: saved });
  } catch (error) { next(error); }
});

router.post("/tasks/:id/comments", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Task not found." });
    const content = clean(req.body?.content, 4000);
    if (!content) return res.status(400).json({ success: false, message: "Write a comment first." });
    const task = await DevelopmentTask.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found." });
    const comment = { author: req.user._id, authorName: clean(req.user.fullName || req.user.email || "Admin", 100), content };
    task.comments.push(comment); addActivity(task, req.user, "commented", "comment", "", "", content.slice(0, 300)); await task.save();
    res.status(201).json({ success: true, comment: task.comments.at(-1) });
  } catch (error) { next(error); }
});

router.post("/tasks/:id/attachments", attachmentUpload, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Task not found." });
    if (!req.file) return res.status(400).json({ success: false, message: "Choose a supported file up to 10 MB." });
    const task = await DevelopmentTask.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found." });
    let storage = "local", storageKey;
    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
      storage = "cloudinary";
      storageKey = await new Promise((resolve, reject) => { const stream = cloudinary.uploader.upload_stream({ resource_type: "raw", type: "authenticated", folder: "savitri-livings/development-desk", public_id: `${Date.now()}-${crypto.randomBytes(5).toString("hex")}-${path.basename(req.file.originalname, path.extname(req.file.originalname)).replace(/[^a-z0-9_-]/gi, "-")}` }, (error, result) => error ? reject(error) : resolve(result.public_id)); stream.end(req.file.buffer); });
    } else {
      const dir = path.join(__dirname, "..", "private_uploads", "development-desk"); await fs.promises.mkdir(dir, { recursive: true });
      storageKey = `${Date.now()}-${crypto.randomBytes(5).toString("hex")}${path.extname(req.file.originalname).toLowerCase()}`; await fs.promises.writeFile(path.join(dir, storageKey), req.file.buffer);
    }
    const attachment = { name: path.basename(req.file.originalname).slice(0, 180), mimeType: req.file.mimetype, size: req.file.size, uploadedBy: req.user._id, storage, storageKey };
    task.attachments.push(attachment); const savedAttachment = task.attachments.at(-1); savedAttachment.url = `/api/development-desk/tasks/${task._id}/attachments/${savedAttachment._id}/download`;
    addActivity(task, req.user, "attachment_added", "attachment", "", savedAttachment.name); await task.save();
    res.status(201).json({ success: true, attachment: savedAttachment });
  } catch (error) { next(error); }
});

router.get("/tasks/:id/attachments/:attachmentId/download", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.attachmentId)) return res.status(404).json({ success: false, message: "Attachment not found." });
    const task = await DevelopmentTask.findById(req.params.id).select("attachments").lean();
    const attachment = task?.attachments?.find((item) => String(item._id) === req.params.attachmentId);
    if (!attachment) return res.status(404).json({ success: false, message: "Attachment not found." });
    if (attachment.storage === "cloudinary") {
      const extension = path.extname(attachment.name).slice(1).toLowerCase();
      const url = cloudinary.utils.private_download_url(attachment.storageKey, extension, { resource_type: "raw", type: "authenticated", expires_at: Math.floor(Date.now() / 1000) + 60, attachment: true });
      const remote = await axios.get(url, { responseType: "stream", timeout: 15000, maxContentLength: 12 * 1024 * 1024 });
      res.setHeader("Content-Type", attachment.mimeType || "application/octet-stream");
      res.setHeader("Content-Disposition", `attachment; filename="${path.basename(attachment.name).replace(/["\\\r\n]/g, "_")}"`);
      return remote.data.pipe(res);
    }
    const fileName = path.basename(attachment.storageKey || "");
    if (!fileName || fileName !== attachment.storageKey) return res.status(404).json({ success: false, message: "Attachment file not found." });
    return res.download(path.join(__dirname, "..", "private_uploads", "development-desk", fileName), attachment.name);
  } catch (error) { next(error); }
});

router.delete("/tasks/:id/attachments/:attachmentId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.attachmentId)) return res.status(404).json({ success: false, message: "Attachment not found." });
    const task = await DevelopmentTask.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found." });
    const attachment = task.attachments.id(req.params.attachmentId);
    if (!attachment) return res.status(404).json({ success: false, message: "Attachment not found." });
    addActivity(task, req.user, "attachment_removed", "attachment", attachment.name, "");
    if (attachment.storage === "cloudinary" && attachment.storageKey) await cloudinary.uploader.destroy(attachment.storageKey, { resource_type: "raw", type: "authenticated" }).catch(() => {});
    if (attachment.storage === "local" && attachment.storageKey) await fs.promises.unlink(path.join(__dirname, "..", "private_uploads", "development-desk", path.basename(attachment.storageKey))).catch(() => {});
    attachment.deleteOne(); await task.save();
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.post("/assistant", async (req, res, next) => {
  try {
    await ensureSeeded();
    const prompt = clean(req.body?.message, 1200);
    if (!prompt) return res.status(400).json({ success: false, message: "Enter a Development Desk question." });
    const createMatch = prompt.match(/\b(?:create|add|make|open)\s+(?:a\s+)?task(?:\s+(?:for|to)|\s*:\s*)\s*(.+)$/i);
    if (createMatch) {
      const title = clean(createMatch[1].replace(/[.!?]+$/, ""), 180);
      if (!title) return res.status(400).json({ success: false, message: "Give the new task a title." });
      const priority = /critical|urgent|blocker/i.test(prompt) ? "Critical" : /high priority/i.test(prompt) ? "High" : /low priority/i.test(prompt) ? "Low" : "Medium";
      const projects = [...new Set(seeds.map((item) => item.project))]; const project = projects.find((item) => prompt.toLowerCase().includes(item.toLowerCase())) || "Platform";
      const task = new DevelopmentTask({ taskId: makeTaskId(), title, description: "Created from an authorized Development Desk AI request.", project, priority, status: "New", createdBy: req.user._id });
      addActivity(task, req.user, "created", "status", "", "New", "Created through Development Desk AI"); await task.save();
      return res.status(201).json({ success: true, operation: "created", answer: `Created ${task.taskId}: ${task.title} (${task.priority}, ${task.project}).`, tasks: [task] });
    }
    const filter = {};
    if (/\bcritical\b/i.test(prompt)) filter.priority = "Critical"; else if (/\bhigh[- ]priority|\bhigh priority/i.test(prompt)) filter.priority = "High"; else if (/\bmedium priority/i.test(prompt)) filter.priority = "Medium"; else if (/\blow[- ]priority|\blow priority/i.test(prompt)) filter.priority = "Low";
    if (/\b(on hold|blocked|blockers?)\b/i.test(prompt)) filter.status = "On Hold";
    if (/\b(done|completed|closed)\b/i.test(prompt)) filter.status = { $in: ["Done", "Closed"] };
    else if (/\bpending|not started|to do\b/i.test(prompt)) filter.status = { $in: ["New", "Planned", "On Hold"] };
    const project = [...new Set(seeds.map((item) => item.project))].find((item) => prompt.toLowerCase().includes(item.toLowerCase()));
    if (project) filter.project = project;
    const textSearch = prompt.replace(/\b(show|list|find|what|is|are|pending|for|the|summari[sz]e|progress|tasks?|task|in|my|with|high[- ]priority|critical|blocked|development|desk|on hold|completed|done)\b/gi, " ").replace(/[^a-z0-9 -]/gi, " ").trim();
    if (textSearch) { const terms = textSearch.split(/\s+/).filter((term) => term.length > 2).slice(0, 6); if (terms.length) filter.$or = terms.map((term) => ({ $or: [{ title: new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }, { project: new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }, { description: new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }] })); }
    const tasks = await DevelopmentTask.find(filter).populate("assignee", "fullName").sort({ priority: 1, dueDate: 1, updatedAt: -1 }).limit(30).lean();
    const actual = tasks.map((task) => ({ taskId: task.taskId, title: task.title, project: task.project, priority: task.priority, status: task.status, dueDate: task.dueDate, assignee: task.assignee?.fullName || "Unassigned", completionNotes: task.completionNotes }));
    let answer = actual.length ? `${actual.length} matching task${actual.length === 1 ? "" : "s"} from current Development Desk records.` : "No tasks match those filters in the current Development Desk records.";
    const config = await AIConfig.findOne({ key: "global" }).lean().catch(() => null);
    if (actual.length && config?.enabled !== false) {
      try {
        const result = await generate({ provider: config?.provider || process.env.LIVINGS_AI_PROVIDER || "gemini", model: config?.model, systemPrompt: CHAT_STYLE + " Answer the admin's Development Desk request using only the supplied live task records. Do not infer progress, dates, owners, or status not present. If a field is missing, say it is not set. Be concise.", messages: [{ role: "user", content: `Question: ${prompt}\nActual task records: ${JSON.stringify(actual)}` }], temperature: 0.1, maxOutputTokens: 600, timeoutMs: 20000 });
        if (result.text) answer = formatChatReply(result.text).text;
      } catch { /* exact database results remain available when the LLM is offline */ }
    }
    res.json({ success: true, operation: "query", answer, tasks: actual });
  } catch (error) { next(error); }
});

module.exports = router;
