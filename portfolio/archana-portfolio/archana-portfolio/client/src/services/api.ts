const base = import.meta.env.VITE_API_URL ?? "";
async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}/api${path}`, { headers: { "Content-Type": "application/json" }, ...init });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Request failed");
  return body as T;
}
export const api = {
  get: <T,>(p: string) => req<T>(p),
  chat: (messages: { role: string; text: string }[]) => req<{ reply: string }>("/ai/chat", { method: "POST", body: JSON.stringify({ messages }) }),
  fit: (jobDescription: string) => req<import("../types").FitResult>("/ai/fit", { method: "POST", body: JSON.stringify({ jobDescription }) }),
  contact: (d: Record<string, string>) => req<{ ok: true }>("/contact", { method: "POST", body: JSON.stringify(d) }),
};
