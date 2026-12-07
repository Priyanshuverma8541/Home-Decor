import { useEffect, useState } from "react";
import { BellRing, Mail, MessageCircle, Settings2, Megaphone, ShieldCheck } from "lucide-react";
import Marketing from "./Marketing.jsx";
import PushNotifications from "./PushNotifications.jsx";
import { Campaigns } from "./OtherPages.jsx";
import { marketingAPI } from "../../services/api.js";

const tabs = [["overview", "Overview", Megaphone], ["campaigns", "Email & WhatsApp", MessageCircle], ["push", "Push notifications", BellRing], ["setup", "Setup", Settings2]];
const surface = { background: "#fff", border: "1px solid #eee4da", borderRadius: 14, padding: 18 };
const muted = { color: "#8c7060", fontSize: 13, lineHeight: 1.55 };

function Setup() {
  const [channels, setChannels] = useState(null);
  useEffect(() => { marketingAPI.integrations().then(({ data }) => setChannels(data.integrations || {})).catch(() => setChannels({})); }, []);
  const rows = [
    ["Web push", "Browser push campaigns, subscriptions and sites", channels?.push?.configured, "VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY"],
    ["Email", "Transactional and marketing email delivery", channels?.email?.configured, "SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM_NAME"],
    ["WhatsApp", "WhatsApp Business messaging provider", channels?.whatsapp?.configured, "WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID"],
  ];
  return <div style={{ display: "grid", gap: 16 }}>
    <header><p className="section-tag">Workspace administration</p><h2 style={{ margin: 0 }}>Marketing setup</h2><p style={muted}>Connect each delivery channel on the backend, then manage campaigns for the corresponding business or website. Secret credentials stay server-side and are never returned to this admin screen.</p></header>
    <section style={{ ...surface, display: "grid", gap: 0 }}><h3 style={{ margin: "0 0 8px" }}>Channel connections</h3>{rows.map(([name, description, configured, variables], index) => <article key={name} style={{ padding: "14px 0", borderTop: "1px solid #f0e8e0", display: "grid", gridTemplateColumns: "minmax(170px,.7fr) minmax(220px,1.3fr)", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "start", gap: 10 }}>{index === 0 ? <BellRing size={18}/> : index === 1 ? <Mail size={18}/> : <MessageCircle size={18}/>}<div><b>{name}</b><div style={{ ...muted, marginTop: 4 }}>{description}</div></div></div>
      <div><b style={{ color: configured ? "#28744e" : "#9a6a26", fontSize: 13 }}>{configured ? "Connected" : "Needs configuration"}</b><p style={{ ...muted, margin: "5px 0" }}>Configure in the backend environment: <code style={{ fontSize: 11 }}>{variables}</code></p></div>
    </article>)}</section>
    <section style={{ ...surface, background: "#fcf8f3" }}><h3 style={{ margin: "0 0 7px", display: "flex", gap: 8, alignItems: "center" }}><ShieldCheck size={18}/>Business and website workspaces</h3><p style={{ ...muted, margin: 0 }}>Push campaigns currently support Savitri Livings, Savitri Kolkata, SaviNexa and GangaBhog. Select the business in the Push notifications workspace before creating or sending a campaign. Each site needs its own subscription setup and matching website URL. Email and WhatsApp provider credentials currently use the shared backend connection.</p></section>
    <p style={{ ...muted, margin: 0 }}>Use provider approved credentials and send only to contacts with the matching channel consent. Channel connection status confirms credentials are present; it does not confirm message delivery.</p>
  </div>;
}

export default function MarketingCloud() {
  const [tab, setTab] = useState("overview");
  const content = tab === "overview" ? <Marketing/> : tab === "campaigns" ? <Campaigns/> : tab === "push" ? <PushNotifications/> : <Setup/>;
  return <div style={{ display: "grid", gap: 16 }}>
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 12, flexWrap: "wrap" }}><div><p className="section-tag">Users Data · campaign workspace</p><h2 style={{ margin: 0, color: "#2c1f14" }}>Marketing Cloud</h2><p style={{ ...muted, margin: "4px 0 0" }}>Coordinate customer audiences and outreach across your businesses and websites.</p></div></header>
    <nav aria-label="Marketing Cloud sections" style={{ display: "flex", gap: 5, overflowX: "auto", borderBottom: "1px solid #eadfd4" }}>{tabs.map(([id, label, Icon]) => <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined} style={{ display: "inline-flex", alignItems: "center", gap: 7, flex: "0 0 auto", padding: "10px 12px", border: 0, borderBottom: tab === id ? "2px solid #b66a3d" : "2px solid transparent", background: "transparent", color: tab === id ? "#8b4828" : "#705c48", fontWeight: 650, cursor: "pointer" }}><Icon size={15}/>{label}</button>)}</nav>
    <section key={tab}>{content}</section>
  </div>;
}
