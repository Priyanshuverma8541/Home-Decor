const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  authorName: { type: String, trim: true, maxlength: 100, required: true },
  content: { type: String, trim: true, maxlength: 4000, required: true },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const activitySchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  actorName: { type: String, trim: true, maxlength: 100, default: "System" },
  action: { type: String, trim: true, maxlength: 60, required: true },
  field: { type: String, trim: true, maxlength: 40, default: "" },
  from: { type: String, trim: true, maxlength: 500, default: "" },
  to: { type: String, trim: true, maxlength: 500, default: "" },
  note: { type: String, trim: true, maxlength: 1000, default: "" },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const attachmentSchema = new mongoose.Schema({
  name: { type: String, trim: true, maxlength: 180, required: true },
  url: { type: String, trim: true, maxlength: 1000, required: true },
  mimeType: { type: String, trim: true, maxlength: 120, default: "application/octet-stream" },
  size: { type: Number, min: 0, default: 0 },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  uploadedAt: { type: Date, default: Date.now },
  storage: { type: String, enum: ["local", "cloudinary"], default: "local" },
  storageKey: { type: String, trim: true, maxlength: 500, default: "" },
}, { _id: true });

const schema = new mongoose.Schema({
  taskId: { type: String, trim: true, uppercase: true, unique: true, required: true, index: true },
  seedKey: { type: String, trim: true, unique: true, sparse: true, index: true },
  title: { type: String, trim: true, maxlength: 180, required: true },
  description: { type: String, trim: true, maxlength: 8000, default: "" },
  project: { type: String, trim: true, maxlength: 100, default: "Platform" },
  category: { type: String, trim: true, maxlength: 80, default: "Feature" },
  priority: { type: String, enum: ["Critical", "High", "Medium", "Low"], default: "Medium", index: true },
  status: { type: String, enum: ["New", "Planned", "In Progress", "On Hold", "In Review", "Done", "Closed"], default: "Planned", index: true },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  dueDate: { type: Date, default: null, index: true },
  dependencies: [{ type: mongoose.Schema.Types.ObjectId, ref: "DevelopmentTask" }],
  comments: { type: [commentSchema], default: [] },
  attachments: { type: [attachmentSchema], default: [] },
  activity: { type: [activitySchema], default: [] },
  completionNotes: { type: String, trim: true, maxlength: 4000, default: "" },
  completedAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  closedAt: { type: Date, default: null },
}, { timestamps: true });

schema.index({ project: 1, status: 1, priority: 1, dueDate: 1 });
schema.index({ title: "text", description: "text", taskId: "text", project: "text" });
schema.index({ updatedAt: -1 });
schema.index({ "activity.createdAt": -1 });

module.exports = mongoose.models.DevelopmentTask || mongoose.model("DevelopmentTask", schema);
