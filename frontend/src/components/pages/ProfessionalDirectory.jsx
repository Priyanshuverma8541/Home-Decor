import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import "./BusinessCRM.css";

const base = "/api/business-crm";
const statuses = ["Saved", "Contacted", "Follow up", "Responded"];
export default function ProfessionalDirectory() {
  const { isAuthenticated } = useAuth();
  const [query, setQuery] = useState(""), [search, setSearch] = useState("");
  const [people, setPeople] = useState([]), [saved, setSaved] = useState([]);
  const [error, setError] = useState(""), [loading, setLoading] = useState(true), [showSaved, setShowSaved] = useState(false);
  useEffect(() => {
    let active = true; setLoading(true); setError("");
    api.get(base + "/public/professionals", { params: { q: search } })
      .then(({ data }) => active && setPeople(data.professionals))
      .catch((e) => active && setError(e.response?.data?.message || e.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [search]);
  useEffect(() => {
    if (isAuthenticated) api.get(base + "/mine/outreach").then(({ data }) => setSaved(data.records))
      .catch((e) => setError(e.response?.data?.message || e.message));
    else { setSaved([]); setShowSaved(false); }
  }, [isAuthenticated]);
  async function save(id, status) {
    setError("");
    try {
      await api.put(base + "/mine/outreach/" + id, { status });
      const { data } = await api.get(base + "/mine/outreach"); setSaved(data.records);
    } catch (e) { setError(e.response?.data?.message || e.message); }
  }
  const visible = showSaved ? saved.map((s) => s.professionalId).filter(Boolean) : people;
  return <section className="bc-shell bc-panel"><h2>Professional directory</h2>
    <p>Explore curated professional profiles and official contact channels. Verify the source before reaching out.</p>
    <form className="bc-row" onSubmit={(e) => { e.preventDefault(); setShowSaved(false); setSearch(query.trim()); }}>
      <label className="bc-label">Name, company or role<input value={query} onChange={(e) => setQuery(e.target.value)}/></label>
      <button className="bc-button">Search</button>
      {isAuthenticated && <button type="button" className="bc-button" onClick={() => setShowSaved(!showSaved)}>{showSaved ? "All profiles" : "My outreach"}</button>}
    </form>
    {error && <p role="alert" className="bc-error">{error}</p>}
    {loading && !showSaved ? <p>Loading profiles…</p> : !visible.length ? <p>No profiles found.</p> :
      <div className="bc-stats">{visible.map((p) => {
        const entry = saved.find((s) => String(s.professionalId?._id) === p._id);
        return <article key={p._id}><h3>{p.name}</h3><p>{p.title} · {p.company}</p>
          <p><a href={p.sourceUrl} target="_blank" rel="noopener noreferrer">Public source ↗</a>
            {p.contactUrl && <> · <a href={p.contactUrl} target="_blank" rel="noopener noreferrer">Official contact ↗</a></>}</p>
          {p.verifiedAt && <small>Verified {new Date(p.verifiedAt).toLocaleDateString()}</small>}
          {isAuthenticated ? entry ? <label className="bc-label">Outreach status<select value={entry.status} onChange={(e) => save(p._id, e.target.value)}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></label> :
            <button className="bc-button" onClick={() => save(p._id, "Saved")}>Save to outreach</button> : <Link to="/login">Sign in to save</Link>}
        </article>;
      })}</div>}
  </section>;
}
