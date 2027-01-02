const express = require("express");
const mongoose = require("mongoose");
const { protect, adminOnly } = require("../middleware/auth");
const IntelligenceWorkspace = require("../models/IntelligenceWorkspace");

const router = express.Router();
const clean = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const owns = (req) => ({ _id: req.params.id, ownerId: req.user._id });
const validObjectId = (value) => mongoose.isValidObjectId(value);

router.use(protect, adminOnly);

router.get("/workspaces", async (req, res, next) => {
  try {
    const workspaces = await IntelligenceWorkspace.find({ ownerId: req.user._id }).sort({ updatedAt: -1 }).limit(100).lean();
    res.json({ success: true, workspaces });
  } catch (error) { next(error); }
});

router.post("/workspaces", async (req, res, next) => {
  try {
    const name = clean(req.body?.name, 120);
    if (!name) return res.status(400).json({ success: false, message: "Give this investigation a name." });
    const workspace = await IntelligenceWorkspace.create({ ownerId: req.user._id, name, description: clean(req.body?.description, 2000) });
    res.status(201).json({ success: true, workspace });
  } catch (error) { next(error); }
});

router.get("/workspaces/:id", async (req, res, next) => {
  try {
    if (!validObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Investigation not found." });
    const workspace = await IntelligenceWorkspace.findOne(owns(req)).lean();
    if (!workspace) return res.status(404).json({ success: false, message: "Investigation not found." });
    res.json({ success: true, workspace });
  } catch (error) { next(error); }
});

router.patch("/workspaces/:id", async (req, res, next) => {
  try {
    if (!validObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Investigation not found." });
    const update = {};
    if (req.body?.name !== undefined) {
      update.name = clean(req.body.name, 120);
      if (!update.name) return res.status(400).json({ success: false, message: "Investigation name cannot be empty." });
    }
    if (req.body?.description !== undefined) update.description = clean(req.body.description, 2000);
    if (req.body?.layers && typeof req.body.layers.markers === "boolean") update["layers.markers"] = req.body.layers.markers;
    const workspace = await IntelligenceWorkspace.findOneAndUpdate(owns(req), { $set: update }, { new: true, runValidators: true });
    if (!workspace) return res.status(404).json({ success: false, message: "Investigation not found." });
    res.json({ success: true, workspace });
  } catch (error) { next(error); }
});

router.delete("/workspaces/:id", async (req, res, next) => {
  try {
    if (!validObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Investigation not found." });
    const workspace = await IntelligenceWorkspace.findOneAndDelete(owns(req));
    if (!workspace) return res.status(404).json({ success: false, message: "Investigation not found." });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.post("/workspaces/:id/markers", async (req, res, next) => {
  try {
    if (!validObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Investigation not found." });
    const title = clean(req.body?.title, 160);
    const latitude = Number(req.body?.latitude);
    const longitude = Number(req.body?.longitude);
    if (!title) return res.status(400).json({ success: false, message: "Add a label for this marker." });
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return res.status(400).json({ success: false, message: "Choose a valid latitude and longitude." });
    const evidenceType = ["public", "user-supplied", "inferred"].includes(req.body?.evidenceType) ? req.body.evidenceType : "public";
    const workspace = await IntelligenceWorkspace.findOne(owns(req));
    if (!workspace) return res.status(404).json({ success: false, message: "Investigation not found." });
    if (workspace.markers.length >= 1000) return res.status(400).json({ success: false, message: "This investigation has reached the 1,000 marker limit." });
    workspace.markers.push({ title, note: clean(req.body?.note, 4000), latitude, longitude, evidenceType, source: clean(req.body?.source, 500), color: /^#[0-9a-fA-F]{6}$/.test(req.body?.color || "") ? req.body.color : "#c77b3f" });
    await workspace.save();
    res.status(201).json({ success: true, marker: workspace.markers.at(-1), workspaceId: workspace._id });
  } catch (error) { next(error); }
});

router.delete("/workspaces/:id/markers/:markerId", async (req, res, next) => {
  try {
    if (!validObjectId(req.params.id) || !validObjectId(req.params.markerId)) return res.status(404).json({ success: false, message: "Marker not found." });
    const workspace = await IntelligenceWorkspace.findOne(owns(req));
    if (!workspace) return res.status(404).json({ success: false, message: "Investigation not found." });
    const marker = workspace.markers.id(req.params.markerId);
    if (!marker) return res.status(404).json({ success: false, message: "Marker not found." });
    marker.deleteOne();
    await workspace.save();
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;
