export interface Profile { name: string; headline: string; summary: string; targetRoles: string[]; location: string; photoUrl: string | null; resumeUrl: string | null; email: string | null; linkedin: string | null; phone: string | null }
export interface Experience { _id: string; role: string; company: string; location: string; start: string; end: string; kind: string; bullets: string[] }
export interface Skill { _id: string; name: string; category: string; kind: "domain" | "software"; buildingPart: string; detail: string }
export interface Project { _id: string; slug: string; title: string; discipline: string; tools: string[]; description: string; responsibilities: string[]; outcomes: string[]; illustrative: boolean; glbUrl?: string }
export interface Education { _id: string; degree: string; institution: string; start: string; end: string; score: string | null }
export interface ChatMsg { role: "user" | "assistant"; text: string }
export interface FitResult { summary: string; strengths: { requirement: string; evidence: string }[]; gaps: string[]; questions: string[] }
