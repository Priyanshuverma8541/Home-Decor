import { useEffect, useState } from "react";
import { Heart, X, ArrowRight, BriefcaseBusiness, Home, Hammer, ShoppingBag, MapPin, Building2, Gamepad2, BookOpen } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { audienceExperienceAPI } from "../../services/api.js";
import { productAPI } from "../../services/api.js";
import { getProductImage } from "../../utils/productImage.js";

const visitorId = () => {
  let id = localStorage.getItem("sl_audience_visitor_id");
  if (!id) { id = globalThis.crypto?.randomUUID?.() || "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }); localStorage.setItem("sl_audience_visitor_id", id); }
  return id;
};
const interests = [
  { id: "careers", label: "Jobs & Career Opportunities", Icon: BriefcaseBusiness, to: "/career-growth" },
  { id: "properties", label: "Rental Properties & Housing", Icon: Home, to: "/living" },
  { id: "buildhub", label: "Home Construction & BuildHub", Icon: Hammer, to: "/buildhub" },
  { id: "shopping", label: "Shopping & Products", Icon: ShoppingBag, to: "/shop" },
  { id: "services", label: "Local Services", Icon: MapPin, to: "/explorer" },
  { id: "business", label: "Business & Entrepreneurship", Icon: Building2, to: "/growth-livings" },
  { id: "entertainment", label: "Entertainment & Games", Icon: Gamepad2, to: "/games" },
  { id: "learning", label: "Learning & Exploration", Icon: BookOpen, to: "/development" },
];

export default function PersonalizationExperience({ showRecommendations = false }) {
  const { user } = useAuth();
  const [selected, setSelected] = useState([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [products, setProducts] = useState([]);
  const [marketingChannels, setMarketingChannels] = useState([]);
  const load = () => Promise.all([audienceExperienceAPI.getPreferences(visitorId()), user?._id ? audienceExperienceAPI.getMarketingPreferences().catch(() => ({ data: { preferences: { channels: [] } } })) : Promise.resolve({ data: { preferences: { channels: [] } } })]).then(([{ data }, marketing]) => {
    const next = data.preferences?.personalizationConsent ? data.preferences.interests || [] : [];
    setSelected(next); setMarketingChannels(marketing.data.preferences?.channels || []); localStorage.setItem("sl_audience_interests", JSON.stringify(next));
    setOpen(!next.length && sessionStorage.getItem("sl_personalization_dismissed") !== "true");
  }).catch(() => {}).finally(() => setLoaded(true));
  useEffect(() => { load(); }, [user?._id]);
  useEffect(() => { if (!selected.includes("shopping")) { setProducts([]); return; } productAPI.getAll({ limit: 4 }).then(({ data }) => setProducts((data.products || []).slice(0, 4))).catch(() => setProducts([])); }, [selected.join("|")]);
  const toggle = (id) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const toggleMarketingChannel = (channel) => setMarketingChannels((current) => current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]);
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setNotice("");
    try {
      await audienceExperienceAPI.savePreferences({ visitorId: visitorId(), interests: selected, personalizationConsent: selected.length > 0 });
      if (user?._id) await audienceExperienceAPI.saveMarketingPreferences({ channels: marketingChannels, granted: marketingChannels.length > 0 });
      localStorage.setItem("sl_audience_interests", JSON.stringify(selected)); sessionStorage.setItem("sl_personalization_dismissed", "true"); setNotice("Your interests are saved. Recommendations will use these choices."); setOpen(false);
    } catch (error) { setNotice(error.response?.data?.message || "Could not save preferences. Try again."); }
    finally { setSaving(false); }
  };
  const clear = async () => {
    setSaving(true); setNotice("");
    try { await audienceExperienceAPI.savePreferences({ visitorId: visitorId(), interests: [], personalizationConsent: false }); setSelected([]); localStorage.setItem("sl_audience_interests", "[]"); sessionStorage.setItem("sl_personalization_dismissed", "true"); setOpen(false); setNotice("Saved interests and recommendations were cleared."); }
    catch (error) { setNotice(error.response?.data?.message || "Could not clear preferences. Try again."); }
    finally { setSaving(false); }
  };
  const dismiss = () => { sessionStorage.setItem("sl_personalization_dismissed", "true"); setOpen(false); };
  const picks = interests.filter((item) => selected.includes(item.id));

  return <>
    {showRecommendations && picks.length > 0 && <section aria-label="Recommended for you" style={{ maxWidth: 1180, margin: "16px auto", padding: "16px clamp(14px,3vw,28px)", borderRadius: 18, border: "1px solid #e9dfd2", background: "linear-gradient(120deg,#fffaf1,#eff6ed)" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><div><small style={{ color: "#9b653d", fontWeight: 800, letterSpacing: ".1em" }}>FOR YOU</small><h2 style={{ margin: "4px 0 0", color: "#2c1f14", fontSize: 19 }}>Picked around your interests</h2></div><button type="button" onClick={() => setOpen(true)} style={{ border: 0, background: "transparent", color: "#715535", cursor: "pointer", fontWeight: 700 }}>Edit interests</button></div><div style={{ display: "flex", gap: 9, overflowX: "auto", marginTop: 13 }}>{picks.map(({ id, label, Icon, to }) => <a key={id} href={to} style={{ minWidth: 190, display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 12, background: "white", color: "#3b3024", textDecoration: "none", border: "1px solid #eee4da" }}><Icon size={18} color="#a65a33"/><span style={{ fontSize: 13, fontWeight: 650 }}>{label}</span><ArrowRight size={14}/></a>)}</div>{products.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, marginTop: 12 }}>{products.map((product) => <a key={product._id} href={`/product/${product._id}`} style={{ overflow: "hidden", border: "1px solid #eee4da", borderRadius: 12, background: "white", color: "#3b3024", textDecoration: "none" }}><img src={getProductImage(product)} alt={product.name} loading="lazy" style={{ display: "block", width: "100%", aspectRatio: "1.35", objectFit: "cover" }}/><span style={{ display: "grid", gap: 4, padding: 10 }}><small style={{ color: "#8b7866" }}>{product.category}</small><b style={{ fontSize: 12 }}>{product.name}</b></span></a>)}</div>}</section>}
    <button type="button" onClick={() => setOpen(true)} aria-label="Edit your interests" title="Personalize your experience" style={{ position: "fixed", left: 16, bottom: "calc(18px + env(safe-area-inset-bottom, 0px))", zIndex: 75, width: 46, height: 46, display: "grid", placeItems: "center", border: "1px solid #e6d7c8", borderRadius: "50%", background: "#fffaf3", color: "#8d4f2c", boxShadow: "0 8px 22px rgba(44,31,20,.16)", cursor: "pointer" }}><Heart size={20}/></button>
    {notice && <div role="status" style={{ position: "fixed", left: 70, bottom: 24, zIndex: 1200, padding: "10px 14px", borderRadius: 10, background: "#2d5544", color: "white", boxShadow: "0 8px 22px #0002", fontSize: 13 }}>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss" style={{ marginLeft: 10, background: "none", color: "white", border: 0, cursor: "pointer" }}>×</button></div>}
    {open && <div role="dialog" aria-modal="true" aria-labelledby="sl-interest-title" style={{ position: "fixed", inset: 0, zIndex: 1300, display: "grid", placeItems: "center", padding: 14, background: "rgba(30,26,20,.48)" }}><form onSubmit={save} style={{ position: "relative", width: "min(620px,100%)", maxHeight: "90dvh", overflow: "auto", borderRadius: 22, background: "#fffdf9", padding: "clamp(20px,4vw,34px)", boxShadow: "0 24px 90px #0003" }}><button type="button" onClick={dismiss} aria-label="Close" style={{ position: "absolute", right: 14, top: 14, border: 0, background: "transparent", color: "#766653", cursor: "pointer" }}><X size={20}/></button><small style={{ color: "#a55e37", fontWeight: 800, letterSpacing: ".12em" }}>SAVITRI LIVINGS · YOUR EXPERIENCE</small><h2 id="sl-interest-title" style={{ margin: "8px 32px 5px 0", color: "#2c1f14", fontSize: 27 }}>What are you interested in?</h2><p style={{ margin: "0 0 18px", color: "#786958", fontSize: 13, lineHeight: 1.6 }}>Choose a few interests to personalize homepage links and recommendations. You can change these anytime. Saving is optional.</p><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 8 }}>{interests.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={selected.includes(id)} onClick={() => toggle(id)} style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", minHeight: 48, border: `1px solid ${selected.includes(id) ? "#a95e35" : "#e8ded3"}`, background: selected.includes(id) ? "#fff2e8" : "white", color: "#443526", borderRadius: 11, padding: "10px 12px", cursor: "pointer" }}><Icon size={17} color="#a95e35"/><span style={{ fontSize: 12, fontWeight: 650 }}>{label}</span><span style={{ marginLeft: "auto", color: "#a95e35" }}>{selected.includes(id) ? "✓" : ""}</span></button>)}</div>{user?._id && <fieldset style={{ margin: "16px 0 0", border: "1px solid #e8ded3", borderRadius: 12, padding: "11px 13px" }}><legend style={{ padding: "0 5px", color: "#614d38", fontSize: 12, fontWeight: 700 }}>Optional updates & offers</legend><p style={{ margin: "0 0 7px", color: "#857361", fontSize: 11 }}>This choice is separate from analytics and can be changed anytime.</p>{[["whatsapp", "WhatsApp"], ["email", "Email"]].map(([channel, label]) => <label key={channel} style={{ display: "inline-flex", alignItems: "center", gap: 6, marginRight: 18, color: "#584532", fontSize: 12 }}><input type="checkbox" checked={marketingChannels.includes(channel)} onChange={() => toggleMarketingChannel(channel)}/>{label}</label>)}</fieldset>}<div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginTop: 20 }}><button type="button" onClick={dismiss} style={{ border: 0, background: "transparent", color: "#796b59", cursor: "pointer", padding: "10px 4px" }}>Not now</button><span style={{ display: "flex", gap: 8 }}><button type="button" disabled={saving || !selected.length} onClick={clear} style={{ border: "1px solid #e3d8cb", borderRadius: 10, background: "white", color: "#715f4c", padding: "9px 11px", fontWeight: 650, cursor: selected.length ? "pointer" : "not-allowed" }}>Clear saved interests</button><button disabled={saving} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: 0, borderRadius: 10, background: "#2c1f14", color: "white", padding: "11px 16px", fontWeight: 700, cursor: "pointer" }}>{saving ? "Saving…" : "Save choices"}<ArrowRight size={15}/></button></span></div>{!loaded && <small style={{ display: "block", marginTop: 10, color: "#9a8977" }}>Loading saved choices…</small>}</form></div>}
  </>;
}
