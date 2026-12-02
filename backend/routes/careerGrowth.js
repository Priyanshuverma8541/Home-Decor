const router = require("express").Router();
const { protect, optionalProtect, adminOnly } = require("../middleware/auth");
const CareerCompany = require("../models/CareerCompany");
const CareerJob = require("../models/CareerJob");
const CareerApplication = require("../models/CareerApplication");
const SavinexaJob = require("../modules/savinexa/models/SavinexaJob");
const directory = require("../data/careerCompanySeed.json");

const companyFields = ["name", "sector", "industryLabel", "sectorLabel", "description", "officialWebsite", "careersUrl", "linkedinCompanyUrl", "officialContactUrl", "officeLocations", "locations", "techStacks", "engagementTypes", "roleTypes", "sourceName", "sourceUrl", "additionalSourceUrls", "sourceCheckedAt", "sourceNotes", "active"];
const jobFields = ["companyId", "companyName", "title", "location", "workMode", "experienceMinYears", "experienceMaxYears", "qualification", "skills", "employmentType", "description", "applicationUrl", "sourceUrl", "sourceType", "publishedAt", "deadlineAt", "verifiedAt", "status"];
const applicationFields = ["jobId", "companyId", "companyName", "roleTitle", "location", "applicationUrl", "source", "stage", "appliedAt", "nextFollowUpAt", "deadlineAt", "notes"];
const pick = (body, fields) => Object.fromEntries(fields.filter((key) => Object.hasOwn(body || {}, key)).map((key) => [key, body[key]]));
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const validHttpUrl = (value) => { if (!value) return true; try { return ["http:", "https:"].includes(new URL(value).protocol); } catch { return false; } };
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.get("/summary", optionalProtect, async (_req, res, next) => {
  try {
    const [companies, verifiedOpenJobs, savinexaJobs] = await Promise.all([
      CareerCompany.countDocuments({ active: true }),
      CareerJob.countDocuments({ status: "open", $or: [{ deadlineAt: { $exists: false } }, { deadlineAt: null }, { deadlineAt: { $gte: new Date() } }] }),
      SavinexaJob.countDocuments({ status: "published" }),
    ]);
    res.json({ success: true, summary: { companies, openJobs: verifiedOpenJobs + savinexaJobs } });
  } catch (error) { next(error); }
});

router.get("/companies", async (req, res, next) => {
  try {
    const query = { active: true };
    const search = String(req.query.search || "").trim().slice(0, 100);
    const conditions = [];
    if (search) conditions.push({ $or: ["name", "description", "industryLabel", "sectorLabel"].map((field) => ({ [field]: { $regex: escapeRegex(search), $options: "i" } })) });
    if (req.query.sector && req.query.sector !== "all") query.sector = String(req.query.sector).slice(0, 60);
    if (req.query.location && req.query.location !== "all") { const location = escapeRegex(String(req.query.location).slice(0, 60)); conditions.push({ $or: [{ locations: { $regex: location, $options: "i" } }, { officeLocations: { $regex: location, $options: "i" } }] }); }
    if (conditions.length) query.$and = conditions;
    if (req.query.techStack && req.query.techStack !== "all") query.techStacks = String(req.query.techStack).slice(0, 80);
    if (req.query.engagementType && req.query.engagementType !== "all") query.engagementTypes = String(req.query.engagementType).slice(0, 80);
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(60, Number.parseInt(req.query.limit, 10) || 24));
    const [companies, total] = await Promise.all([CareerCompany.find(query).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(), CareerCompany.countDocuments(query)]);
    res.json({ success: true, companies, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
});

router.post("/companies/import-starter", protect, adminOnly, async (req, res, next) => {
  try {
    const ops = directory.map((company) => ({ updateOne: { filter: { name: company.name }, update: { $setOnInsert: { ...company, createdBy: req.user._id } , $set: { updatedBy: req.user._id } }, upsert: true } }));
    const result = await CareerCompany.bulkWrite(ops, { ordered: false });
    res.json({ success: true, imported: result.upsertedCount, alreadyPresent: result.matchedCount, total: directory.length });
  } catch (error) { next(error); }
});
router.post("/companies", protect, adminOnly, async (req, res, next) => {
  try {
    const data = pick(req.body, companyFields);
    if (!data.name) return fail(res, 400, "Company name is required");
    if (![data.officialWebsite, data.careersUrl, data.linkedinCompanyUrl, data.officialContactUrl, data.sourceUrl].every(validHttpUrl)) return fail(res, 400, "Company links must use http or https");
    const company = await CareerCompany.create({ ...data, createdBy: req.user._id, updatedBy: req.user._id });
    res.status(201).json({ success: true, company });
  } catch (error) { if (error.code === 11000) return fail(res, 409, "That company is already in the directory"); next(error); }
});
router.patch("/companies/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const data = pick(req.body, companyFields);
    if (![data.officialWebsite, data.careersUrl, data.linkedinCompanyUrl, data.officialContactUrl, data.sourceUrl].every(validHttpUrl)) return fail(res, 400, "Company links must use http or https");
    const company = await CareerCompany.findByIdAndUpdate(req.params.id, { $set: { ...data, updatedBy: req.user._id } }, { new: true, runValidators: true });
    if (!company) return fail(res, 404, "Company not found");
    res.json({ success: true, company });
  } catch (error) { next(error); }
});

router.get("/jobs", async (req, res, next) => {
  try {
    const query = { status: "open", $or: [{ deadlineAt: { $exists: false } }, { deadlineAt: null }, { deadlineAt: { $gte: new Date() } }] };
    if (req.query.search) query.$text = { $search: String(req.query.search).slice(0, 100) };
    const [verifiedJobs, savinexaJobs] = await Promise.all([
      CareerJob.find(query).populate("companyId", "name officialWebsite careersUrl").sort({ verifiedAt: -1 }).limit(200).lean(),
      SavinexaJob.find({ status: "published" }).select("title department location employmentType description requirements createdAt").sort({ createdAt: -1 }).limit(100).lean(),
    ]);
    const linked = savinexaJobs.map((job) => ({ _id: `savinexa-${job._id}`, companyName: "Savitri Livings · SaviNexa", title: job.title, location: job.location || "Kolkata / Remote", workMode: "not specified", employmentType: job.employmentType, description: job.description, skills: job.requirements || [], applicationUrl: `/savitri-savinexa?role=${encodeURIComponent(job.title)}`, sourceUrl: "/savitri-savinexa", sourceType: "savinexa", verifiedAt: job.createdAt }));
    res.json({ success: true, jobs: [...linked, ...verifiedJobs], sources: { savinexa: savinexaJobs.length, verifiedListings: verifiedJobs.length } });
  } catch (error) { next(error); }
});
router.post("/jobs", protect, adminOnly, async (req, res, next) => {
  try {
    const data = pick(req.body, jobFields);
    if (!data.companyName || !data.title || !data.applicationUrl) return fail(res, 400, "Company, role title and application link are required");
    if (!validHttpUrl(data.applicationUrl) || !validHttpUrl(data.sourceUrl)) return fail(res, 400, "Job links must use http or https");
    const job = await CareerJob.create({ ...data, createdBy: req.user._id, updatedBy: req.user._id });
    res.status(201).json({ success: true, job });
  } catch (error) { next(error); }
});
router.patch("/jobs/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const data = pick(req.body, jobFields);
    if (!validHttpUrl(data.applicationUrl) || !validHttpUrl(data.sourceUrl)) return fail(res, 400, "Job links must use http or https");
    const job = await CareerJob.findByIdAndUpdate(req.params.id, { $set: { ...data, updatedBy: req.user._id } }, { new: true, runValidators: true });
    if (!job) return fail(res, 404, "Career listing not found");
    res.json({ success: true, job });
  } catch (error) { next(error); }
});

router.get("/applications", protect, async (req, res, next) => {
  try {
    const query = req.user.role === "admin" && req.query.ownerId ? { ownerId: req.query.ownerId } : req.user.role === "admin" ? {} : { ownerId: req.user._id };
    if (req.query.stage) query.stage = req.query.stage;
    const applications = await CareerApplication.find(query).select("+notes").populate("jobId", "title location applicationUrl deadlineAt").sort({ nextFollowUpAt: 1, updatedAt: -1 }).limit(300).lean();
    res.json({ success: true, applications });
  } catch (error) { next(error); }
});
router.post("/applications", protect, async (req, res, next) => {
  try {
    const data = pick(req.body, applicationFields);
    if (!data.companyName || !data.roleTitle) return fail(res, 400, "Company and role title are required");
    if (!validHttpUrl(data.applicationUrl)) return fail(res, 400, "Application link must use http or https");
    const application = await CareerApplication.create({ ...data, ownerId: req.user._id, createdBy: req.user._id, updatedBy: req.user._id });
    res.status(201).json({ success: true, application });
  } catch (error) { next(error); }
});
router.patch("/applications/:id", protect, async (req, res, next) => {
  try {
    const data = pick(req.body, applicationFields);
    if (!validHttpUrl(data.applicationUrl)) return fail(res, 400, "Application link must use http or https");
    const query = req.user.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, ownerId: req.user._id };
    const application = await CareerApplication.findOneAndUpdate(query, { $set: { ...data, updatedBy: req.user._id } }, { new: true, runValidators: true }).select("+notes");
    if (!application) return fail(res, 404, "Application not found");
    res.json({ success: true, application });
  } catch (error) { next(error); }
});

module.exports = router;
