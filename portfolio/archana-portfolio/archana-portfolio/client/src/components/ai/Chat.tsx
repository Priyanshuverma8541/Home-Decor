import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import type { ChatMsg } from "../../types";
import { cleanAssistantText } from "../../lib/chatText";

const SUGGESTIONS = ["What is her specialization?", "Which software does she know?", "What internships has she done?"];
const IDS = ["about", "skills", "studio", "projects", "experience", "contact"];
function split(t: string) {
  const m = t.match(/\n?\s*Sections:\s*([a-z, ]+)\s*$/i);
  if (!m || m.index === undefined) return { body: t, links: [] as string[] };
  return { body: t.slice(0, m.index).trim(), links: m[1].split(",").map((s) => s.trim().toLowerCase()).filter((s) => IDS.includes(s)).slice(0, 2) };
}

export default function Chat() {
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  async function send(text: string) {
    const t = text.trim(); if (!t || busy) return;
    const next = [...msgs, { role: "user" as const, text: t }];
    setMsgs(next); setInput(""); setBusy(true); setErr(null);
    try { const { reply } = await api.chat(next.slice(-10)); setMsgs([...next, { role: "assistant", text: cleanAssistantText(reply) }]); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); setTimeout(() => end.current?.scrollIntoView({ block: "nearest" }), 0); }
  }
  return (
    <div className="border border-steel/20 bg-panel/80 backdrop-blur p-4 sm:p-6 max-w-2xl">
      <div role="log" aria-live="polite" className="min-h-40 max-h-80 overflow-y-auto space-y-3 mb-4">
        {msgs.length === 0 && <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="text-sm border border-steel/30 px-3 py-1.5 hover:border-cyan">{s}</button>)}</div>}
        {msgs.map((m, i) => {
          if (m.role === "user") return <p key={i} className="text-cyan font-mono text-sm">{m.text}</p>;
          const { body, links } = split(cleanAssistantText(m.text));
          return <div key={i}><p className="text-paper whitespace-pre-line leading-relaxed">{body}</p>{links.length > 0 && <p className="mt-1 text-sm">{links.map((l) => <Link key={l} to={{ pathname: "/", hash: `#${l}` }} className="text-cyan underline mr-4 capitalize">{l}</Link>)}</p>}</div>;
        })}
        {busy && <p className="text-steel text-sm">Checking the portfolio…</p>}
        {err && <p role="alert" className="text-brass text-sm">{err}</p>}
        <div ref={end} />
      </div>
      <div className="flex gap-2">
        <input value={input} maxLength={500} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(input)} aria-label="Ask about Archana's experience" placeholder="Ask about experience, skills or projects" className="flex-1 bg-ink border border-steel/30 px-3 py-2 text-sm" />
        <button onClick={() => send(input)} disabled={busy} className="bg-cyan text-ink px-4 font-display font-semibold disabled:opacity-50">Ask</button>
      </div>
    </div>
  );
}
