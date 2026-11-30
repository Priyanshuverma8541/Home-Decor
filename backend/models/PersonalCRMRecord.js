const mongoose = require("mongoose");

const personalCRMRecordSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  kind: { type: String, enum: ["contact", "tracker"], required: true, index: true },
  title: { type: String, trim: true, required: true, maxlength: 120 },
  category: { type: String, trim: true, maxlength: 80, default: "" },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
  phone: { type: String, trim: true, maxlength: 24, default: "" },
  company: { type: String, trim: true, maxlength: 120, default: "" },
  status: { type: String, trim: true, maxlength: 40, default: "New" },
  notes: { type: String, trim: true, maxlength: 4000, default: "" },
  dueAt: { type: Date, default: null },
  fields: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

personalCRMRecordSchema.index({ ownerId: 1, kind: 1, updatedAt: -1 });
module.exports = mongoose.model("PersonalCRMRecord", personalCRMRecordSchema);
