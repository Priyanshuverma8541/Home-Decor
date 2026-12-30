import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Bot, Expand, Maximize2, Mic, Minus, Sparkles, X } from "lucide-react";
import { livingsAIAPI } from "../../services/api.js";
import "./ALIALauncher.css";

const Panel = lazy(() => import("./ALIAFullScreenLive.jsx"));

export const openAlia = (message = "", options = {}) => window.dispatchEvent(new CustomEvent("savitri:open-alia", {
  detail: { message: String(message || ""), voice: Boolean(options.voice), submit: options.submit ?? Boolean(String(message || "").trim()) },
}));

export default function ALIALauncher({ visible = true, homepage = false }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [minimized, setMinimized] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [initialMessage, setInitialMessage] = useState("");
  const [initialVoice, setInitialVoice] = useState(false);
  const [initialSubmit, setInitialSubmit] = useState(false);
  const [config, setConfig] = useState({ displayName:"ALIA", voiceEnabled:true, voiceLanguage:"en-IN", voiceRate:0.96 });
  const configLoaded = useRef(false);
  const close = useCallback(() => {
    setOpen(false);
    setInitialMessage("");
    setInitialVoice(false);
    setInitialSubmit(false);
  }, []);

  useEffect(() => {
    const show = (event) => {
      if (!visible || config.enabled === false) return;
      const message = String(event.detail?.message || "").trim();
      setDismissed(false);
      setMinimized(false);
      setInitialMessage(message);
      setInitialVoice(Boolean(event.detail?.voice));
      setInitialSubmit(Boolean(event.detail?.submit));
      setLoaded(true);
      setOpen(true);
    };
    window.addEventListener("savitri:open-alia", show);
    return () => window.removeEventListener("savitri:open-alia", show);
  }, [visible, config.enabled]);

  useEffect(() => {
    if (!open || configLoaded.current) return;
    configLoaded.current = true;
    let active = true;
    livingsAIAPI.publicConfig().then(({ data }) => {
      if (active && data.config) setConfig(current => ({ ...current, ...data.config }));
    }).catch(() => { configLoaded.current = false; });
    return () => { active = false; };
  }, [open]);

  useEffect(() => { if (!visible || config.enabled === false) close(); }, [visible, config.enabled, close]);
  if (!visible || config.enabled === false) return null;

  const name = config.displayName || "ALIA";
  const submit = (event) => {
    event.preventDefault();
    const message = draft.trim();
    openAlia(message);
    setDraft("");
  };

  return <>
    {!open && (homepage ? !dismissed && (minimized ? <aside className="alia-launcher-mini" aria-label={`${name} chat assistant minimized`}>
      <button type="button" className="alia-launcher-mini-open" onClick={() => setMinimized(false)}><span className="alia-launcher-mark"><Bot size={17}/></span><strong>{name}</strong><Expand size={15}/></button>
      <button type="button" className="alia-launcher-control" onClick={() => setDismissed(true)} aria-label="Close ALIA assistant" title="Close"><X size={17}/></button>
    </aside> : <aside className="alia-launcher-card" aria-label={`${name} chat assistant`}>
      <header className="alia-launcher-head">
        <span className="alia-launcher-mark"><Bot size={18}/></span>
        <span><strong>{name}</strong><small>Savitri Livings AI</small></span>
        <i aria-label="Available" title="Available"/>
        <div className="alia-launcher-controls" aria-label="ALIA window controls">
          <button type="button" onClick={() => setMinimized(true)} aria-label="Minimize ALIA" title="Minimize"><Minus size={16}/></button>
          <button type="button" onClick={() => openAlia()} aria-label="Maximize ALIA" title="Maximize"><Maximize2 size={15}/></button>
          <button type="button" onClick={() => setDismissed(true)} aria-label="Close ALIA" title="Close"><X size={17}/></button>
        </div>
      </header>
      <p className="alia-launcher-greeting">Hi, I’m {name}. What can I help you explore?</p>
      <button type="button" className="alia-launcher-voice" onClick={() => openAlia("", { voice:true })}>
        <Mic size={15}/> Speak with {name}
      </button>
      <form className="alia-launcher-compose" onSubmit={submit}>
        <input value={draft} onChange={event => setDraft(event.target.value)} maxLength={1800} placeholder={`Ask ${name} a question`} aria-label={`Ask ${name} a question`}/>
        <button type="submit" disabled={!draft.trim()} aria-label="Send question to ALIA"><ArrowRight size={18}/></button>
      </form>
      <small className="alia-launcher-note">Text and voice chat. The 3D avatar loads when you open ALIA.</small>
    </aside>) : <button type="button" className="alia-launcher-pill" onClick={() => openAlia()} aria-label="Open ALIA assistant">
      <Sparkles size={16}/> Ask {name}
    </button>)}
    {loaded && <Suspense fallback={<div className="alia-panel-loading" role="status">Opening {name}…</div>}>
      <Panel open={open} onClose={close} config={config} initialMessage={initialMessage} initialVoice={initialVoice} initialSubmit={initialSubmit}/>
    </Suspense>}
  </>;
}
