import { useCallback, useEffect, useState } from "react";
import api from "../../services/api.js";
import "./BusinessCRMAdmin.css";

const base = "/api/business-crm/admin";
const blank = { name: "", title: "", company: "", category: "", sourceUrl: "", contactUrl: "", verifiedAt: "", published: false };
export default function BusinessCRMAdmin() {
  const [overview, setOverview] = useState(null), [professionals, setProfessionals] = useState([]);
  const [form, setForm] = useState(blank), [editing, setEditing] = useState("");
  const [error, setError] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([api.get(base + "/overview"), api.get(base + "/professionals")]);
    setOverview(a.data); setProfessionals(b.data.professionals);
  }, []);
  useEffect(() => { load().catch((e) => setError(e.response?.data?.message || e.message)); }, [load]);
  async function run(fn) {
    setBusy(true); setError(""); setMessage("");
    try { await fn(); await load(); setMessage("Changes saved."); }
    catch (e) { setError(e.response?.data?.message || e.message); }
    finally { setBusy(false); }
  }
  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const save = (e) => { e.preventDefault(); run(async () => {
    if (editing) await api.put(base + "/professionals/" + editing, form);
    else await api.post(base + "/professionals", form);
    setEditing(""); setForm(blank);
  }); };
  return <main className="bca-page">
    <header><small>SAVITRI LIVINGS · PLATFORM ADMIN</small><h1>Business CRM management</h1><p>Manage business workspaces and curate the professional directory.</p></header>
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    <section><h2>Workspaces</h2>{!overview ? <p>Loading…</p> : !overview.workspaces.length ? <p>No workspaces yet.</p> :
      overview.workspaces.map((w) => <article key={w._id}><b>{w.name}</b><p>{w.template} · {w.ownerId?.fullName || w.ownerId?.email || "Owner"} · {w.sitePublished ? "Site published" : "Site draft"}</p>
        <p>{overview.counts.filter((c) => String(c._id.workspace) === w._id).reduce((n, c) => n + c.count, 0)} records · {overview.formCounts.find((c) => String(c._id) === w._id)?.count || 0} forms</p>
        <button disabled={busy} onClick={() => run(() => api.patch(base + "/workspaces/" + w._id, { paused: !w.paused }))}>{w.paused ? "Resume workspace" : "Pause workspace"}</button></article>)}</section>
    <section><h2>Professional directory</h2><p>Use public professional sources and official contact channels. Publish only after reviewing the source.</p>
      <form onSubmit={save}>{[["name", "Name"], ["title", "Professional title"], ["company", "Company"], ["category", "Role category"], ["sourceUrl", "Public source URL"], ["contactUrl", "Official contact URL"], ["verifiedAt", "Last verified"]].map(([key, label]) =>
        <label key={key}>{label}<input required={!["contactUrl", "verifiedAt"].includes(key)} type={key === "verifiedAt" ? "date" : key.endsWith("Url") ? "url" : "text"} value={form[key]} onChange={(e) => update(key, e.target.value)}/></label>)}
        <label><input type="checkbox" checked={form.published} onChange={(e) => update("published", e.target.checked)}/> Publish in directory</label>
        <button disabled={busy}>{editing ? "Save profile" : "Add profile"}</button>
        {editing && <button type="button" onClick={() => { setEditing(""); setForm(blank); }}>Cancel</button>}</form>
      {professionals.map((p) => <article key={p._id}><b>{p.name}</b><p>{p.title} · {p.company} · {p.published ? "Published" : "Draft"}</p>
        <button onClick={() => { setEditing(p._id); setForm({ ...blank, ...p, verifiedAt: p.verifiedAt?.slice(0, 10) || "" }); }}>Edit</button></article>)}
    </section>
  </main>;
}
