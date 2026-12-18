const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  notes: { type: String, trim: true, maxlength: 1000, default: "" },
  route: { type: String, trim: true, maxlength: 240, default: "/" },
  status: { type: String, enum: ["todo", "doing", "done"], default: "todo", index: true },
  priority: { type: String, enum: ["low", "normal", "high"], default: "normal" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.models.WebsiteTodo || mongoose.model("WebsiteTodo", schema);
