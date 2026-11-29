import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BellRing, Gamepad2, Maximize2, Play, ShieldCheck } from "lucide-react";
import { API_BASE_URL, arcadeAudienceAPI } from "../../services/api.js";
import { pushClient } from "../../services/push.js";

const makeId = () => {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
};
const getParticipantId = () => { let id = localStorage.getItem("sl_hit_machar_participant"); if (!id) { id = makeId(); localStorage.setItem("sl_hit_machar_participant", id); } return id; };

const shell = { position: "fixed", inset: 0, zIndex: 150, overflow: "auto", display: "grid", placeItems: "center", padding: 22, boxSizing: "border-box", background: "radial-gradient(ellipse at 50% 0,#fff9e9,#f5efe4 64%,#eae0d1)", color: "#382a1c", fontFamily: "Inter,ui-sans-serif,system-ui,sans-serif" };
const card = { width: "min(100%,430px)", padding: "clamp(22px,6vw,34px)", boxSizing: "border-box", border: "1px solid #e7d9c3", borderRadius: 25, background: "#fffdf9", boxShadow: "0 24px 70px #49351e24" };
const inputStyle = { width: "100%", boxSizing: "border-box", minHeight: 48, marginTop: 8, padding: "0 13px", border: "1px solid #d9cbbb", borderRadius: 12, background: "#fff", color: "#33291f", font: "inherit", fontSize: 15, outlineColor: "#a97a42" };
const mainButton = { minHeight: 48, padding: "0 17px", border: 0, borderRadius: 12, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 9, background: "#2c5144", color: "#fff", fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" };

export default function HitMacharPage() {
  const [participantId] = useState(getParticipantId);
  const [name, setName] = useState(() => localStorage.getItem("sl_hit_machar_name") || "");
  const [notificationsOptIn, setNotificationsOptIn] = useState(() => localStorage.getItem("sl_hit_machar_notifications") === "true");
  const [view, setView] = useState("entry");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [players, setPlayers] = useState(null);
  const [pushStatus, setPushStatus] = useState({ loading: true, subscribed: false, supported: false, config: null });
  const [identity, setIdentity] = useState(null);
  const [sessionId, setSessionId] = useState("");

  useEffect(() => {
    let live = true;
    arcadeAudienceAPI.stats().then(({ data }) => { if (live) setPlayers(Number(data.players || 0)); }).catch(() => { if (live) setPlayers(-1); });
    pushClient.status("app_savitri_livings").then((result) => { if (live) setPushStatus({ loading: false, subscribed: result.subscribed, supported: result.supported, config: result }); }).catch(() => { if (live) setPushStatus({ loading: false, subscribed: false, supported: "Notification" in window && "serviceWorker" in navigator && "PushManager" in window, config: null }); });
    return () => { live = false; };
  }, []);

  const enterGame = async (playerIdentity = identity) => {
    const nextSession = makeId(); setSessionId(nextSession);
    if (playerIdentity?.id && playerIdentity?.signature) {
      try { const { data } = await arcadeAudienceAPI.startHitMachar({ participantId: playerIdentity.id, signature: playerIdentity.signature, sessionId: nextSession }); setPlayers(Number(data.players || 0)); }
      catch { /* Keep offline play available; the saved name remains in Audience. */ }
    }
    setView("playing");
  };
  const savePlayer = async (event) => {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const cleanName = name.trim().replace(/\s+/g, " ");
      const { data } = await arcadeAudienceAPI.registerHitMachar({ name: cleanName, participantId, notificationsOptIn });
      localStorage.setItem("sl_hit_machar_name", cleanName);
      localStorage.setItem("sl_hit_machar_notifications", String(notificationsOptIn));
      setName(cleanName); setIdentity(data.participant); setPlayers(Number(data.players || 0));
      if (!notificationsOptIn && pushStatus.subscribed) await pushClient.disable("app_savitri_livings").catch(() => {});
      if (notificationsOptIn && pushStatus.subscribed) await pushClient.enable("app_savitri_livings", data.participant, pushStatus.config).catch(() => {});
      if (notificationsOptIn && !pushStatus.subscribed) setView("notifications");
      else await enterGame(data.participant);
    } catch (submitError) { setError(submitError.response?.data?.message || "We couldn’t save your name. Check your connection and try again."); }
    finally { setBusy(false); }
  };

  const enableNotifications = async () => {
    setBusy(true); setError("");
    try {
      if (!pushStatus.config?.configured) throw new Error("Savitri Livings browser notifications are not configured yet. You can still play.");
      await pushClient.enable("app_savitri_livings", identity, pushStatus.config);
      setPushStatus((current) => ({ ...current, subscribed: true })); await enterGame(identity);
    } catch (pushError) { setError(pushError.message || "Notifications could not be enabled. You can still play."); }
    finally { setBusy(false); }
  };

  const frameUrl = new URL("/games/hit-machar/index.html", window.location.origin);
  frameUrl.searchParams.set("api", API_BASE_URL);
  if (identity?.id) { frameUrl.searchParams.set("participant", identity.id); frameUrl.searchParams.set("signature", identity.signature); }
  if (sessionId) frameUrl.searchParams.set("session", sessionId);
  if (players !== null && players >= 0) frameUrl.searchParams.set("players", String(players));
  const fullscreen = () => document.getElementById("hit-machar-frame")?.requestFullscreen?.();

  return <main style={view === "playing" ? { position: "fixed", inset: 0, zIndex: 150, overflow: "hidden", background: "#fff" } : shell}>
    {view === "playing" ? <>
      <iframe id="hit-machar-frame" title="Hit Machar — Savitri Arcade" src={frameUrl.toString()} allow="autoplay; fullscreen" style={{ width: "100%", height: "100%", border: 0, display: "block" }}/>
      <div style={{ position: "absolute", top: "max(10px,env(safe-area-inset-top))", left: 12, display: "flex", gap: 7, zIndex: 2 }}>
        <Link to="/games" aria-label="Back to games" style={{ display: "grid", placeItems: "center", width: 38, height: 38, borderRadius: 999, border: "1px solid #ffffffb8", background: "#182b3bd9", color: "white", boxShadow: "0 4px 15px #0003" }}><ArrowLeft size={18}/></Link>
        <button type="button" onClick={fullscreen} aria-label="Enter fullscreen" style={{ display: "grid", placeItems: "center", width: 38, height: 38, borderRadius: 999, border: "1px solid #ffffffb8", background: "#182b3bd9", color: "white", boxShadow: "0 4px 15px #0003", cursor: "pointer" }}><Maximize2 size={16}/></button>
      </div>
      <Link to="/" style={{ position: "absolute", top: "max(12px,env(safe-area-inset-top))", right: 12, zIndex: 2, display: "inline-flex", alignItems: "center", gap: 7, minHeight: 36, padding: "0 12px", border: "1px solid #ffffffb8", borderRadius: 999, background: "#182b3bd9", color: "#fff", textDecoration: "none", fontSize: 11, fontWeight: 750, boxShadow: "0 4px 15px #0003" }}>Savitri Livings</Link>
    </> : <section style={card}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#a2753c", fontSize: 11, fontWeight: 850, letterSpacing: ".14em" }}><Gamepad2 size={17}/> SAVITRI ARCADE</div>
      {view === "entry" ? <>
        <h1 style={{ margin: "15px 0 6px", font: "600 clamp(30px,8vw,38px)/1.05 'Cormorant Garamond',Georgia,serif", color: "#2c2218" }}>Ready to hit machar?</h1>
        <p style={{ margin: "0 0 20px", color: "#7a6c5b", fontSize: 13, lineHeight: 1.55 }}>Add your name to the Savitri Livings Audience and see how many players have joined.</p>
        {players !== null && <div style={{ marginBottom: 18, padding: "11px 13px", borderRadius: 12, background: "#f4efe5", color: "#5c4933", fontSize: 13, fontWeight: 700 }}>{players < 0 ? "Player count is temporarily unavailable." : `${players.toLocaleString("en-IN")} ${players === 1 ? "person has" : "people have"} played Hit Machar`}</div>}
        <form onSubmit={savePlayer} style={{ display: "grid", gap: 15 }}>
          <label style={{ display: "block", color: "#514638", fontSize: 12, fontWeight: 800 }}>Your name<input autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" style={inputStyle}/></label>
          <label style={{ display: "flex", alignItems: "flex-start", gap: 10, color: "#514638", fontSize: 12, lineHeight: 1.45, cursor: "pointer" }}><input type="checkbox" checked={notificationsOptIn} onChange={(e) => setNotificationsOptIn(e.target.checked)} style={{ width: 17, height: 17, margin: "1px 0 0", accentColor: "#31553e", flex: "none" }}/><span><b>Opt in to Savitri Livings notifications</b><small style={{ display: "block", marginTop: 3, color: "#847766", fontSize: 11 }}>If you opt in, your browser will ask you to allow notifications. You can change this choice later.</small></span></label>
          <p style={{ margin: "-5px 0 0", color: "#897c6a", fontSize: 10, lineHeight: 1.5 }}>Your name, game activity and notification choice are saved in the Savitri Livings Audience. No phone number, email, location or contacts are collected here.</p>
          {error && <p role="alert" style={{ margin: 0, color: "#a23b32", fontSize: 12 }}>{error}</p>}
          <button type="submit" disabled={busy} style={{ ...mainButton, width: "100%", opacity: busy ? .72 : 1 }}>{busy ? "Saving…" : <>Start playing <Play size={16} fill="currentColor"/></>}</button>
        </form>
      </> : <>
        <h1 style={{ margin: "15px 0 6px", font: "600 clamp(30px,8vw,38px)/1.05 'Cormorant Garamond',Georgia,serif", color: "#2c2218" }}>One last step</h1>
        <p style={{ margin: "0 0 17px", color: "#7a6c5b", fontSize: 13, lineHeight: 1.55 }}>Your name is saved. Allow browser notifications to finish opting in to Savitri Livings updates.</p>
        {!pushStatus.config?.configured && <p style={{ margin: "0 0 12px", padding: 10, borderRadius: 9, background: "#fff4df", color: "#765425", fontSize: 11, lineHeight: 1.45 }}>Browser notifications are unavailable right now. Your consent choice is saved; you can still play.</p>}
        <div style={{ display: "grid", gap: 10 }}><button type="button" disabled={busy || !pushStatus.supported || !pushStatus.config?.configured} onClick={enableNotifications} style={{ ...mainButton, width: "100%", opacity: busy || !pushStatus.supported || !pushStatus.config?.configured ? .65 : 1 }}><BellRing size={17}/>{busy ? "Enabling…" : "Enable notifications & play"}</button><button type="button" onClick={() => enterGame()} style={{ minHeight: 44, padding: "0 14px", border: "1px solid #dfd5c8", borderRadius: 12, background: "#fff", color: "#554737", fontFamily: "inherit", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Continue without notifications</button></div>
        {error && <p role="status" style={{ margin: "12px 0 0", color: "#8b5632", fontSize: 12, lineHeight: 1.5 }}>{error}</p>}
      </>}
      <Link to="/" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7, width: "100%", minHeight: 44, marginTop: 12, border: "1px solid #d9cbbb", borderRadius: 12, color: "#4e4030", background: "#fffaf2", textDecoration: "none", fontSize: 12, fontWeight: 750 }}><ShieldCheck size={15}/>Go to Savitri Livings</Link>
    </section>}
  </main>;
}
