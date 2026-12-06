import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, Search, Users, UserRoundCheck, ShoppingBag, MessageSquareText, Plus, X, Sparkles } from "lucide-react";
import { audienceAPI } from "../../services/api.js";

const card = { background: "#fff", border: "1px solid #f0e8e0", borderRadius: 16, padding: 18 };
const button = { display: "inline-flex", alignItems: "center", gap: 7, border: "1px solid #e6d9ca", borderRadius: 10, padding: "9px 12px", background: "#fff", color: "#4b3827", cursor: "pointer", fontWeight: 600 };
const presets = [
  { id: "all", label: "All profiles", test: () => true },
  { id: "customers", label: "Customers", test: (p) => p.orderCount > 0 },
  { id: "leads", label: "Leads", test: (p) => p.leadStatuses?.length > 0 },
  { id: "subscribed", label: "Push subscribers", test: (p) => p.pushStatus === "subscribed" },
  { id: "arcade", label: "Hit Machar players", test: (p) => p.sources?.includes("hit-machar") && p.gameStats?.gamesPlayed > 0 },
];
const readSegments = () => { try { return JSON.parse(localStorage.getItem("sl_audience_segments") || "[]"); } catch { return []; } };
const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function Audience() {
  const [data, setData] = useState({ contacts: [], totals: {} });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [segments, setSegments] = useState(readSegments);
  const [segmentName, setSegmentName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = () => { setLoading(true); setError(""); audienceAPI.getAll().then(({ data: result }) => setData(result)).catch((err) => setError(err.response?.data?.message || "Audience data could not be loaded.")).finally(() => setLoading(false)); };
  useEffect(() => { refresh(); }, []);

  const activeSegment = segments.find((s) => s.id === filter);
  const selectedPreset = presets.find((s) => s.id === filter);
  const matchesSegment = (item) => activeSegment ? item[activeSegment.field] === activeSegment.value : selectedPreset ? selectedPreset.test(item) : true;
  const contacts = useMemo(() => data.contacts.filter((item) => {
    const searchable = `${item.name} ${item.email} ${item.phone} ${item.city} ${(item.sources || []).join(" ")}`.toLowerCase();
    return searchable.includes(query.toLowerCase()) && matchesSegment(item);
  }), [data.contacts, query, filter, segments]);
  const countFor = (segment) => segment.test ? data.contacts.filter(segment.test).length : data.contacts.filter((p) => p[segment.field] === segment.value).length;
  const saveSegment = (event) => {
    event.preventDefault(); const name = segmentName.trim(); if (!name) return;
    const next = [...segments, { id: `custom-${Date.now()}`, name, field: "orderCount", value: 0, rule: "No orders" }];
    localStorage.setItem("sl_audience_segments", JSON.stringify(next)); setSegments(next); setFilter(next.at(-1).id); setSegmentName(""); setShowCreate(false);
  };
  const exportCsv = () => {
    const rows = [["Customer ID", "Name", "Email", "Phone", "City", "Sources", "Orders", "Lifetime value (INR)", "Lead status", "Push status", "First seen"], ...contacts.map((p) => [p.id, p.name, p.email, p.phone, p.city, (p.sources || []).join("; "), p.orderCount, p.lifetimeValue, (p.leadStatuses || []).join("; "), p.pushStatus, p.firstSeen])];
    const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "savitri-livings-audience.csv"; link.click(); URL.revokeObjectURL(url);
  };
  const statCards = [[Users, "Unified profiles", data.totals.contacts, "#a35b2a"], [UserRoundCheck, "Customer accounts", data.totals.customers, "#47745e"], [MessageSquareText, "Leads", data.totals.leads, "#6d5a9d"], [ShoppingBag, "Push subscribers", data.totals.pushSubscribers, "#43758a"]];
  const allSegments = [...presets.map((p) => ({ ...p, name: p.label })), ...segments];

  return <div style={{ display: "grid", gap: 18 }}>
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap" }}><div><p className="section-tag">Audience Intelligence</p><h1 style={{ margin: "0 0 5px", color: "#2c1f14" }}>Unified audience</h1><p style={{ margin: 0, color: "#8c7060" }}>A joined view of customer accounts, guest orders, enquiries and notification opt-ins.</p></div><div style={{ display: "flex", gap: 8 }}><button style={button} onClick={refresh} disabled={loading}><RefreshCw size={15}/>Refresh</button><button style={{ ...button, background: "#2c1f14", color: "white", borderColor: "#2c1f14" }} onClick={exportCsv} disabled={!contacts.length}><Download size={15}/>Export {contacts.length} profiles</button></div></header>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>{statCards.map(([Icon, label, value, color]) => <article key={label} style={card}><div style={{ display: "flex", alignItems: "center", gap: 9, color: "#8c7060", fontSize: 13 }}><Icon size={17} color={color}/>{label}</div><strong style={{ display: "block", marginTop: 10, color: "#2c1f14", fontSize: 27 }}>{value ?? "—"}</strong></article>)}</div>
    <div style={{ ...card, background: "#fffaf3", color: "#715535", fontSize: 13, lineHeight: 1.55 }}><b style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Sparkles size={15}/>Identity matching</b><div style={{ marginTop: 4 }}>Profiles combine account IDs and exact email or phone matches. Anonymous website browsing is not yet included in this dataset. Notification consent remains separate from a push subscription.</div></div>
    <section style={{ ...card, padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "16px 16px 0", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}><div><h2 style={{ margin: 0, fontSize: 18, color: "#352719" }}>Audience segments <span style={{ fontSize: 12, color: "#927a64", fontWeight: 500 }}>· counts update with the profile data</span></h2></div><button style={button} onClick={() => setShowCreate((v) => !v)}><Plus size={15}/>Create segment</button></div>
      <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: 14 }}>{allSegments.map((segment) => <button key={segment.id} onClick={() => setFilter(segment.id)} style={{ flex: "0 0 auto", border: filter === segment.id ? "1px solid #ad6639" : "1px solid #e9ded3", background: filter === segment.id ? "#fff2e7" : "white", color: "#513c29", borderRadius: 10, padding: "9px 11px", textAlign: "left", cursor: "pointer" }}><span style={{ display: "block", fontSize: 12, fontWeight: 650 }}>{segment.name}</span><strong style={{ display: "block", marginTop: 3, fontSize: 17 }}>{countFor(segment)}</strong></button>)}</div>
      {showCreate && <form onSubmit={saveSegment} style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "0 16px 14px" }}><input autoFocus value={segmentName} onChange={(e) => setSegmentName(e.target.value)} maxLength={60} required placeholder="Segment name, e.g. No-order profiles" style={{ flex: "1 1 230px", minWidth: 0, padding: 10, border: "1px solid #e4d8ca", borderRadius: 9 }}/><span style={{ alignSelf: "center", color: "#806b58", fontSize: 12 }}>Rule: no completed orders</span><button style={{ ...button, background: "#2c1f14", color: "white" }}>Save segment</button><button type="button" style={button} onClick={() => setShowCreate(false)}><X size={14}/>Cancel</button></form>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: 14, borderTop: "1px solid #f0e8e0" }}><label style={{ position: "relative", flex: "1 1 260px" }}><Search size={16} style={{ position: "absolute", left: 11, top: 12, color: "#9c8875" }}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, phone, city or source" aria-label="Search audience" style={{ width: "100%", boxSizing: "border-box", padding: 10, paddingLeft: 35, border: "1px solid #e4d8ca", borderRadius: 9 }}/></label><span style={{ alignSelf: "center", color: "#806b58", fontSize: 13 }}>{contacts.length} profiles</span></div>
      {loading ? <p style={{ padding: 20, color: "#8c7060" }}>Loading audience…</p> : error ? <p role="alert" style={{ padding: 20, color: "#a33" }}>{error}</p> : contacts.length === 0 ? <p style={{ padding: 20, color: "#8c7060" }}>No profiles match this segment.</p> : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 850 }}><thead><tr>{["Contact", "Location", "Orders", "Lifetime value", "Lead status", "Push & consent", "Sources"].map((title) => <th key={title} style={{ textAlign: "left", padding: "12px 14px", background: "#fcf8f3", color: "#84694f", fontSize: 11, textTransform: "uppercase", letterSpacing: ".06em" }}>{title}</th>)}</tr></thead><tbody>{contacts.map((item) => <tr key={item.id} style={{ borderTop: "1px solid #f3ece5" }}><td style={{ padding: "13px 14px" }}><strong style={{ display: "block", color: "#362719" }}>{item.name || "Guest / anonymous"}</strong><small style={{ color: "#8c7060" }}>{item.email || item.phone || "No contact detail"}</small><small style={{ display: "block", color: "#a18c77", marginTop: 3 }}>ID · {item.id}</small></td><td style={{ padding: "13px 14px", color: "#715f4c" }}>{item.city || "—"}</td><td style={{ padding: "13px 14px" }}>{item.orderCount}</td><td style={{ padding: "13px 14px" }}>₹{Number(item.lifetimeValue || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}</td><td style={{ padding: "13px 14px" }}>{item.leadStatuses?.join(", ") || "—"}</td><td style={{ padding: "13px 14px" }}><b>{item.pushStatus}</b>{item.notificationConsent && <small style={{ display: "block", color: "#315b48", marginTop: 3 }}>Notification opted in</small>}{item.pushDevices?.[0] && <small style={{ display: "block", color: "#8c7060", marginTop: 3 }}>{[item.pushDevices[0].platform, item.pushDevices[0].browser, item.pushDevices[0].language].filter(Boolean).join(" · ")}</small>}</td><td style={{ padding: "13px 14px", color: "#715f4c" }}>{item.sources?.join(", ") || "—"}{item.gameStats?.gamesPlayed > 0 && <small style={{ display: "block", color: "#8c7060", marginTop: 3 }}>{item.gameStats.gamesPlayed} games · best {item.gameStats.bestScore}</small>}</td></tr>)}</tbody></table></div>}
      <div style={{ padding: "11px 16px", borderTop: "1px solid #f0e8e0", color: "#927f6c", fontSize: 11 }}>Exports include only the currently visible profiles and fields shown above. Store custom segments are saved in this browser.</div>
    </section>
  </div>;
}
