import mongoose from "mongoose";
import { env } from "../config/env.js";
import * as M from "../models/index.js";
import { profile, education, experience, skills, projects } from "../data/profile.js";
await mongoose.connect(env.MONGODB_URI);
await Promise.all([
  M.CandidateProfile.deleteMany({}),
  M.Education.deleteMany({}),
  M.Experience.deleteMany({}),
  M.Skill.deleteMany({}),
  M.Project.deleteMany({}),
]);
await M.CandidateProfile.create(profile); await M.Education.insertMany(education);
await M.Experience.insertMany(experience); await M.Skill.insertMany(skills); await M.Project.insertMany(projects);
console.log("Seeded."); await mongoose.disconnect();
