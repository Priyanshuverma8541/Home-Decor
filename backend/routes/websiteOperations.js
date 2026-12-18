const router = require("express").Router();
const mongoose = require("mongoose");
const { protect, adminOnly } = require("../middleware/auth");
const WebsiteTodo = require("../models/WebsiteTodo");
const AIConfig = require("../models/LivingsAIConfig");

router.use(protect, adminOnly);

router.get("/health", async (_req, res) => {
  const started = Date.now();
  const siteUrl = process.env.PUBLIC_SITE_URL || "https://savitrilivings.vercel.app";
  const checks = [{ name: "Admin API", status: "healthy", latencyMs: Date.now() - started }];
  checks.push({ name: "Database", status: mongoose.connection.readyState === 1 ? "healthy" : mongoose.connection.readyState === 2 ? "checking" : "unavailable", detail: mongoose.connection.readyState === 1 ? "Connected" : "Database connection is not ready" });
  try {
    const response = await fetch(siteUrl, { method: "HEAD", signal: AbortSignal.timeout(5000), redirect: "follow" });
    checks.push({ name: "Public website", status: response.ok ? "healthy" : "degraded", httpStatus: response.status, latencyMs: Date.now() - started, url: siteUrl });
  } catch {
    checks.push({ name: "Public website", status: "unavailable", detail: "Could not reach the configured public website", url: siteUrl });
  }
  try {
    const config = await AIConfig.findOne({ key: "global" }).select("enabled provider model").lean();
    checks.push({ name: "LivingsAI", status: config?.enabled === false ? "paused" : "configured", provider: config?.provider || process.env.LIVINGS_AI_PROVIDER || "gemini", model: config?.model || "Provider default" });
  } catch { checks.push({ name: "LivingsAI", status: "unknown", detail: "Could not read AI configuration" }); }
  res.json({ success: true, checkedAt: new Date(), checks });
});

router.get("/todos", async (_req, res, next) => {
  try { res.json({ success: true, todos: await WebsiteTodo.find().sort({ status: 1, priority: -1, updatedAt: -1 }).limit(200).lean() }); }
  catch (error) { next(error); }
});

router.post("/todos", async (req, res, next) => {
  try {
    const title = String(req.body?.title || "").trim();
    const route = String(req.body?.route || "/").trim();
    if (!title) return res.status(400).json({ success: false, message: "Enter a task title." });
    if (!route.startsWith("/") || route.startsWith("//") || route.includes("..")) return res.status(400).json({ success: false, message: "Use a site route that begins with /." });
    const todo = await WebsiteTodo.create({ title: title.slice(0, 160), notes: String(req.body?.notes || "").trim().slice(0, 1000), route: route.slice(0, 240), priority: ["low", "normal", "high"].includes(req.body?.priority) ? req.body.priority : "normal", createdBy: req.user._id });
    res.status(201).json({ success: true, todo });
  } catch (error) { next(error); }
});

router.patch("/todos/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Task not found." });
    const todo = await WebsiteTodo.findById(req.params.id);
    if (!todo) return res.status(404).json({ success: false, message: "Task not found." });
    if (req.body?.status !== undefined) {
      if (!["todo", "doing", "done"].includes(req.body.status)) return res.status(400).json({ success: false, message: "Invalid task status." });
      todo.status = req.body.status; todo.completedAt = todo.status === "done" ? new Date() : null;
    }
    if (req.body?.title !== undefined) todo.title = String(req.body.title).trim().slice(0, 160);
    if (req.body?.route !== undefined) {
      const route = String(req.body.route).trim();
      if (!route.startsWith("/") || route.startsWith("//") || route.includes("..")) return res.status(400).json({ success: false, message: "Use a site route that begins with /." });
      todo.route = route.slice(0, 240);
    }
    if (req.body?.priority !== undefined && ["low", "normal", "high"].includes(req.body.priority)) todo.priority = req.body.priority;
    await todo.save(); res.json({ success: true, todo });
  } catch (error) { next(error); }
});

router.delete("/todos/:id", async (req, res, next) => {
  try { const result = await WebsiteTodo.deleteOne({ _id: req.params.id }); res.json({ success: true, deleted: result.deletedCount === 1 }); }
  catch (error) { next(error); }
});

module.exports = router;
