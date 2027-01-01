import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { Battery, BatteryCharging, Clipboard, Copy, ExternalLink, File, MapPin, Mic, MonitorUp, RefreshCw, ShieldCheck, Smartphone, Unplug, Video, Wifi, X } from "lucide-react";
import toast from "react-hot-toast";
import { API_BASE_URL, deviceIntelligenceAPI } from "../../services/api.js";

const capabilities = [
  { key: "notifications", label: "Notifications", Icon: Smartphone, detail: "Optional Android notification-listener access. The phone owner enables it in Android Settings and can choose which apps are included." },
  { key: "clipboard", label: "Clipboard", Icon: Clipboard, detail: "Clipboard sharing is user initiated on Android. Savitri cannot silently read clipboard contents in the background." },
  { key: "camera", label: "Camera", Icon: Video, detail: "Camera opens only after an on-device permission and a fresh user action." },
  { key: "microphone", label: "Microphone", Icon: Mic, detail: "Microphone use requires Android permission and a visible, user-started session." },
  { key: "files", label: "Files & storage", Icon: File, detail: "Files should be selected with Android’s system picker. The app receives access only to files the user selects." },
  { key: "screen_share", label: "Screen sharing", Icon: MonitorUp, detail: "Android shows a system confirmation each time screen capture starts. The user can stop sharing at any time." },
  { key: "location", label: "Location", Icon: MapPin, detail: "Location is optional and must be granted by the phone owner. Background location is not requested by this panel." },
  { key: "device_info", label: "Device status", Icon: BatteryCharging, detail: "The companion can report limited status such as battery level and last connection after pairing." },
  { key: "app_integrations", label: "Supported app actions", Icon: ExternalLink, detail: "Only explicit, supported actions are proposed. The phone must show the action and ask for approval before it runs." },
];
const statusLabel = (value) => ({ granted: "Granted on phone", denied: "Declined on phone", revoked: "Revoked", unsupported: "Unavailable", "not-requested": "Not requested" }[value] || "Not reported");
const dateLabel = (value) => value ? new Date(value).toLocaleString() : "Never";
const online = (device) => Boolean(device.online);

export default function DeviceIntelligenceHub({ open, onClose }) {
  const [devices, setDevices] = useState([]);
  const [audit, setAudit] = useState([]);
  const [pairing, setPairing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");

  const refresh = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const { data } = await deviceIntelligenceAPI.overview();
      setDevices(data.devices || []);
      setAudit(data.audit || []);
    } catch (error) {
      if (!quiet) toast.error(error.response?.data?.message || "Could not load connected devices");
    } finally { if (!quiet) setLoading(false); }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    refresh();
    const timer = window.setInterval(() => refresh(true), 12000);
    const token = localStorage.getItem("sl_admin_token");
    const socket = io(API_BASE_URL, { transports: ["websocket", "polling"], auth: { token }, reconnection: true, reconnectionAttempts: 6 });
    socket.on("connect", () => socket.emit("device-intelligence:admin:join", (result) => { if (!result?.success) toast.error("Live device updates are unavailable for this account"); }));
    socket.on("device-intelligence:changed", ({ device }) => {
      if (!device?.id) return;
      setDevices((current) => {
        const existing = current.some((item) => item.id === device.id);
        return existing ? current.map((item) => item.id === device.id ? { ...item, ...device } : item) : [device, ...current];
      });
    });
    socket.on("device-intelligence:action", () => refresh(true));
    return () => { window.clearInterval(timer); socket.disconnect(); };
  }, [open, refresh]);

  const createPairing = async () => {
    setBusyId("pairing");
    try {
      const { data } = await deviceIntelligenceAPI.createPairing();
      setPairing(data);
      toast.success("One-time pairing code created");
    } catch (error) { toast.error(error.response?.data?.message || "Could not create a pairing code"); }
    finally { setBusyId(""); }
  };

  const disconnect = async (device) => {
    if (!window.confirm(`Disconnect ${device.deviceName}? Its device credential will stop working immediately.`)) return;
    setBusyId(device.id);
    try { await deviceIntelligenceAPI.disconnect(device.id); toast.success("Device disconnected"); await refresh(true); }
    catch (error) { toast.error(error.response?.data?.message || "Could not disconnect device"); }
    finally { setBusyId(""); }
  };

  const revoke = async (device, capability) => {
    setBusyId(`${device.id}:${capability}`);
    try { await deviceIntelligenceAPI.revokeCapability(device.id, capability); toast.success("Revocation request sent to the phone"); await refresh(true); }
    catch (error) { toast.error(error.response?.data?.message || "Could not revoke this capability"); }
    finally { setBusyId(""); }
  };

  const proposeAction = async (device, kind) => {
    const payload = kind === "open_url" ? { kind, url: window.prompt("HTTPS page to open after the phone owner approves:", "https://savitrilivings.vercel.app/") || "" } : { kind };
    if (kind === "open_url" && !payload.url) return;
    setBusyId(`${device.id}:action`);
    try { await deviceIntelligenceAPI.proposeAction(device.id, payload); toast.success("Action sent to the phone for approval"); await refresh(true); }
    catch (error) { toast.error(error.response?.data?.message || "Could not send action"); }
    finally { setBusyId(""); }
  };

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(pairing.code); toast.success("Pairing code copied"); }
    catch { toast.error("Copy failed. Select the code and copy it manually."); }
  };

  if (!open) return null;
  const connectedCount = devices.filter(online).length;
  return <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 220, background: "rgba(17, 28, 42, .48)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "flex-end" }}>
    <section role="dialog" aria-modal="true" aria-labelledby="device-hub-title" style={{ width: "min(720px, 100vw)", height: "100dvh", overflow: "auto", background: "#f7f8f5", color: "#1d3029", boxShadow: "-18px 0 50px rgba(19,30,27,.2)" }}>
      <header style={{ position: "sticky", top: 0, zIndex: 2, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "17px 20px", background: "rgba(255,255,255,.96)", borderBottom: "1px solid #e5e9e3" }}>
        <div style={{ display: "flex", gap: 11, alignItems: "center" }}><span style={{ width: 39, height: 39, display: "grid", placeItems: "center", borderRadius: 12, color: "#fff", background: "#2e5243" }}><Smartphone size={20}/></span><div><h2 id="device-hub-title" style={{ margin: 0, fontSize: 18 }}>Device Intelligence</h2><small style={{ color: "#728078" }}>Savitri Connect · Privacy & Data Center</small></div></div>
        <button type="button" onClick={onClose} aria-label="Close Device Intelligence" style={{ border: "1px solid #e1e6e1", borderRadius: 10, background: "#fff", padding: 8, cursor: "pointer" }}><X size={18}/></button>
      </header>
      <div style={{ padding: 20, display: "grid", gap: 16 }}>
        <section style={{ padding: 17, borderRadius: 16, color: "#fff", background: "linear-gradient(125deg,#24483a,#47735e)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 15 }}><div><div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12, opacity: .82 }}><Wifi size={15}/> YOUR PAIRED DEVICES</div><h3 style={{ margin: "8px 0 5px", fontSize: 24 }}>{connectedCount} online <span style={{ fontSize: 15, fontWeight: 500, opacity: .8 }}>of {devices.filter((device) => device.state === "paired").length} paired</span></h3><p style={{ margin: 0, fontSize: 13, opacity: .82 }}>Only devices paired to this Savitri account appear here.</p></div><button type="button" onClick={createPairing} disabled={busyId === "pairing"} style={{ flex: "0 0 auto", display: "inline-flex", alignItems: "center", gap: 8, border: 0, borderRadius: 10, padding: "11px 13px", background: "#fff", color: "#264d3c", fontWeight: 700, cursor: "pointer" }}><Smartphone size={16}/>{busyId === "pairing" ? "Creating…" : "Pair a phone"}</button></div>
        </section>

        <div role="note" style={{ padding: "11px 13px", border: "1px solid #e7d9b9", borderRadius: 11, background: "#fff9eb", color: "#705526", fontSize: 12, lineHeight: 1.5 }}><strong>Phone companion required.</strong> The admin and backend pairing services are connected, but Android permissions and real device actions require the Savitri Connect companion app on the phone. This admin screen cannot grant phone permissions by itself.</div>

        {pairing && <section style={{ ...panel, borderColor: "#a8c6b5", background: "#f0f8f2" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><div><strong>One-time pairing code</strong><p style={sub}>Enter this in Savitri Connect on your phone. It expires {dateLabel(pairing.expiresAt)} and can be used once.</p></div><button type="button" onClick={() => setPairing(null)} aria-label="Hide pairing code" style={iconButton}><X size={16}/></button></div><div style={{ display: "flex", alignItems: "center", gap: 9 }}><code style={{ flex: 1, overflowWrap: "anywhere", padding: 12, borderRadius: 9, background: "#fff", border: "1px solid #d6e5da", fontSize: 13 }}>{pairing.code}</code><button type="button" onClick={copyCode} style={iconButton}><Copy size={16}/> Copy</button></div><p style={{ ...sub, marginBottom: 0 }}>Pairing link lasts five minutes. Do not share this code with anyone else.</p></section>}

        <section style={panel}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12 }}><div><h3 style={heading}>Permission & consent overview</h3><p style={sub}>These statuses are reported by each paired phone. Android prompts and system settings must be handled on that phone.</p></div><button type="button" onClick={() => refresh()} disabled={loading} style={iconButton}><RefreshCw size={15}/>{loading ? "Refreshing" : "Refresh"}</button></div>
          <div style={{ display: "grid", gap: 8, marginTop: 13 }}>{capabilities.map(({ key, label, Icon, detail }) => <div key={key} style={{ display: "grid", gridTemplateColumns: "30px minmax(0,1fr)", gap: 9, padding: "10px 0", borderTop: "1px solid #edf0ec" }}><Icon size={17} color="#52715f"/><div><strong style={{ fontSize: 13 }}>{label}</strong><p style={{ ...sub, margin: "3px 0 0" }}>{detail}</p><div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 7 }}>{devices.filter((device) => device.state === "paired").map((device) => { const state = device.capabilities?.find((item) => item.key === key)?.status || "not-requested"; return <span key={device.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 7px", borderRadius: 999, background: state === "granted" ? "#e8f4eb" : "#f0f1ef", color: state === "granted" ? "#326143" : "#6f7771", fontSize: 10 }}><span>{device.deviceName}: {statusLabel(state)}</span>{state === "granted" && <button type="button" onClick={() => revoke(device, key)} disabled={busyId === `${device.id}:${key}`} aria-label={`Revoke ${label} on ${device.deviceName}`} style={{ border: 0, padding: 0, background: "transparent", color: "#7b3f36", cursor: "pointer", fontWeight: 700 }}>Revoke</button>}</span>; })}</div></div></div>)}</div>
        </section>

        <section style={panel}><h3 style={heading}>Connected phones</h3>{devices.filter((device) => device.state === "paired").length === 0 ? <div style={{ padding: "21px 10px", textAlign: "center", color: "#78847b" }}><Smartphone size={25}/><p style={{ margin: "8px 0 0", fontSize: 13 }}>No phones paired yet. Pairing creates an account-scoped link code.</p></div> : <div style={{ display: "grid", gap: 10, marginTop: 11 }}>{devices.filter((device) => device.state === "paired").map((device) => <article key={device.id} style={{ border: "1px solid #e7ebe6", borderRadius: 13, padding: 13, background: "#fff" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}><div style={{ display: "flex", gap: 9, alignItems: "center" }}><span style={{ width: 35, height: 35, display: "grid", placeItems: "center", borderRadius: 10, background: "#edf3ee" }}><Smartphone size={17}/></span><div><strong>{device.deviceName}</strong><small style={{ display: "block", color: "#79847c", marginTop: 2 }}>{device.platform} · {online(device) ? "Online" : `Last seen ${dateLabel(device.lastSeenAt)}`}</small></div></div><button type="button" onClick={() => disconnect(device)} disabled={busyId === device.id} style={{ ...iconButton, color: "#8a403b" }}><Unplug size={15}/> Disconnect</button></div><div style={{ display: "flex", gap: 13, marginTop: 11, color: "#68766d", fontSize: 12 }}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>{device.isCharging ? <BatteryCharging size={15}/> : <Battery size={15}/>} {device.batteryPercent == null ? "Battery unavailable" : `${device.batteryPercent}%${device.isCharging ? " · charging" : ""}`}</span><span>{device.capabilities?.filter((item) => item.status === "granted").length || 0} permissions granted</span></div><div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}><button type="button" disabled={!online(device) || busyId === `${device.id}:action`} onClick={() => proposeAction(device, "request_status")} style={smallButton}>Refresh phone status</button><button type="button" disabled={!online(device) || busyId === `${device.id}:action`} onClick={() => proposeAction(device, "open_url")} style={smallButton}>Ask phone to open a link</button></div></article>)}</div>}</section>

        <section style={panel}><h3 style={heading}><ShieldCheck size={17} style={{ verticalAlign: "-3px", marginRight: 6 }}/>Access activity</h3>{audit.length ? <div style={{ display: "grid", gap: 0, marginTop: 9 }}>{audit.slice(0, 15).map((item) => <div key={item._id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderTop: "1px solid #edf0ec", fontSize: 12 }}><span><b>{item.action.replaceAll(".", " · ")}</b>{item.capability ? ` · ${item.capability}` : ""}{item.deviceId?.deviceName ? ` · ${item.deviceId.deviceName}` : ""}</span><time style={{ flex: "0 0 auto", color: "#7a847e" }}>{dateLabel(item.createdAt)}</time></div>)}</div> : <p style={sub}>Pairing, connection, permission, and action events will be listed here.</p>}</section>
        <p style={{ margin: "0 2px 18px", color: "#748078", fontSize: 11, lineHeight: 1.5 }}>Disconnecting a device invalidates its Savitri credential. Android may still require the phone owner to remove privileged access (such as notification access) in system settings. Screen, camera, and microphone sessions require a fresh on-device confirmation.</p>
      </div>
    </section>
  </div>;
}

const panel = { padding: 15, border: "1px solid #e4e9e3", borderRadius: 15, background: "#fff" };
const heading = { display: "flex", alignItems: "center", margin: 0, color: "#263c31", fontSize: 15 };
const sub = { margin: "5px 0 0", color: "#78847b", fontSize: 11, lineHeight: 1.5 };
const iconButton = { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "7px 9px", border: "1px solid #e2e8e1", borderRadius: 9, background: "#fff", color: "#475b4e", fontSize: 11, fontWeight: 650, cursor: "pointer" };
const smallButton = { border: "1px solid #dfe7df", borderRadius: 8, padding: "7px 9px", background: "#f9fbf8", color: "#365443", fontSize: 11, fontWeight: 650, cursor: "pointer" };
