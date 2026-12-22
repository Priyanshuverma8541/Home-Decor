import { useEffect, useState } from "react";
import api from "../../services/api.js";

export default function AliaOperationsAdmin() {
  const [data, setData] = useState(null);
  const [settings, setSettings] = useState({ enabled: true, disabledTools: [] });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    setMessage("");
    try {
      const response = await api.get("/api/alia/admin");
      setData(response.data);
      setSettings(response.data.config);
    } catch (error) { setMessage(error.response?.data?.message || "Could not load ALIA operations."); }
  }
  useEffect(() => { load(); }, []);
  function toggle(name) {
    setSettings(s => ({ ...s, disabledTools: s.disabledTools.includes(name) ? s.disabledTools.filter(n => n !== name) : [...s.disabledTools, name] }));
  }
  async function save() {
    setBusy(true); setMessage("");
    try { await api.put("/api/alia/admin", { enabled: settings.enabled, disabledTools: settings.disabledTools }); setMessage("ALIA tool settings saved."); }
    catch (error) { setMessage(error.response?.data?.message || "Could not save settings."); }
    finally { setBusy(false); }
  }
  const panel = { background: "#fff", border: "1px solid #dedbd2", borderRadius: 16, padding: 20, marginTop: 16, color: "#24382e" };
  return <section style={{ maxWidth: 1100 }}>
    <p style={{ letterSpacing: 2, fontSize: 12 }}>INTELLIGENCE · OPERATIONS</p>
    <h1>ALIA Operations</h1>
    <p>Configure the platform tools available to ALIA, voice conversations and WebMCP clients.</p>
    {message && <p role="status">{message}</p>}
    {!data ? <button onClick={load}>Load settings</button> : <>
      <div style={panel}>
        <label><input type="checkbox" checked={settings.enabled} onChange={e => setSettings(s => ({ ...s, enabled: e.target.checked }))}/> Enable ALIA platform tools</label>
        <p>Individual tools retain their public, signed-in or administrator access requirements.</p>
        <button onClick={save} disabled={busy}>{busy ? "Saving…" : "Save configuration"}</button>
      </div>
      {["public", "user", "admin"].map(scope => <div key={scope} style={panel}>
        <h2 style={{ textTransform: "capitalize" }}>{scope} tools</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {data.tools.filter(t => t.scope === scope).map(tool => <label key={tool.name} style={{ display: "flex", gap: 10, alignItems: "start" }}>
            <input type="checkbox" checked={!settings.disabledTools.includes(tool.name)} onChange={() => toggle(tool.name)}/>
            <span><strong>{tool.name.replaceAll("_", " ")}</strong> · {tool.mode}<br/><small>{tool.description}</small></span>
          </label>)}
        </div>
      </div>)}
      <div style={panel}><h2>Recent tool activity</h2>
        {!data.runs.length ? <p>No activity recorded yet.</p> : <ul>{data.runs.map((run, i) => <li key={run._id || i}>{run.tool} · {run.outcome} · {new Date(run.createdAt).toLocaleString()}</li>)}</ul>}
        <button onClick={load}>Refresh activity</button>
      </div>
      <button onClick={save} disabled={busy}>Save configuration</button>
    </>}
  </section>;
}
