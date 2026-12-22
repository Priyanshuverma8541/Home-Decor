import { Schema, model } from "mongoose";
const opts = { timestamps: true };
export interface CandidateProfileDocument {
  name: string;
  headline?: string;
  summary?: string;
  targetRoles?: string[];
  location?: string;
  photoUrl?: string;
  resumeUrl?: string;
  contact?: { email?: string; linkedin?: string; phone?: string };
  publish?: { email?: boolean; linkedin?: boolean; phone?: boolean };
}
export const CandidateProfile = model<CandidateProfileDocument>("CandidateProfile", new Schema<CandidateProfileDocument>({
  name: { type: String, required: true }, headline: String, summary: String,
  targetRoles: [String], location: String, photoUrl: String, resumeUrl: String,
  contact: { email: String, linkedin: String, phone: String },
  publish: { email: { type: Boolean, default: false }, linkedin: { type: Boolean, default: false }, phone: { type: Boolean, default: false } },
}, opts));
export const Education = model("Education", new Schema({ degree: String, institution: String, location: String, start: Number, end: Number, score: String, showScore: { type: Boolean, default: false } }, opts));
export const Experience = model("Experience", new Schema({
  role: String, company: String, location: String, start: String, end: String, kind: { type: String, enum: ["job", "internship", "leadership"] },
  bullets: [String], order: Number,
}, opts));
export const Project = model("Project", new Schema({
  slug: { type: String, unique: true }, title: String, discipline: String, tools: [String], description: String,
  responsibilities: [String], outcomes: [String], illustrative: { type: Boolean, default: true }, glbUrl: String, images: [String], order: Number,
}, opts));
export const Skill = model("Skill", new Schema({ name: String, category: String, kind: { type: String, enum: ["domain", "software"] }, buildingPart: String, detail: String }, opts));
export const Certification = model("Certification", new Schema({ title: String, issuer: String, year: Number }, opts));
export const ContactMessage = model("ContactMessage", new Schema({
  name: { type: String, required: true }, email: { type: String, required: true }, message: { type: String, required: true }, ip: String,
}, opts));
