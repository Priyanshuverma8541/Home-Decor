import { useState } from "react";
import { api } from "../services/api";
import type { FitResult } from "../types";

export default function FitAnalyzer() {
  const [jd, setJd] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null); const [res, setRes] = useState<FitResult | null>(null);
  async function run() {
    setBusy(true); setErr(null); setRes(null);
    try { setRes(await api.fit(jd)); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <div className="max-w-2xl mt-16">
      <h3 className="font-arch-display text-2xl mb-2">Check fit against a job description</h3>
      <p className="text-arch-steel text-sm mb-4">Paste a role description. The assistant compares it with the verified profile and lists matches and gaps. It is AI-generated, so check anything important.</p>
      <label className="block text-sm">Job description
        <textarea value={jd} onChange={(e) => setJd(e.target.value)} maxLength={3000} rows={6} className="w-full mt-1 bg-arch-ink border border-arch-steel/30 px-3 py-2" />
      </label>
      <button onClick={run} disabled={busy || jd.trim().length < 40} className="mt-3 bg-arch-cyan text-arch-ink px-5 py-2 font-arch-display font-semibold disabled:opacity-50">{busy ? "Analyzing…" : "Compare"}</button>
      {err && <p role="alert" className="text-arch-brass mt-3">{err}</p>}
      {res && (
        <div className="mt-6 space-y-5" aria-live="polite">
          <p className="text-arch-paper">{res.summary}</p>
          {res.strengths.length > 0 && <div><h4 className="font-arch-display text-lg text-arch-cyan mb-2">Matches</h4><ul className="space-y-2 text-sm">{res.strengths.map((s, i) => <li key={i}><span className="text-arch-paper">{s.requirement}</span><br /><span className="text-arch-steel">{s.evidence}</span></li>)}</ul></div>}
          {res.gaps.length > 0 && <div><h4 className="font-arch-display text-lg text-arch-brass mb-2">Gaps</h4><ul className="list-disc pl-5 text-sm text-arch-steel space-y-1">{res.gaps.map((g, i) => <li key={i}>{g}</li>)}</ul></div>}
          {res.questions.length > 0 && <div><h4 className="font-arch-display text-lg mb-2">Questions to ask her</h4><ul className="list-disc pl-5 text-sm text-arch-steel space-y-1">{res.questions.map((g, i) => <li key={i}>{g}</li>)}</ul></div>}
        </div>
      )}
    </div>
  );
}
