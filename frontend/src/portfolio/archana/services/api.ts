import { API_BASE_URL } from "../../../services/api.js";
const base = API_BASE_URL;
async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}/api/archana-portfolio${path}`, { headers: { "Content-Type": "application/json" }, ...init });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message ?? body.error ?? "Request failed");
  return body as T;
}
export const api = {
  get: <T,>(p: string) => req<T>(p),
  chat: (messages: { role: string; text: string }[]) => req<{ reply: string }>("/ai/chat", { method: "POST", body: JSON.stringify({ messages }) }),
  fit: (jobDescription: string) => req<import("../types").FitResult>("/ai/fit", { method: "POST", body: JSON.stringify({ jobDescription }) }),
  contact: (d: Record<string, string>) => req<{ ok: true }>("/contact", { method: "POST", body: JSON.stringify(d) }),
};
