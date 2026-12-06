import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, Search, Users, UserRoundCheck, ShoppingBag, MessageSquareText, Megaphone, Plus, X, Sparkles } from "lucide-react";
import { audienceAPI, marketingAPI } from "../../services/api.js";

const card = { background: "#fff", border: "1px solid #f0e8e0", borderRadius: 16, padding: 18 };
const button = { display: "inline-flex", alignItems: "center", gap: 7, border: "1px solid #e6d9ca", borderRadius: 10, padding: "9px 12px", background: "#fff", color: "#4b3827", cursor: "pointer", fontWeight: 600 };
const presets = [
  { id: "all", label: "All profiles", test: () => true },
  { id: "customers", label: "Customers", test: (p) => p.orderCount > 0 },
  { id: "leads", label: "Leads", test: (p) => p.leadStatuses?.length > 0 },
  { id: "subscribed", label: "Push subscribers", test: (p) => p.pushStatus === "subscribed" },
  { id: "arcade", label: "Hit Machar players", test: (p) => p.sources?.includes("hit-machar") && p.gameStats?.gamesPlayed > 0 },
];
const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
const singleRuleMatches = (profile, rule) => ({
  "no-orders": Number(profile.orderCount || 0) === 0,
  customers: Number(profile.orderCount || 0) > 0,
  leads: (profile.leadStatuses || []).length > 0,
  subscribed: profile.pushStatus === "subscribed",
  partners: (profile.relationships || []).includes("Partner"),
  marketable: profile.marketingConsent === true,
})[rule] || false;
const ruleMatches = (profile, filters = {}) => {
  const rules = filters.audienceRules?.length ? filters.audienceRules : [filters.audienceRule].filter(Boolean);
  if (!rules.length) return false;
  const matches = rules.map((rule) => singleRuleMatches(profile, rule));
  return filters.audienceOperator === "OR" ? matches.some(Boolean) : matches.every(Boolean);
};

export default function Audience() {
  const [data, setData] = useState({ contacts: [], totals: {} });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [segments, setSegments] = useState([]);
  const [segmentName, setSegmentName] = useState("");
  const [segmentRule, setSegmentRule] = useState("no-orders");
  const [segmentRule2, setSegmentRule2] = useState("none");
  const [segmentOperator, setSegmentOperator] = useState("AND");
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = () => { setLoading(true); setError(""); Promise.all([audienceAPI.getAll(), marketingAPI.audiences()]).then(([{ data: result }, { data: saved }]) => { setData(result); setSegments((saved.audiences || []).filter((segment) => segment.kind === "saved-filter")); }).catch((err) => setError(err.response?.data?.message || "Audience data could not be loaded.")).finally(() => setLoading(false)); };
  useEffect(() => { refresh(); }, []);

  const activeSegment = segments.find((s) => String(s._id) === filter);
  const selectedPreset = presets.find((s) => s.id === filter);
  const matchesSegment = (item) => activeSegment ? ruleMatches(item, activeSegment.filters) : selectedPreset ? selectedPreset.test(item) : true;
  const contacts = useMemo(() => data.contacts.filter((item) => {
    const searchable = `${item.name} ${item.email} ${item.phone} ${item.city} ${(item.sources || []).join(" ")}`.toLowerCase();
    return searchable.includes(query.toLowerCase()) && matchesSegment(item);
  }), [data.contacts, query, filter, segments]);
  const countFor = (segment) => segment.test ? data.contacts.filter(segment.test).length : data.contacts.filter((profile) => ruleMatches(profile, segment.filters)).length;
  const saveSegment = async (event) => {
    event.preventDefault(); const name = segmentName.trim(); if (!name) return;
    const audienceRules = [segmentRule, ...(segmentRule2 === "none" ? [] : [segmentRule2])];
    try { const { data: result } = await marketingAPI.createAudience({ name, description: "Dynamic unified audience segment", kind: "saved-filter", filters: { audienceRules, audienceOperator: segmentOperator } }); const next = [...segments, result.audience]; setSegments(next); setFilter(String(result.audience._id)); setSegmentName(""); setShowCreate(false); }
    catch (err) { setError(err.response?.data?.message || "Could not save this segment."); }
  };
  const exportCsv = () => {
    const rows = [["Customer ID", "Name", "Email", "Phone", "City", "Company", "Relationships", "Interests", "Marketing opt-in", "Marketing channels", "Sources", "Campaigns", "Activities", "Last activity", "Orders", "Lifetime value (INR)", "Lead status", "Push status", "First seen"], ...contacts.map((p) => [p.id, p.name, p.email, p.phone, p.city, p.company, (p.relationships || []).join("; "), (p.interests || []).join("; "), p.marketingConsent ? "yes" : "no", (p.marketingChannels || []).join("; "), (p.sources || []).join("; "), (p.campaignNames || []).join("; "), p.activityCount, p.lastActivity, p.orderCount, p.lifetimeValue, (p.leadStatuses || []).join("; "), p.pushStatus, p.firstSeen])];
    const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "savitri-livings-audience.csv"; link.click(); URL.revokeObjectURL(url);
  };
  const statCards = [[Users, "Unified profiles", data.totals.contacts, "#a35b2a"], [UserRoundCheck, "Customer accounts", data.totals.customers, "#47745e"], [MessageSquareText, "Leads", data.totals.leads, "#6d5a9d"], [UserRoundCheck, "Partner records", data.totals.partners, "#53735c"], [ShoppingBag, "Push subscribers", data.totals.pushSubscribers, "#43758a"], [Megaphone, "Campaigns", data.totals.campaigns, "#906340"]];
  const allSegments = [...presets.map((p) => ({ ...p, name: p.label })), ...segments.map((segment) => ({ ...segment, id: String(segment._id) }))];

  return <div style={{ display: "grid", gap: 18 }}>
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap" }}><div><p className="section-tag">Audience Intelligence</p><h1 style={{ margin: "0 0 5px", color: "#2c1f14" }}>Unified audience</h1><p style={{ margin: 0, color: "#8c7060" }}>A joined view of customer accounts, guest orders, enquiries and notification opt-ins.</p></div><div style={{ display: "flex", gap: 8 }}><button style={button} onClick={refresh} disabled={loading}><RefreshCw size={15}/>Refresh</button><button style={{ ...button, background: "#2c1f14", color: "white", borderColor: "#2c1f14" }} onClick={exportCsv} disabled={!contacts.length}><Download size={15}/>Export {contacts.length} profiles</button></div></header>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>{statCards.map(([Icon, label, value, color]) => <article key={label} style={card}><div style={{ display: "flex", alignItems: "center", gap: 9, color: "#8c7060", fontSize: 13 }}><Icon size={17} color={color}/>{label}</div><strong style={{ display: "block", marginTop: 10, color: "#2c1f14", fontSize: 27 }}>{value ?? "—"}</strong></article>)}</div>
    <div style={{ ...card, background: "#fffaf3", color: "#715535", fontSize: 13, lineHeight: 1.55 }}><b style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Sparkles size={15}/>Identity matching</b><div style={{ marginTop: 4 }}>Profiles combine account IDs and exact email or phone matches. Anonymous website browsing is not yet included in this dataset. Notification consent remains separate from a push subscription.</div></div>
    <section style={{ ...card, padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "16px 16px 0", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}><div><h2 style={{ margin: 0, fontSize: 18, color: "#352719" }}>Audience segments <span style={{ fontSize: 12, color: "#927a64", fontWeight: 500 }}>· counts update with the profile data</span></h2></div><button style={button} onClick={() => setShowCreate((v) => !v)}><Plus size={15}/>Create segment</button></div>
      <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: 14 }}>{allSegments.map((segment) => <button key={segment.id} onClick={() => setFilter(segment.id)} style={{ flex: "0 0 auto", border: filter === segment.id ? "1px solid #ad6639" : "1px solid #e9ded3", background: filter === segment.id ? "#fff2e7" : "white", color: "#513c29", borderRadius: 10, padding: "9px 11px", textAlign: "left", cursor: "pointer" }}><span style={{ display: "block", fontSize: 12, fontWeight: 650 }}>{segment.name}</span><strong style={{ display: "block", marginTop: 3, fontSize: 17 }}>{countFor(segment)}</strong></button>)}</div>
      {showCreate && <form onSubmit={saveSegment} style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "0 16px 14px" }}><input autoFocus value={segmentName} onChange={(e) => setSegmentName(e.target.value)} maxLength={120} required placeholder="Segment name" style={{ flex: "1 1 210px", minWidth: 0, padding: 10, border: "1px solid #e4d8ca", borderRadius: 9 }}/><select value={segmentRule} onChange={(e) => setSegmentRule(e.target.value)} aria-label="First segment rule" style={{ padding: 10, border: "1px solid #e4d8ca", borderRadius: 9 }}><option value="no-orders">No orders</option><option value="customers">Has orders</option><option value="leads">Has a lead</option><option value="subscribed">Push subscribers</option><option value="partners">Partner contacts</option><option value="marketable">Marketing opt-in</option></select><select value={segmentOperator} onChange={(e) => setSegmentOperator(e.target.value)} aria-label="Combine conditions" style={{ padding: 10, border: "1px solid #e4d8ca", borderRadius: 9 }}><option>AND</option><option>OR</option></select><select value={segmentRule2} onChange={(e) => setSegmentRule2(e.target.value)} aria-label="Second segment rule" style={{ padding: 10, border: "1px solid #e4d8ca", borderRadius: 9 }}><option value="none">No second rule</option><option value="no-orders">No orders</option><option value="customers">Has orders</option><option value="leads">Has a lead</option><option value="subscribed">Push subscribers</option><option value="partners">Partner contacts</option><option value="marketable">Marketing opt-in</option></select><button style={{ ...button, background: "#2c1f14", color: "white" }}>Save segment</button><button type="button" style={button} onClick={() => setShowCreate(false)}><X size={14}/>Cancel</button></form>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: 14, borderTop: "1px solid #f0e8e0" }}><label style={{ position: "relative", flex: "1 1 260px" }}><Search size={16} style={{ position: "absolute", left: 11, top: 12, color: "#9c8875" }}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, phone, city or source" aria-label="Search audience" style={{ width: "100%", boxSizing: "border-box", padding: 10, paddingLeft: 35, border: "1px solid #e4d8ca", borderRadius: 9 }}/></label><span style={{ alignSelf: "center", color: "#806b58", fontSize: 13 }}>{contacts.length} profiles</span></div>
      {loading ? <p style={{ padding: 20, color: "#8c7060" }}>Loading audience…</p> : error ? <p role="alert" style={{ padding: 20, color: "#a33" }}>{error}</p> : contacts.length === 0 ? <p style={{ padding: 20, color: "#8c7060" }}>No profiles match this segment.</p> : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1080 }}><thead><tr>{["Contact", "Location", "Relationships & interests", "Orders", "Lifetime value", "Lead status", "Consent", "Sources & activity"].map((title) => <th key={title} style={{ textAlign: "left", padding: "12px 14px", background: "#fcf8f3", color: "#84694f", fontSize: 11, textTransform: "uppercase", letterSpacing: ".06em" }}>{title}</th>)}</tr></thead><tbody>{contacts.map((item) => <tr key={item.id} style={{ borderTop: "1px solid #f3ece5" }}><td style={{ padding: "13px 14px" }}><strong style={{ display: "block", color: "#362719" }}>{item.name || "Guest / anonymous"}</strong>{item.company && <small style={{ display: "block", color: "#715f4c" }}>{item.company}</small>}<small style={{ color: "#8c7060" }}>{item.email || item.phone || "No contact detail"}</small><small style={{ display: "block", color: "#a18c77", marginTop: 3 }}>ID · {item.id}</small></td><td style={{ padding: "13px 14px", color: "#715f4c" }}>{item.city || "—"}</td><td style={{ padding: "13px 14px" }}>{item.relationships?.join(", ") || "Customer"}{item.partnerStatuses?.length > 0 && <small style={{ display: "block", color: "#8c7060" }}>{item.partnerStatuses.join(", ")}</small>}{item.interests?.length > 0 && <small style={{ display: "block", color: "#8c7060", marginTop: 3 }}>{item.interests.join(", ")}</small>}</td><td style={{ padding: "13px 14px" }}>{item.orderCount}</td><td style={{ padding: "13px 14px" }}>₹{Number(item.lifetimeValue || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}</td><td style={{ padding: "13px 14px" }}>{item.leadStatuses?.join(", ") || "—"}</td><td style={{ padding: "13px 14px" }}><b>{item.marketingConsent ? `Offers · ${item.marketingChannels?.join(", ")}` : "No marketing opt-in"}</b>{item.pushStatus === "subscribed" && <small style={{ display: "block", color: "#315b48", marginTop: 3 }}>Push subscribed</small>}{item.notificationConsent && <small style={{ display: "block", color: "#315b48", marginTop: 3 }}>Game notifications opted in</small>}</td><td style={{ padding: "13px 14px", color: "#715f4c" }}>{item.sources?.join(", ") || "—"}{item.lastActivity && <small style={{ display: "block", color: "#8c7060", marginTop: 3 }}>{item.lastActivity} · {item.activityCount} activities</small>}{item.campaignNames?.length > 0 && <small style={{ display: "block", color: "#8c7060", marginTop: 3 }}>Campaign: {item.campaignNames.join(", ")}</small>}{item.gameStats?.gamesPlayed > 0 && <small style={{ display: "block", color: "#8c7060", marginTop: 3 }}>{item.gameStats.gamesPlayed} games · best {item.gameStats.bestScore}</small>}</td></tr>)}</tbody></table></div>}
      <div style={{ padding: "11px 16px", borderTop: "1px solid #f0e8e0", color: "#927f6c", fontSize: 11 }}>Exports include only the currently visible profiles and fields shown above. Saved segment rules are stored with the Marketing audiences and their membership counts recalculate from unified profiles.</div>
    </section>
  </div>;
}
