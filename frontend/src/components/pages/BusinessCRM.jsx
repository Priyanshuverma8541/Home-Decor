import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { BriefcaseBusiness, Building2, ClipboardList, ExternalLink, FilePlus2, Globe, Plus, Save, Users } from "lucide-react";
import api from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Section } from "../layout/SitePageCanvas.jsx";
import "./BusinessCRM.css";

const base = "/api/business-crm";
const workspacePath = (id) => base + "/workspaces/" + id;
const errorText = (e) => e.response?.data?.message || e.message || "Something went wrong. Please try again.";
const newField = () => ({ key: "field_" + crypto.randomUUID().replaceAll("-", "").slice(0, 12), label: "New question", type: "text", required: false, options: [] });
const initialForm = () => ({ title: "Job application", description: "", thankYou: "Thank you for applying.", fields: [
  { key: "name", label: "Full name", type: "text", required: true },
  { key: "email", label: "Email", type: "email", required: true },
  { key: "portfolio", label: "Portfolio or resume URL", type: "url" },
] });
const fieldTypes = ["text", "textarea", "email", "tel", "number", "date", "select", "checkbox", "url"];
const sectionTypes = ["hero", "richText", "imageBanner", "featureGrid", "splitCards", "faq"];
const emptySite = () => ({ title: "Careers", description: "", sections: [] });
function Notice({ error, message }) {
  return <>{error && <p className="bc-error" role="alert">{error}</p>}{message && <p className="bc-notice" role="status">{message}</p>}</>;
}
function Input({ label, value, onChange, ...props }) {
  return <label className="bc-label">{label}<input {...props} value={value ?? ""} onChange={(e) => onChange(e.target.value)} /></label>;
}
function Select({ label, value, onChange, options }) {
  return <label className="bc-label">{label}<select value={value ?? ""} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>;
}
function Area({ label, value, onChange }) {
  return <label className="bc-label">{label}<textarea rows={3} value={value || ""} onChange={(e) => onChange(e.target.value)} /></label>;
}
function Button({ children, ...props }) { return <button type="button" className="bc-button" {...props}>{children}</button>; }
async function copyLink(path) {
  const url = new URL(path, window.location.origin).href;
  if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); return; }
  window.prompt("Copy this link", url);
}
async function exportRecords(id) {
  const { data } = await api.get(workspacePath(id) + "/export", { responseType: "blob" });
  const url = URL.createObjectURL(data), link = document.createElement("a");
  link.href = url; link.download = "savitri-crm-records.xlsx"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function parseCsv(input) {
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (c === '"') { if (quoted && input[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (c === "," && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && input[i + 1] === "\n") i++;
      row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (quoted) throw new Error("CSV has an unfinished quoted field.");
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  const headers = (rows.shift() || []).map((h) => h.toLowerCase().replace(/^\uFEFF/, ""));
  return rows.map((values) => Object.fromEntries(headers.map((h, i) => [h, values[i] || ""])));
}

export default function BusinessCRM() {
  const { isAuthenticated, user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]), [selected, setSelected] = useState("");
  const [data, setData] = useState(null), [tab, setTab] = useState("Overview");
  const [name, setName] = useState(""), [template, setTemplate] = useState("recruitment");
  const [error, setError] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const loadList = useCallback(async () => {
    const { data: result } = await api.get(base + "/workspaces");
    setWorkspaces(result.workspaces); setSelected((old) => old || result.workspaces[0]?._id || "");
  }, []);
  const load = useCallback(async (id) => {
    if (!id) return;
    const { data: result } = await api.get(workspacePath(id) + "/overview");
    setData(result);
  }, []);
  useEffect(() => {
    if (!isAuthenticated) { setLoading(false); return; }
    loadList().catch((e) => setError(errorText(e))).finally(() => setLoading(false));
  }, [isAuthenticated, loadList]);
  useEffect(() => {
    setData(null);
    if (selected) load(selected).catch((e) => setError(errorText(e)));
  }, [selected, load]);
  async function run(action, refresh = true) {
    setBusy(true); setError(""); setMessage("");
    try { await action(); if (refresh && selected) await load(selected); }
    catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }
  async function create(e) {
    e.preventDefault();
    await run(async () => {
      const { data: result } = await api.post(base + "/workspaces", { name, template });
      await loadList(); setSelected(result.workspace._id); setName(""); setTab("Overview"); setMessage("Workspace created.");
    }, false);
  }
  if (!isAuthenticated) return <main className="bc-shell"><h1>Business CRM</h1><p>Sign in to create or join a workspace.</p><Link className="bc-button" to="/login">Sign in</Link></main>;
  const workspace = data?.workspace;
  const role = workspace && (String(workspace.ownerId) === String(user?._id) ? "owner" : workspace.members?.find((m) => String(m.userId) === String(user?._id))?.role);
  return <main className="bc-shell">
    <header className="bc-hero"><span>SAVITRI LIVINGS · BUSINESS WORKSPACE</span><h1>Business CRM</h1><p>Manage opportunities, forms and your published career site in one workspace.</p></header>
    <Notice error={error} message={message}/>
    <section className="bc-panel"><h2>Workspaces</h2>
      {loading ? <p>Loading workspaces…</p> : <>
        {workspaces.length > 0 && <label className="bc-label">Current workspace<select value={selected} onChange={(e) => { setSelected(e.target.value); setTab("Overview"); setError(""); setMessage(""); }}>{workspaces.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}</select></label>}
        <form className="bc-row" onSubmit={create}><Input label="New workspace name" required value={name} onChange={setName}/>
          <Select label="Business template" value={template} onChange={setTemplate} options={["recruitment", "sales", "real_estate", "custom"]}/>
          <button className="bc-button" disabled={busy}><Plus size={16}/> Create</button></form>
      </>}
    </section>
    {selected && !workspace && <p>Loading workspace…</p>}
    {workspace && <><nav className="bc-tabs" aria-label="Workspace sections">{["Overview", "Pipeline", "Jobs", "Forms", "Website", "Import", "Team"].map((t) => <button key={t} type="button" aria-current={tab === t ? "page" : undefined} onClick={() => { setTab(t); setError(""); setMessage(""); }}>{t}</button>)}</nav>
      {tab === "Overview" && <section className="bc-panel"><h2>{workspace.name}</h2><p>{workspace.template} workspace · {data.totalRecords} records</p>
        <div className="bc-stats">{["job", "candidate", "lead", "contact"].map((kind) => <article key={kind}><small>{kind}</small><strong>{data.counts.filter((c) => c._id.kind === kind).reduce((n, c) => n + c.count, 0)}</strong></article>)}</div>
        <p>{data.forms.length} forms · Career site {workspace.sitePublished ? "published" : "draft"}</p>
        {workspace.sitePublished && <Link to={"/careers/" + workspace.slug}>Open career site <ExternalLink size={14}/></Link>}
        <div className="bc-row"><Button disabled={busy || role === "reviewer"} onClick={() => run(async () => { await exportRecords(selected); setMessage("Excel export downloaded."); }, false)}>Download Excel</Button>
          {workspace.sitePublished && <Button onClick={() => run(async () => { await copyLink("/careers/" + workspace.slug); setMessage("Career site link ready to share."); }, false)}>Copy career site link</Button>}</div>
        <p><Link to="/career-growth">Explore Career Growth</Link></p>
      </section>}
      {tab === "Pipeline" && <Pipeline key={selected} data={data} run={run} busy={busy}/>}
      {tab === "Jobs" && <Jobs key={selected} data={data} run={run} busy={busy}/>}
      {tab === "Forms" && <Forms key={selected} data={data} run={run} busy={busy}/>}
      {tab === "Website" && <Website key={selected} workspace={workspace} run={run} busy={busy}/>}
      {tab === "Import" && <ImportRecords key={selected} workspace={workspace} run={run} busy={busy}/>}
      {tab === "Team" && <Team key={selected} workspace={workspace} run={run} busy={busy} role={role}/>}
    </>}
    <Applications/>
  </main>;
}
function Pipeline({ data, run, busy }) {
  const [selected, setSelected] = useState(""), [note, setNote] = useState(""), [type, setType] = useState("note"), [dueAt, setDue] = useState("");
  const [kind, setKind] = useState("candidate"), [search, setSearch] = useState("");
  const [title, setTitle] = useState(""), [email, setEmail] = useState("");
  const records = data.records.filter((r) => r.kind === kind && (r.title + " " + r.email).toLowerCase().includes(search.toLowerCase()));
  const record = records.find((r) => r._id === selected);
  const update = (id, payload) => run(() => api.patch(workspacePath(data.workspace._id) + "/records/" + id, payload));
  return <section className="bc-panel"><h2>Record pipeline</h2><div className="bc-row"><Select label="Record type" value={kind} onChange={setKind} options={["candidate", "lead", "contact", "company"]}/><Input label="Search" value={search} onChange={setSearch}/></div>
    <form className="bc-row" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.post(workspacePath(data.workspace._id) + "/records", { kind, title, email }); setTitle(""); setEmail(""); }); }}>
      <Input label="New record name" required value={title} onChange={setTitle}/><Input label="Email" type="email" value={email} onChange={setEmail}/>
      <button className="bc-button" disabled={busy}>Add record</button>
    </form>
    <p>Showing up to {data.recordLimit} recent records. Select a record to view its activity.</p>
    <div className="bc-board">{data.workspace.stages.map((stage) => <div className="bc-column" key={stage} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (records.some((r) => r._id === id)) update(id, { stage }); }}>
      <h3>{stage} <small>{records.filter((r) => r.stage === stage).length}</small></h3>
      {records.filter((r) => r.stage === stage).map((r) => <button className="bc-record" type="button" draggable key={r._id} onDragStart={(e) => e.dataTransfer.setData("text/plain", r._id)} onClick={() => setSelected(r._id)}>{r.title}<small>{r.email || r.source}</small></button>)}
    </div>)}</div>
    {record && <article className="bc-panel"><h3>{record.title}</h3><p>{record.email} · {record.source}</p>
      {Object.entries(record.details?.answers || {}).map(([k, v]) => <p key={k}><b>{k}</b> {String(v)}</p>)}
      <Select label="Stage" value={record.stage} options={data.workspace.stages} onChange={(stage) => update(record._id, { stage })}/>
      <form onSubmit={async (e) => { e.preventDefault(); await update(record._id, { activity: { type, text: note, dueAt } }); setNote(""); setDue(""); }}>
        <Select label="Activity" value={type} onChange={setType} options={["note", "followup", "interview"]}/>
        <Area label="Activity notes" value={note} onChange={setNote}/><Input label="Date and time" type="datetime-local" value={dueAt} onChange={setDue}/>
        <button className="bc-button" disabled={busy}>Add activity</button>
      </form>
      {record.activities?.map((a, i) => <p key={i}><b>{a.type}</b> · {a.text} {a.dueAt && new Date(a.dueAt).toLocaleString()}</p>)}
    </article>}
  </section>;
}
function Jobs({ data, run, busy }) {
  const blank = { title: "", location: "", skills: "", description: "", published: false };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState("");
  const patch = (k, v) => setForm((old) => ({ ...old, [k]: v }));
  return <section className="bc-panel"><h2>Jobs</h2><form onSubmit={(e) => { e.preventDefault(); run(async () => {
    const path = workspacePath(data.workspace._id) + "/records";
    if (editing) await api.patch(path + "/" + editing, { job: form });
    else await api.post(path, { ...form, kind: "job" });
    setForm(blank); setEditing("");
  }); }}>
    <Input label="Role title" required value={form.title} onChange={(v) => patch("title", v)}/><Input label="Location" value={form.location} onChange={(v) => patch("location", v)}/>
    <Input label="Skills" value={form.skills} onChange={(v) => patch("skills", v)}/><Area label="Job description" value={form.description} onChange={(v) => patch("description", v)}/>
    <button className="bc-button" disabled={busy}>{editing ? "Save job changes" : "Save job draft"}</button>
    {editing && <Button onClick={() => { setEditing(""); setForm(blank); }}>Cancel edit</Button>}</form>
    {data.records.filter((r) => r.kind === "job").map((r) => <article className="bc-record" key={r._id}><b>{r.title}</b><small>{r.details?.location} · {r.details?.published ? "Published" : "Draft"}</small>
      <Button onClick={() => { setEditing(r._id); setForm({ ...blank, ...r.details, title: r.title }); }}>Edit</Button>
      <Button disabled={busy} onClick={() => run(() => api.patch(workspacePath(data.workspace._id) + "/records/" + r._id, { published: !r.details?.published }))}>{r.details?.published ? "Unpublish" : "Publish"}</Button></article>)}
  </section>;
}
function Forms({ data, run, busy }) {
  const [id, setId] = useState(""), [draft, setDraft] = useState(initialForm), [kind, setKind] = useState("candidate");
  const choose = (form) => { setId(form?._id || ""); setDraft(form ? structuredClone(form.draft) : initialForm()); setKind(form?.recordKind || "candidate"); };
  const field = (i, changes) => setDraft((d) => ({ ...d, fields: d.fields.map((f, n) => n === i ? { ...f, ...changes } : f) }));
  const move = (i, direction) => setDraft((d) => { const fields = [...d.fields]; const j = i + direction; if (j < 0 || j >= fields.length) return d; [fields[i], fields[j]] = [fields[j], fields[i]]; return { ...d, fields }; });
  const save = (publish = false, unpublish = false) => run(async () => {
    const path = workspacePath(data.workspace._id) + "/forms";
    const { data: result } = id ? await api.put(path + "/" + id, { draft, publish, unpublish }) : await api.post(path, { draft, recordKind: kind });
    setId(result.form._id);
    if (!id && publish) { await api.put(path + "/" + result.form._id, { draft, publish: true }); }
  });
  const current = data.forms.find((f) => f._id === id);
  return <section className="bc-panel"><h2>Form builder</h2><div className="bc-row"><Button onClick={() => choose(null)}><FilePlus2 size={15}/> New form</Button>
    {data.forms.map((f) => <Button key={f._id} onClick={() => choose(f)}>{f.draft.title}</Button>)}</div>
    <Input label="Form title" value={draft.title} onChange={(title) => setDraft({ ...draft, title })}/>
    <Area label="Introduction" value={draft.description} onChange={(description) => setDraft({ ...draft, description })}/>
    {!id && <Select label="Create record type" value={kind} onChange={setKind} options={["candidate", "lead", "contact"]}/>}
    {draft.fields.map((f, i) => <article className="bc-record" key={f.key}><div className="bc-row"><Input label={"Question " + (i + 1)} value={f.label} onChange={(label) => field(i, { label })}/>
      <Select label="Type" value={f.type} options={fieldTypes} onChange={(type) => field(i, { type })}/></div>
      {f.type === "select" && <Input label="Options separated by |" value={(f.options || []).join("|")} onChange={(v) => field(i, { options: v.split("|") })}/>}
      <Input label="Help text" value={f.help} onChange={(help) => field(i, { help })}/>
      <label><input type="checkbox" checked={!!f.required} onChange={(e) => field(i, { required: e.target.checked })}/> Required</label>
      <div className="bc-row"><Button onClick={() => move(i, -1)}>Up</Button><Button onClick={() => move(i, 1)}>Down</Button><Button onClick={() => setDraft({ ...draft, fields: draft.fields.filter((_, n) => n !== i) })}>Remove</Button></div>
    </article>)}
    <Button onClick={() => setDraft({ ...draft, fields: [...draft.fields, newField()] })}><Plus size={15}/> Add question</Button>
    <Input label="Thank-you message" value={draft.thankYou} onChange={(thankYou) => setDraft({ ...draft, thankYou })}/>
    <div className="bc-row"><Button disabled={busy} onClick={() => save()}><Save size={15}/> Save draft</Button><Button disabled={busy} onClick={() => save(true)}>Publish form</Button>
      {current?.published && <><Link to={"/apply-form/" + id}>Open form</Link><Button onClick={() => run(() => copyLink("/apply-form/" + id), false)}>Copy form link</Button><Button disabled={busy} onClick={() => save(false, true)}>Unpublish</Button></>}</div>
  </section>;
}

function Website({ workspace, run, busy }) {
  const [site, setSite] = useState(() => structuredClone(workspace.siteDraft || emptySite()));
  const change = (key, value) => setSite((s) => ({ ...s, [key]: value }));
  const section = (i, patch) => change("sections", site.sections.map((s, n) => n === i ? { ...s, ...patch } : s));
  const content = (i, patch) => section(i, { content: { ...site.sections[i].content, ...patch } });
  const move = (i, delta) => {
    const sections = [...site.sections], j = i + delta;
    if (j < 0 || j >= sections.length) return;
    [sections[i], sections[j]] = [sections[j], sections[i]]; change("sections", sections);
  };
  const save = (publish = false, unpublish = false) => run(() => api.put(workspacePath(workspace._id) + "/site", { site, publish, unpublish }));
  return <section className="bc-panel"><h2>Career website builder</h2><p>Arrange reusable Savitri page sections. Published jobs and forms appear below the page content.</p>
    <Input label="Page title" value={site.title} onChange={(v) => change("title", v)}/>
    <Area label="Introduction" value={site.description} onChange={(v) => change("description", v)}/>
    {site.sections.map((s, i) => <article className="bc-record" key={s.id}><h3>Section {i + 1}</h3>
      <Select label="Section type" value={s.type} options={sectionTypes} onChange={(type) => section(i, { type })}/>
      <Input label="Title" value={s.content?.title} onChange={(title) => content(i, { title })}/>
      <Area label="Description" value={s.content?.description} onChange={(description) => content(i, { description })}/>
      {["hero", "imageBanner"].includes(s.type) && <Input label="Image URL" type="url" value={s.content?.image} onChange={(image) => content(i, { image })}/>}
      {["featureGrid", "splitCards"].includes(s.type) && <Area label="Cards, one per line as title | description" value={(s.content?.items || []).map((v) => v.title + " | " + v.description).join("\n")} onChange={(v) => content(i, { items: v.split("\n").filter(Boolean).map((line) => { const [title, ...rest] = line.split("|"); return { title: title.trim(), description: rest.join("|").trim() }; }) })}/>}
      {s.type === "faq" && <Area label="FAQs, one per line as question | answer" value={(s.content?.questions || []).map((v) => v.title + " | " + v.answer).join("\n")} onChange={(v) => content(i, { questions: v.split("\n").filter(Boolean).map((line) => { const [title, ...rest] = line.split("|"); return { title: title.trim(), answer: rest.join("|").trim() }; }) })}/>}
      <div className="bc-row"><Button onClick={() => move(i, -1)}>Up</Button><Button onClick={() => move(i, 1)}>Down</Button><Button onClick={() => change("sections", site.sections.filter((_, n) => n !== i))}>Remove</Button></div>
    </article>)}
    <Button onClick={() => change("sections", [...site.sections, { id: crypto.randomUUID(), type: "richText", visible: true, content: { title: "About us", description: "" } }])}><Plus size={15}/> Add section</Button>
    <div className="bc-row"><Button disabled={busy} onClick={() => save()}>Save draft</Button><Button disabled={busy} onClick={() => save(true)}>Publish website</Button>
      {workspace.sitePublished && <><Link to={"/careers/" + workspace.slug}>View published site</Link><Button disabled={busy} onClick={() => save(false, true)}>Unpublish</Button></>}</div>
    {workspace.siteRevisions?.length > 0 && workspace.siteRevisions.map((_, i) => <Button key={i} onClick={() => run(async () => {
      const { data } = await api.post(workspacePath(workspace._id) + "/site/restore", { index: i });
      setSite(structuredClone(data.workspace.siteDraft));
    })}>Restore revision {i + 1}</Button>)}
    <details><summary>Preview draft</summary><div className="bc-preview"><h2>{site.title}</h2><p>{site.description}</p>{site.sections.map((s) => <Section key={s.id} section={s}/>)}</div></details>
  </section>;
}
function ImportRecords({ workspace, run, busy }) {
  const [kind, setKind] = useState("candidate"), [source, setSource] = useState("CSV import");
  const [rows, setRows] = useState([]), [error, setError] = useState("");
  async function read(file) {
    setError(""); setRows([]);
    if (!file) return;
    try {
      const parsed = parseCsv(await file.text());
      if (!parsed.length || parsed.length > 500) throw new Error("Choose a CSV with 1–500 rows.");
      if (!Object.hasOwn(parsed[0], "title")) throw new Error("The CSV needs a title column.");
      setRows(parsed);
    } catch (e) { setError(e.message); }
  }
  return <section className="bc-panel"><h2>Import records</h2><p>Upload a CSV with title, email, description and location columns. Review the rows before importing.</p>
    <Notice error={error}/><Select label="Record type" value={kind} onChange={setKind} options={["candidate", "lead", "contact", "company"]}/>
    <Input label="Source name" value={source} onChange={setSource}/><label className="bc-label">CSV file<input type="file" accept=".csv,text/csv" onChange={(e) => read(e.target.files?.[0])}/></label>
    {rows.length > 0 && <><p>{rows.length} rows ready for review</p><div className="bc-table"><table><thead><tr><th>Title</th><th>Email</th><th>Location</th></tr></thead><tbody>{rows.slice(0, 20).map((r, i) => <tr key={i}><td>{r.title}</td><td>{r.email}</td><td>{r.location}</td></tr>)}</tbody></table></div>
      <Button disabled={busy} onClick={() => run(async () => { const { data } = await api.post(workspacePath(workspace._id) + "/import", { rows, kind, source }); setRows([]); setError("Imported " + data.imported + ", skipped " + data.skipped + "."); })}>Import reviewed rows</Button></>}
  </section>;
}
function Team({ workspace, run, busy, role }) {
  const [email, setEmail] = useState(""), [memberRole, setRole] = useState("recruiter"), [stages, setStages] = useState(workspace.stages.join("\n"));
  return <section className="bc-panel"><h2>Workspace team</h2><p>Members must have an existing Savitri account. Current role: {role || "member"}.</p>
    {role === "owner" && <><form className="bc-row" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.post(workspacePath(workspace._id) + "/members", { email, role: memberRole }); setEmail(""); }); }}>
      <Input label="Member email" type="email" required value={email} onChange={setEmail}/><Select label="Role" value={memberRole} onChange={setRole} options={["recruiter", "reviewer"]}/><button className="bc-button" disabled={busy}>Add member</button>
    </form><Area label="Pipeline stages, one per line. Keep New." value={stages} onChange={setStages}/>
      <Button disabled={busy} onClick={() => run(() => api.patch(workspacePath(workspace._id), { stages: stages.split("\n") }))}>Save stages</Button></>}
    {workspace.members.map((m) => <p key={m.userId}>{m.userId} · {m.role} {role === "owner" && <Button disabled={busy} onClick={() => run(() => api.delete(workspacePath(workspace._id) + "/members/" + m.userId))}>Remove</Button>}</p>)}
  </section>;
}
function Applications() {
  const { isAuthenticated } = useAuth();
  const [records, setRecords] = useState([]), [error, setError] = useState("");
  useEffect(() => { if (isAuthenticated) api.get(base + "/mine/applications").then(({ data }) => setRecords(data.records)).catch((e) => setError(errorText(e))); }, [isAuthenticated]);
  if (!isAuthenticated) return null;
  return <section className="bc-panel"><h2>My submitted applications</h2><Notice error={error}/>
    {records.length ? records.map((r) => <p key={r._id}>{r.workspaceId?.name || "Employer"} · {r.jobId?.title || "Application"} · {r.stage}</p>) : <p>Applications submitted while signed in appear here.</p>}
  </section>;
}

export function PublicCareerSite() {
  const { slug } = useParams();
  const [data, setData] = useState(null), [error, setError] = useState("");
  useEffect(() => { let live = true; api.get(base + "/public/sites/" + slug).then(({ data: d }) => live && setData(d)).catch((e) => live && setError(errorText(e))); return () => { live = false; }; }, [slug]);
  if (error) return <main className="bc-shell"><Notice error={error}/></main>;
  if (!data) return <main className="bc-shell">Loading career site…</main>;
  return <main className="bc-shell"><header className="bc-hero"><span>{data.name}</span><h1>{data.site.title}</h1><p>{data.site.description}</p></header>
    <div className="sl-managed-page">{data.site.sections.filter((s) => s.visible).map((s) => <Section key={s.id} section={s}/>)}</div>
    <section className="bc-panel"><h2>Open positions</h2>{data.jobs.length ? data.jobs.map((j) => <article className="bc-record" key={j._id}><h3>{j.title}</h3><p>{j.details?.location}</p><p>{j.details?.description}</p>
      {data.forms.filter((f) => f.recordKind === "candidate").map((f) => <Link className="bc-button" key={f._id} to={"/apply-form/" + f._id + "?job=" + j._id}>Apply · {f.published.title}</Link>)}
    </article>) : <p>No open positions yet.</p>}</section>
    <section className="bc-panel"><h2>Enquiries</h2>{data.forms.map((f) => <p key={f._id}><Link to={"/apply-form/" + f._id}>{f.published.title}</Link></p>)}</section>
  </main>;
}
export function PublicCRMForm() {
  const { id } = useParams(), [params] = useSearchParams();
  const [data, setData] = useState(null), [answers, setAnswers] = useState({}), [error, setError] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { let live = true; api.get(base + "/public/forms/" + id).then(({ data: d }) => live && setData(d)).catch((e) => live && setError(errorText(e))); return () => { live = false; }; }, [id]);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try { const { data: result } = await api.post(base + "/public/forms/" + id + "/submit", { version: data.version, answers, jobId: params.get("job") }); setMessage(result.message); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }
  if (!data) return <main className="bc-shell"><Notice error={error}/>{!error && "Loading form…"}</main>;
  return <main className="bc-shell"><header className="bc-hero"><span>{data.organization}</span><h1>{data.form.title}</h1><p>{data.form.description}</p></header>
    <section className="bc-panel"><Notice error={error} message={message}/>{!message && <form onSubmit={submit}>
      {data.form.fields.map((f) => <label className="bc-label" key={f.key}>{f.label}{f.required && " *"}
        {f.type === "textarea" ? <textarea required={f.required} value={answers[f.key] || ""} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })}/> :
        f.type === "select" ? <select required={f.required} value={answers[f.key] || ""} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })}><option value="">Choose an option</option>{f.options.map((v) => <option key={v}>{v}</option>)}</select> :
        <input type={f.type} required={f.required} {...(f.type === "checkbox" ? { checked: !!answers[f.key] } : { value: answers[f.key] || "" })} onChange={(e) => setAnswers({ ...answers, [f.key]: f.type === "checkbox" ? e.target.checked : e.target.value })}/>}
        {f.help && <small>{f.help}</small>}
      </label>)}
      <p>Submit only information you intend to share with {data.organization}. Sign in first if you want to track a job application.</p>
      <button className="bc-button" disabled={busy}>Submit response</button>
    </form>}</section>
  </main>;
}
export function EmployerOpportunities() {
  const [jobs, setJobs] = useState([]), [error, setError] = useState("");
  useEffect(() => { api.get(base + "/public/jobs").then(({ data }) => setJobs(data.jobs)).catch((e) => setError(errorText(e))); }, []);
  if (!jobs.length) return error ? <p role="status">Employer listings are temporarily unavailable.</p> : null;
  return <section className="bc-shell bc-panel"><span>EMPLOYER OPPORTUNITIES</span><h2>Jobs from workspace providers</h2>
    <div className="bc-stats">{jobs.map((j) => <article key={j._id}><BriefcaseBusiness size={18}/><h3>{j.title}</h3><p>{j.company.name} · {j.details?.location}</p><Link to={"/careers/" + j.company.slug}>Visit career site</Link></article>)}</div>
  </section>;
}
