const { formatChatReply, CHAT_STYLE } = require("../services/chatReplyFormat");
const router = require("express").Router();
const { Portfolio, Enquiry } = require("../models/ArchanaPortfolio");
const seed = require("../data/archanaPortfolio");
const { protect, adminOnly } = require("../middleware/auth");
const publicRateLimit = require("../middleware/publicRateLimit");
const { generate } = require("../services/llmGateway");
const AIConfig = require("../models/LivingsAIConfig");
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const text = (value, max = 500) => String(value ?? "").trim().slice(0, max);
const list = (value, max = 40) => Array.isArray(value) ? value.slice(0, max).map((v) => text(v, 500)).filter(Boolean) : [];
const url = (value) => {
  const v = text(value, 1000);
  return /^https:\/\//i.test(v) || (v.startsWith("/") && !v.startsWith("//")) ? v : "";
};
const initial = () => structuredClone(seed);
async function record() {
  try {
    return await Portfolio.findOneAndUpdate({ key: "archana" }, { $setOnInsert: { draft: initial(), published: initial(), publishedAt: new Date() } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  } catch (error) {
    // Parallel first visits can race to create the same portfolio.
    if (error.code === 11000) {
      const existing = await Portfolio.findOne({ key: "archana" });
      if (existing) return existing;
    }
    throw error;
  }
}
function normalize(input = {}) {
  const p = input.profile || {};
  const contact = p.contact || {};
  const publish = p.publish || {};
  return {
    profile: { name: text(p.name, 100), headline: text(p.headline, 200), summary: text(p.summary, 3000), location: text(p.location, 160),
      targetRoles: list(p.targetRoles), photoUrl: url(p.photoUrl), resumeUrl: url(p.resumeUrl),
      contact: { email: text(contact.email, 254), linkedin: url(contact.linkedin), phone: text(contact.phone, 40) },
      publish: { email: publish.email === true, linkedin: publish.linkedin === true, phone: publish.phone === true } },
    education: (Array.isArray(input.education) ? input.education : []).slice(0, 40).map((e) => ({ degree: text(e.degree, 180), institution: text(e.institution, 180), location: text(e.location, 160), start: text(e.start, 30), end: text(e.end, 30), score: text(e.score, 40), showScore: e.showScore === true })),
    experience: (Array.isArray(input.experience) ? input.experience : []).slice(0, 60).map((e, i) => ({ order: i, role: text(e.role, 180), company: text(e.company, 180), location: text(e.location, 160), start: text(e.start, 40), end: text(e.end, 40), kind: text(e.kind, 40), bullets: list(e.bullets) })),
    skills: (Array.isArray(input.skills) ? input.skills : []).slice(0, 80).map((e) => ({ name: text(e.name, 120), category: text(e.category, 100), kind: e.kind === "software" ? "software" : "domain", buildingPart: ["wire","rebar","slab","column","core","cube"].includes(e.buildingPart) ? e.buildingPart : "wire", detail: text(e.detail, 1000) })),
    projects: (Array.isArray(input.projects) ? input.projects : []).slice(0, 60).map((e, i) => ({ order: i, slug: text(e.slug, 80).toLowerCase().replace(/[^a-z0-9-]/g, ""), title: text(e.title, 180), discipline: text(e.discipline, 100), tools: list(e.tools), description: text(e.description, 2000), responsibilities: list(e.responsibilities), outcomes: list(e.outcomes), illustrative: e.illustrative !== false, glbUrl: url(e.glbUrl) })),
  };
}
function publicData(data) {
  const { profile: p, education, experience, skills, projects } = normalize(data || initial());
  return { profile: { name: p.name, headline: p.headline, summary: p.summary, location: p.location, targetRoles: p.targetRoles, photoUrl: p.photoUrl || null, resumeUrl: p.resumeUrl || null,
    email: p.publish?.email ? p.contact?.email : null, linkedin: p.publish?.linkedin ? p.contact?.linkedin : null, phone: p.publish?.phone ? p.contact?.phone : null },
    education: education.map((e, i) => ({ ...e, _id: `education-${i}`, score: e.showScore ? e.score : null })),
    experience: experience.map((e, i) => ({ ...e, _id: `experience-${i}` })),
    skills: skills.map((e, i) => ({ ...e, _id: `skill-${i}` })),
    projects: projects.map((e) => ({ ...e, _id: e.slug })) };
}
router.get("/admin", protect, adminOnly, wrap(async (_req, res) => {
  const item = await record();
  const enquiries = await Enquiry.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ draft: item.draft, publishedAt: item.publishedAt, enquiries });
}));
router.put("/admin", protect, adminOnly, wrap(async (req, res) => {
  const draft = normalize(req.body);
  if (!draft.profile.name) return res.status(400).json({ message: "A profile name is required." });
  const slugs = draft.projects.map((p) => p.slug);
  if (slugs.some((s) => !s) || new Set(slugs).size !== slugs.length) return res.status(400).json({ message: "Every project needs a unique slug." });
  const item = await record(); item.draft = draft; item.markModified("draft"); await item.save();
  res.json({ draft: item.draft, publishedAt: item.publishedAt });
}));
router.post("/admin/publish", protect, adminOnly, wrap(async (_req, res) => {
  const item = await record(); item.published = structuredClone(item.draft); item.markModified("published"); item.publishedAt = new Date(); await item.save();
  res.json({ publishedAt: item.publishedAt });
}));
router.patch("/admin/enquiries/:id", protect, adminOnly, wrap(async (req, res) => {
  if (!["new","read","closed"].includes(req.body.status)) return res.status(400).json({ message: "Choose a valid status." });
  const item = await Enquiry.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  item ? res.json(item) : res.status(404).json({ message: "Enquiry not found." });
}));
const load = async () => publicData((await record()).published);
router.get("/portfolio", wrap(async (_req, res) => res.json(await load())));
for (const key of ["profile","education","experience","skills","projects"]) {
  router.get("/" + key, wrap(async (_req, res) => res.json((await load())[key])));
}
router.get("/projects/:slug", wrap(async (req, res) => {
  const project = (await load()).projects.find((p) => p.slug === req.params.slug);
  project ? res.json(project) : res.status(404).json({ message: "Project not found" });
}));
router.post("/contact", publicRateLimit({ max: 5, windowMs: 3600000 }), wrap(async (req, res) => {
  const name = text(req.body.name, 80), email = text(req.body.email, 120), message = text(req.body.message, 2000);
  if (req.body.website) return res.status(201).json({ ok: true });
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) return res.status(400).json({ message: "Please check your name, email and message." });
  await Enquiry.create({ name, email, message }); res.status(201).json({ ok: true });
}));
async function ask(prompt, messages, maxOutputTokens) {
  const data = await load();
  const config = await AIConfig.findOne().lean();
  return generate({ provider: config?.provider || process.env.LIVINGS_AI_PROVIDER || "gemini", model: config?.model || "",
    systemPrompt: prompt + "\nPublished portfolio data: " + JSON.stringify(data), messages, maxOutputTokens, temperature: 0.2 });
}
router.post("/ai/chat", publicRateLimit({ max: 10, windowMs: 60000 }), wrap(async (req, res) => {
  const messages = (Array.isArray(req.body.messages) ? req.body.messages : []).slice(-10).filter((m) => ["user","assistant"].includes(m.role) && text(m.text, 500)).map((m) => ({ role: m.role, content: text(m.text, 500) }));
  if (!messages.length || messages.at(-1).role !== "user") return res.status(400).json({ message: "Please enter a question." });
  try {
    const result = await ask(CHAT_STYLE + " Answer questions about this portfolio using only the published data. Be concise. If unknown, say so. Optionally end with Sections: followed by up to two of about, skills, studio, projects, experience, contact.", messages, 400);
    res.json({ reply: formatChatReply(result.text).text });
  } catch (error) { if (error.code === "PROVIDER_NOT_CONFIGURED") return res.status(503).json({ message: "The portfolio assistant is not configured yet." }); throw error; }
}));
router.post("/ai/fit", publicRateLimit({ max: 5, windowMs: 60000 }), wrap(async (req, res) => {
  const job = text(req.body.jobDescription, 3000);
  if (job.length < 40) return res.status(400).json({ message: "Enter a job description of at least 40 characters." });
  try {
    const result = await ask('Compare the job description with published data only. Return JSON only: {"summary":"...","strengths":[{"requirement":"...","evidence":"..."}],"gaps":["..."],"questions":["..."]}. Do not invent evidence.', [{ role: "user", content: job }], 1200);
    const parsed = JSON.parse(result.text.replace(/^\s*\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60\s*$/g, ""));
    res.json({ summary: text(parsed.summary, 600), strengths: (Array.isArray(parsed.strengths) ? parsed.strengths : []).slice(0, 8).map((s) => ({ requirement: text(s.requirement, 240), evidence: text(s.evidence, 320) })), gaps: list(parsed.gaps, 8), questions: list(parsed.questions, 5) });
  } catch (error) {
    if (error.code === "PROVIDER_NOT_CONFIGURED") return res.status(503).json({ message: "The portfolio assistant is not configured yet." });
    if (error instanceof SyntaxError) return res.status(502).json({ message: "The assistant could not format the comparison. Please try again." });
    throw error;
  }
}));
module.exports = router;
