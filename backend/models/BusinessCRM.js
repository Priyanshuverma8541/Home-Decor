const mongoose = require("mongoose");
const { Schema } = mongoose;
const id = (ref) => ({ type: Schema.Types.ObjectId, ref });
const stages = ["New", "Review", "Shortlisted", "Interview", "Offer", "Hired", "Rejected", "On hold"];
const field = new Schema({
  key: { type: String, required: true }, label: { type: String, required: true, maxlength: 100 },
  type: { type: String, enum: ["text", "textarea", "email", "tel", "number", "date", "select", "checkbox", "url"], default: "text" },
  required: Boolean, options: [String], help: { type: String, maxlength: 300 },
}, { _id: false });
const formData = new Schema({ title: String, description: String, fields: [field], thankYou: String }, { _id: false });
const workspace = new Schema({
  ownerId: { ...id("User"), required: true, index: true }, name: { type: String, required: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true }, template: { type: String, default: "recruitment" },
  paused: { type: Boolean, default: false },
  members: [{ userId: id("User"), role: { type: String, enum: ["recruiter", "reviewer"] } }],
  stages: { type: [String], default: () => stages },
  siteDraft: { type: Schema.Types.Mixed, default: () => ({ title: "Careers", description: "", sections: [] }) },
  sitePublished: { type: Schema.Types.Mixed, default: null }, siteRevisions: { type: [Schema.Types.Mixed], default: [] },
}, { timestamps: true });
workspace.index({ "members.userId": 1 });
const form = new Schema({
  workspaceId: { ...id("BusinessCRMWorkspace"), required: true, index: true },
  draft: { type: formData, required: true }, published: { type: formData, default: null }, version: { type: Number, default: 0 },
  recordKind: { type: String, enum: ["candidate", "lead", "contact"], default: "candidate" },
}, { timestamps: true });
const record = new Schema({
  workspaceId: { ...id("BusinessCRMWorkspace"), required: true, index: true },
  kind: { type: String, enum: ["job", "candidate", "lead", "contact", "company"], required: true, index: true },
  title: { type: String, required: true, maxlength: 180 }, email: { type: String, lowercase: true, trim: true, maxlength: 254 },
  stage: { type: String, maxlength: 80 }, source: { type: String, maxlength: 160 },
  jobId: id("BusinessCRMRecord"), formId: id("BusinessCRMForm"), applicantId: id("User"),
  details: { type: Schema.Types.Mixed, default: {} },
  activities: [{ type: { type: String, enum: ["note", "followup", "interview", "stage"], default: "note" }, text: { type: String, maxlength: 2000 }, dueAt: Date, by: id("User"), at: { type: Date, default: Date.now } }],
}, { timestamps: true });
record.index({ workspaceId: 1, kind: 1, createdAt: -1 });
const professional = new Schema({
  name: { type: String, required: true, maxlength: 120 },
  title: { type: String, required: true, maxlength: 160 },
  company: { type: String, required: true, maxlength: 160 },
  category: { type: String, required: true, maxlength: 80 },
  sourceUrl: { type: String, required: true, maxlength: 1000 },
  contactUrl: { type: String, maxlength: 1000 },
  verifiedAt: Date, published: { type: Boolean, default: false },
}, { timestamps: true });
const outreach = new Schema({
  userId: { ...id("User"), required: true, index: true },
  professionalId: { ...id("BusinessCRMProfessional"), required: true },
  status: { type: String, enum: ["Saved", "Contacted", "Follow up", "Responded"], default: "Saved" },
}, { timestamps: true });
outreach.index({ userId: 1, professionalId: 1 }, { unique: true });
module.exports = {
  Workspace: mongoose.model("BusinessCRMWorkspace", workspace), Form: mongoose.model("BusinessCRMForm", form),
  Record: mongoose.model("BusinessCRMRecord", record),
  Professional: mongoose.model("BusinessCRMProfessional", professional),
  Outreach: mongoose.model("BusinessCRMOutreach", outreach), stages,
};
