import { publicPortfolio } from "../data/publicPortfolio";

const base = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const snapshot: Record<string, unknown> = {
  "/profile": publicPortfolio.profile,
  "/skills": publicPortfolio.skills,
  "/experience": publicPortfolio.experience,
  "/projects": publicPortfolio.projects,
  "/education": publicPortfolio.education,
};

export function publicSnapshot(path: string): unknown | undefined {
  if (path.startsWith("/projects/")) {
    const slug = decodeURIComponent(path.slice("/projects/".length));
    return publicPortfolio.projects.find((project) => project.slug === slug);
  }
  return snapshot[path];
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}/api${path}`, {
    headers: { "Content-Type": "application/json" }, ...init,
  });
  if (!res.headers.get("content-type")?.includes("application/json")) {
    throw new Error("The portfolio service is unavailable.");
  }
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error ?? "Request failed");
  return body as T;
}

async function getPublic<T>(path: string): Promise<T> {
  const fallback = publicSnapshot(path);
  // A standalone Vercel deployment has no Express server on its own origin.
  if (!base && import.meta.env.PROD && fallback !== undefined) return fallback as T;
  try {
    const data = await req<unknown>(path);
    const list = ["/skills", "/experience", "/projects", "/education"].includes(path);
    if (list ? !Array.isArray(data) : !data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("The portfolio service returned an unexpected response.");
    }
    return data as T;
  } catch (error) {
    if (fallback !== undefined) return fallback as T;
    throw error;
  }
}

export const api = {
  get: <T,>(p: string) => getPublic<T>(p),
  chat: (messages: { role: string; text: string }[]) => req<{ reply: string }>("/ai/chat", { method: "POST", body: JSON.stringify({ messages }) }),
  fit: (jobDescription: string) => req<import("../types").FitResult>("/ai/fit", { method: "POST", body: JSON.stringify({ jobDescription }) }),
  contact: (d: Record<string, string>) => req<{ ok: true }>("/contact", { method: "POST", body: JSON.stringify(d) }),
};
