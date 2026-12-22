import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import * as M from "../models/index.js";
import { chat, fit } from "../services/gemini.js";

const r = Router();
const wrap = (fn: (q: Request, s: Response) => Promise<unknown>) => (q: Request, s: Response, n: NextFunction) => fn(q, s).catch(n);

r.get("/profile", wrap(async (_q, s) => {
  const p = await M.CandidateProfile.findOne().lean();
  if (!p) return s.status(404).json({ error: "Profile not found" });
  const pub = p.publish ?? {};
  s.json({ name: p.name, headline: p.headline, summary: p.summary, targetRoles: p.targetRoles, location: p.location, photoUrl: p.photoUrl || null, resumeUrl: p.resumeUrl || null,
    email: pub.email ? p.contact?.email : null, linkedin: pub.linkedin ? p.contact?.linkedin : null, phone: pub.phone ? p.contact?.phone : null });
}));
r.get("/projects", wrap(async (_q, s) => s.json(await M.Project.find().sort("order").lean())));
r.get("/projects/:slug", wrap(async (q, s) => {
  const p = await M.Project.findOne({ slug: q.params.slug }).lean();
  p ? s.json(p) : s.status(404).json({ error: "Project not found" });
}));
r.get("/skills", wrap(async (_q, s) => s.json(await M.Skill.find().lean())));
r.get("/experience", wrap(async (_q, s) => s.json(await M.Experience.find().sort("order").lean())));
r.get("/education", wrap(async (_q, s) => {
  const e = await M.Education.find().sort("-end").lean();
  s.json(e.map((x) => ({ ...x, score: x.showScore ? x.score : null })));
}));
r.get("/certifications", wrap(async (_q, s) => s.json(await M.Certification.find().lean())));

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(120),
  message: z.string().trim().min(10).max(2000), website: z.string().max(0).optional(), // honeypot
});
r.post("/contact", rateLimit({ windowMs: 3600_000, limit: 5 }), wrap(async (q, s) => {
  const d = contactSchema.safeParse(q.body);
  if (!d.success) return s.status(400).json({ error: "Please check the form fields.", issues: d.error.flatten().fieldErrors });
  if (d.data.website) return s.status(201).json({ ok: true }); // silently drop bots
  await M.ContactMessage.create({ name: d.data.name, email: d.data.email, message: d.data.message, ip: q.ip });
  s.status(201).json({ ok: true });
}));

const chatSchema = z.object({ messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(500) })).min(1).max(10) });
r.post("/ai/chat", rateLimit({ windowMs: 60_000, limit: 10 }), wrap(async (q, s) => {
  const d = chatSchema.safeParse(q.body);
  if (!d.success || d.data.messages.at(-1)?.role !== "user") return s.status(400).json({ error: "Send up to 10 messages of 500 characters, ending with a question." });
  try { s.json({ reply: await chat(d.data.messages) }); }
  catch (e) {
    const m = (e as Error).message;
    if (m === "AI_NOT_CONFIGURED") return s.status(503).json({ error: "The assistant is not configured yet." });
    if (m === "TIMEOUT") return s.status(504).json({ error: "The assistant took too long. Try again." });
    throw e;
  }
}));
const fitSchema = z.object({ jobDescription: z.string().trim().min(40).max(3000) });
r.post("/ai/fit", rateLimit({ windowMs: 60_000, limit: 5 }), wrap(async (q, s) => {
  const d = fitSchema.safeParse(q.body);
  if (!d.success) return s.status(400).json({ error: "Paste a job description between 40 and 3000 characters." });
  try { s.json(await fit(d.data.jobDescription)); }
  catch (e) {
    const m = (e as Error).message;
    if (m === "AI_NOT_CONFIGURED") return s.status(503).json({ error: "The assistant is not configured yet." });
    if (m === "TIMEOUT") return s.status(504).json({ error: "The analysis took too long. Try a shorter description." });
    if (m === "BAD_AI_OUTPUT") return s.status(502).json({ error: "The assistant returned an unreadable answer. Try again." });
    throw e;
  }
}));
export default r;
