import { Component, useEffect, useMemo, useState } from "react";
import { Braces, Check, ClipboardPaste, Copy, Eye, RotateCcw, Save, ScanFace, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import AliaRealisticPreview from "../../../../frontend/src/alia-avatar/AliaRealisticPreview.jsx";
import { ALIA_CHARACTER_IDENTITY } from "../../../../frontend/src/components/ui/aliaIdentity.js";
import "./ALIACharacterStudio.css";

const DEFAULT_PROFILE = ALIA_CHARACTER_IDENTITY.appearance;
const COLORS = [["skinColor", "Skin tone"], ["eyeColor", "Iris"], ["hairColor", "Hair"], ["hoodieColor", "Clothing"], ["headphoneColor", "Headphones"]];
const SHAPE = [
  ["faceWidth", "Face width", 0.86, 1.14, 0.01], ["jawWidth", "Jaw width", 0.72, 1.15, 0.01],
  ["chinLength", "Chin length", 0.82, 1.18, 0.01], ["eyeScale", "Eye size", 0.82, 1.18, 0.01],
  ["eyeSpacing", "Eye spacing", 0.82, 1.18, 0.01], ["noseWidth", "Nose width", 0.75, 1.25, 0.01],
  ["noseLength", "Nose length", 0.78, 1.22, 0.01], ["lipWidth", "Lip width", 0.78, 1.22, 0.01],
  ["lipFullness", "Lip fullness", 0.65, 1.3, 0.01], ["cheekFullness", "Cheek fullness", 0, 1, 0.01],
  ["hairVolume", "Hair volume", 0.82, 1.2, 0.01],
];
const supported = new Set([...COLORS.map(([key]) => key), "motionIntensity", ...SHAPE.map(([key]) => key)]);
const input = { width: "100%", boxSizing: "border-box", border: "1px solid #e7dbce", borderRadius: 8, padding: "9px 10px", color: "#38271e", background: "#fff", font: "12px ui-monospace, SFMono-Regular, Consolas, monospace" };
const button = { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, border: "1px solid #e3d8cb", borderRadius: 8, padding: "9px 11px", background: "#fff", color: "#513e2c", fontWeight: 700, cursor: "pointer" };

function formatCode(profile) { return JSON.stringify({ schema: "savitri-alia-appearance/v1", avatarProfile: profile }, null, 2); }

function parseAppearance(raw) {
  let parsed;
  try { parsed = JSON.parse(raw); } catch { throw new Error("That isn’t valid JSON. Ask the AI for JSON only, without markdown fences."); }
  const profile = parsed?.avatarProfile && typeof parsed.avatarProfile === "object" ? parsed.avatarProfile : parsed;
  if (!profile || Array.isArray(profile) || typeof profile !== "object") throw new Error("Paste an appearance profile object.");
  const unknown = Object.keys(profile).filter((key) => !supported.has(key));
  if (unknown.length) throw new Error(`Unsupported fields: ${unknown.join(", ")}. This studio accepts appearance parameters only.`);
  const next = { ...DEFAULT_PROFILE };
  for (const [key, value] of Object.entries(profile)) {
    if (["skinColor", "eyeColor", "hairColor", "hoodieColor", "headphoneColor"].includes(key)) {
      if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${key} must be a six-digit hex color, such as #8c412a.`);
      next[key] = value;
      continue;
    }
    const range = key === "motionIntensity" ? [0, 1] : SHAPE.find(([field]) => field === key).slice(2, 4);
    const number = Number(value);
    if (!Number.isFinite(number) || number < range[0] || number > range[1]) throw new Error(`${key} must be a number from ${range[0]} to ${range[1]}.`);
    next[key] = number;
  }
  return next;
}

// Keep a renderer failure contained within the preview so the editor remains usable.
class PreviewBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return (
      <div className="alia-studio-preview-error" role="status">
        <p>The 3D preview could not start. Check that WebGL and hardware acceleration are enabled in your browser.</p>
        <button type="button" onClick={() => this.setState({ failed: false })}>Retry preview</button>
      </div>
    );
    return this.props.children;
  }
}

export default function ALIACharacterStudio({ profile, revisions = [], onSave, busy = false }) {
  const current = useMemo(() => ({ ...DEFAULT_PROFILE, ...(profile || {}) }), [profile]);
  const [draft, setDraft] = useState(current);
  const [code, setCode] = useState(() => formatCode(current));
  const [previewState, setPreviewState] = useState("idle");
  const [renderOptions, setRenderOptions] = useState({ toneMapping: true, toneMappingExposure: 1.05, skinRoughness: 0.55, skinEnvMapIntensity: 0.7, eyeRoughness: 0.05, eyeEnvMapIntensity: 1.2, anisotropy: true });
  const [validation, setValidation] = useState("");

  useEffect(() => { setDraft(current); setCode(formatCode(current)); }, [current]);

  const update = (key, value) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    setCode(formatCode(next));
    setValidation("");
  };
  const validateCode = () => {
    try { const next = parseAppearance(code); setDraft(next); setCode(formatCode(next)); setValidation("Valid appearance profile. Preview updated; your live version is unchanged until you save."); toast.success("Appearance code validated."); }
    catch (error) { setValidation(error.message); toast.error(error.message); }
  };
  const copyPrompt = async () => {
    const prompt = `Create a refined, natural-looking ALIA face appearance profile for Savitri Livings. Return ONLY valid JSON in this exact wrapper: {"schema":"savitri-alia-appearance/v1","avatarProfile":{...}}. Use only these fields: skinColor, eyeColor, hairColor, hoodieColor, headphoneColor (six-digit hex colors); faceWidth 0.86–1.14; jawWidth 0.72–1.15; chinLength 0.82–1.18; eyeScale 0.82–1.18; eyeSpacing 0.82–1.18; noseWidth 0.75–1.25; noseLength 0.78–1.22; lipWidth 0.78–1.22; lipFullness 0.65–1.3; cheekFullness 0–1; hairVolume 0.82–1.2; motionIntensity 0–1. These are safe appearance values, not executable code. Keep changes subtle and anatomically balanced.`;
    try { await navigator.clipboard.writeText(prompt); toast.success("AI appearance prompt copied."); }
    catch { setCode(prompt); toast.error("Clipboard access is unavailable. The prompt is in the editor."); }
  };
  const pasteClipboard = async () => {
    try { const text = await navigator.clipboard.readText(); setCode(text); setValidation("Pasted. Choose Validate & preview before saving."); }
    catch { toast.error("Clipboard access is unavailable. Paste into the code editor with Ctrl+V."); }
  };
  const copyProfile = async () => {
    try { await navigator.clipboard.writeText(formatCode(draft)); toast.success("Current appearance profile copied."); }
    catch { toast.error("Clipboard access is unavailable. Select and copy the JSON from the editor."); }
  };
  const restoreRevision = (revision) => {
    const next = { ...DEFAULT_PROFILE, ...(revision.avatarProfile || {}) };
    setDraft(next); setCode(formatCode(next)); setValidation(`Saved version ${revision.version} loaded into preview. Save to publish it.`);
  };

  return <div style={{ display: "grid", gap: 14, color: "#38271e" }}>
    <header style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "start" }}>
      <div><p className="section-tag" style={{ marginBottom: 5 }}>ALIA appearance system</p><h2 style={{ margin: 0 }}>Character Studio</h2><p style={{ margin: "5px 0 0", maxWidth: 740, color: "#867564", fontSize: 12, lineHeight: 1.55 }}>Tune face proportions and materials, preview the same animated 3D model, or paste an AI-generated appearance profile. Chat, voice, and live-session code are outside this editor.</p></div>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 10px", borderRadius: 99, background: "#edf5ee", color: "#38604c", fontSize: 10, fontWeight: 800 }}><ScanFace size={14}/> APPEARANCE ONLY</span>
    </header>

    <div style={{ display: "grid", gridTemplateColumns: "minmax(270px,.9fr) minmax(330px,1.1fr)", gap: 12, alignItems: "start" }}>
      <section style={{ padding: 12, border: "1px solid #e9e1d5", borderRadius: 13, background: "#1e1b19", minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", padding: "3px 3px 10px", color: "#f4ecdf" }}><span style={{ display: "flex", gap: 7, alignItems: "center", fontSize: 12, fontWeight: 800 }}><Eye size={15}/> Live preview</span><span style={{ color: "#d1b98e", fontSize: 9, letterSpacing: 1 }}>DRAFT · {previewState.toUpperCase()}</span></div>
        <div className="alia-studio-preview-stage"><PreviewBoundary><AliaRealisticPreview state={previewState} renderOptions={renderOptions}/></PreviewBoundary></div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", paddingTop: 10 }}>{[["idle", "Idle"], ["thinking", "Thinking"], ["listening", "Listening"], ["speaking", "Speaking"]].map(([state, label]) => <button key={state} type="button" onClick={() => setPreviewState(state)} style={{ ...button, padding: "7px 9px", fontSize: 10, background: previewState === state ? "#315345" : "white", color: previewState === state ? "white" : "#513e2c" }}>{label}</button>)}</div>
      </section>

      <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
        <section style={{ ...boxStyle, display: "grid", gap: 11 }}>
          <div><h3 style={{ margin: 0, fontSize: 15 }}>Face structure</h3><p style={{ margin: "4px 0 0", color: "#867564", fontSize: 11 }}>Adjust proportion controls and see the preview update immediately.</p></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: "9px 14px" }}>{SHAPE.map(([key, label, min, max, step]) => <label key={key} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "5px 8px", alignItems: "center", color: "#554331", fontSize: 11 }}><span>{label}</span><output style={{ color: "#8c5b34", font: "11px ui-monospace,monospace" }}>{Number(draft[key] ?? DEFAULT_PROFILE[key]).toFixed(2)}</output><input aria-label={label} style={{ gridColumn: "1/-1", width: "100%", accentColor: "#315345" }} type="range" min={min} max={max} step={step} value={draft[key] ?? DEFAULT_PROFILE[key]} onChange={(event) => update(key, Number(event.target.value))}/></label>)}</div>
        </section>
        <section style={{ ...boxStyle, display: "grid", gap: 10 }}>
          <div><h3 style={{ margin: 0, fontSize: 15 }}>Materials and colors</h3><p style={{ margin: "4px 0 0", color: "#867564", fontSize: 11 }}>These values affect the live 3D face and styling.</p></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(135px,1fr))", gap: 8 }}>{COLORS.map(([key, label]) => <label key={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "8px 9px", border: "1px solid #eee4da", borderRadius: 8, fontSize: 11 }}>{label}<input aria-label={label} type="color" value={draft[key] || DEFAULT_PROFILE[key]} onChange={(event) => update(key, event.target.value)}/></label>)}</div>
          <label style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, alignItems: "center", fontSize: 11 }}>Idle movement <output>{Number(draft.motionIntensity ?? 0.55).toFixed(2)}</output><input aria-label="Idle movement intensity" style={{ gridColumn: "1/-1", accentColor: "#315345" }} type="range" min="0" max="1" step="0.01" value={draft.motionIntensity ?? 0.55} onChange={(event) => update("motionIntensity", Number(event.target.value))}/></label>
        </section>
      </div>
    </div>

        <section style={{ ...boxStyle, display: "grid", gap: 10 }}>
          <div><h3 style={{ margin: 0, fontSize: 15 }}>3D renderer & skin materials</h3><p style={{ margin: "4px 0 0", color: "#867564", fontSize: 11 }}>Live preview controls for the TalkingHead Three.js renderer. These values are preview-only until persistent renderer settings are added to the server configuration.</p></div>
          {[
            ["toneMappingExposure", "Exposure", 0.5, 2, 0.01],
            ["skinRoughness", "Skin roughness", 0, 1, 0.01],
            ["skinEnvMapIntensity", "Skin environment intensity", 0, 2, 0.01],
            ["eyeRoughness", "Eye roughness", 0, 1, 0.01],
            ["eyeEnvMapIntensity", "Eye environment intensity", 0, 3, 0.01],
          ].map(([key, label, min, max, step]) => <label key={key} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "5px 8px", alignItems: "center", fontSize: 11, color: "#554331" }}><span>{label}</span><output>{Number(renderOptions[key]).toFixed(2)}</output><input aria-label={label} style={{ gridColumn: "1/-1", width: "100%", accentColor: "#315345" }} type="range" min={min} max={max} step={step} value={renderOptions[key]} onChange={(event) => setRenderOptions((value) => ({ ...value, [key]: Number(event.target.value) }))}/></label>)}
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11 }}><input type="checkbox" checked={renderOptions.toneMapping} onChange={(event) => setRenderOptions((value) => ({ ...value, toneMapping: event.target.checked }))}/>ACES tone mapping</label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11 }}><input type="checkbox" checked={renderOptions.anisotropy} onChange={(event) => setRenderOptions((value) => ({ ...value, anisotropy: event.target.checked }))}/>Texture anisotropy</label>
          <p style={{ margin: 0, color: "#9a6a42", fontSize: 10, lineHeight: 1.5 }}>Live when supported by loaded GLB materials: exposure, ACES tone mapping, roughness, environment intensity and anisotropy. Unsupported/not exposed: custom GLSL skin shaders, subsurface scattering, pore/normal-map authoring and per-mesh material overrides.</p>
        </section>
    <section style={{ ...boxStyle, display: "grid", gap: 9 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 10, flexWrap: "wrap" }}><div><h3 style={{ display: "flex", alignItems: "center", gap: 7, margin: 0, fontSize: 15 }}><Braces size={16}/> Paste AI appearance code</h3><p style={{ margin: "4px 0 0", color: "#867564", fontSize: 11 }}>Paste the JSON profile from Claude or another AI. This accepts validated appearance data only, not executable JavaScript or JSX.</p></div><button type="button" onClick={copyPrompt} style={button}><Sparkles size={14}/>Copy prompt for an AI</button></div>
      <textarea aria-label="Paste ALIA appearance profile JSON" spellCheck={false} rows={13} value={code} onChange={(event) => { setCode(event.target.value); setValidation(""); }} style={{ ...input, minHeight: 220, resize: "vertical", lineHeight: 1.45 }}/>
      <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}><button type="button" style={button} onClick={pasteClipboard}><ClipboardPaste size={14}/>Paste clipboard</button><button type="button" style={button} onClick={copyProfile}><Copy size={14}/>Copy current JSON</button><button type="button" style={{ ...button, background: "#f7f3ec" }} onClick={validateCode}><Check size={14}/>Validate & preview</button><button type="button" style={button} onClick={() => { setDraft({ ...DEFAULT_PROFILE }); setCode(formatCode(DEFAULT_PROFILE)); setValidation("Default appearance loaded into preview. Save to publish it."); }}><RotateCcw size={14}/>Reset preview</button><button type="button" disabled={busy} style={{ ...button, marginLeft: "auto", background: "#315345", color: "white", borderColor: "#315345", opacity: busy ? .6 : 1 }} onClick={() => onSave(draft)}><Save size={14}/>{busy ? "Saving…" : "Save appearance"}</button></div>
      {validation && <p role="status" style={{ margin: 0, color: validation.startsWith("Valid") || validation.startsWith("Saved") || validation.startsWith("Default") ? "#38604c" : "#9a4b3d", fontSize: 11 }}>{validation}</p>}
      <details style={{ borderTop: "1px solid #eee7dd", paddingTop: 9 }}><summary style={{ cursor: "pointer", color: "#715738", fontSize: 11, fontWeight: 750 }}>Supported JSON shape and source boundaries</summary><pre style={{ margin: "8px 0 0", overflowX: "auto", padding: 10, borderRadius: 8, color: "#efe6d9", background: "#211e1b", font: "10px/1.5 ui-monospace,monospace" }}>{formatCode({ faceWidth: 1, jawWidth: 0.96, chinLength: 1, eyeScale: 1, eyeSpacing: 1, noseWidth: 1, noseLength: 1, lipWidth: 1, lipFullness: 0.9, cheekFullness: 0.35, hairVolume: 1, skinColor: "#d7a982", eyeColor: "#725039", hairColor: "#8c412a", hoodieColor: "#31383b", headphoneColor: "#34383c", motionIntensity: 0.55 })}{"\n\nRenderer source: frontend/src/components/ui/ALIAAvatarStage.jsx\nThe studio stores a validated profile; it never evaluates pasted scripts."}</pre></details>
    </section>

    <section style={{ ...boxStyle, display: "grid", gap: 9 }}><div><h3 style={{ margin: 0, fontSize: 15 }}>Saved appearance versions</h3><p style={{ margin: "4px 0 0", color: "#867564", fontSize: 11 }}>Save creates a version. Selecting an older one loads it into the preview; save again to restore it live.</p></div><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 8 }}>{[...revisions].reverse().map((revision) => <article key={revision.version} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: 9, border: "1px solid #eee4da", borderRadius: 8 }}><span style={{ display: "grid", gap: 3 }}><b style={{ fontSize: 11 }}>Version {revision.version}</b><small style={{ color: "#867564", fontSize: 9 }}>{revision.createdAt ? new Date(revision.createdAt).toLocaleString() : "Saved profile"}</small></span><button type="button" onClick={() => restoreRevision(revision)} style={{ ...button, padding: "6px 8px", fontSize: 10 }}>Preview</button></article>)}</div>{!revisions.length && <p style={{ margin: 0, color: "#867564", fontSize: 11 }}>No saved appearance versions yet. Your first save will appear here.</p>}</section>
  </div>;
}

const boxStyle = { background: "#fff", border: "1px solid #eee4da", borderRadius: 13, padding: 14 };
