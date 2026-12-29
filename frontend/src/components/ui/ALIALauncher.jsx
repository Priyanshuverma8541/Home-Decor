import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { livingsAIAPI } from "../../services/api.js";

const Panel = lazy(() => import("./ALIAFullScreenLive.jsx"));
export const openAlia = () => window.dispatchEvent(new Event("savitri:open-alia"));

export default function ALIALauncher({ visible = true }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [config, setConfig] = useState({ displayName:"ALIA", voiceEnabled:true, voiceLanguage:"en-IN", voiceRate:0.96 });
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    let active = true;
    livingsAIAPI.publicConfig().then(({ data }) => {
      if (active && data.config) setConfig(current => ({ ...current, ...data.config }));
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const show = () => {
      if (!visible || config.enabled === false) return;
      setLoaded(true); setOpen(true);
    };
    window.addEventListener("savitri:open-alia", show);
    return () => window.removeEventListener("savitri:open-alia", show);
  }, [visible, config.enabled]);
  useEffect(() => { if (!visible || config.enabled === false) setOpen(false); }, [visible, config.enabled]);
  if (!visible || config.enabled === false) return null;
  return <>
    {!open && <button type="button" onClick={openAlia} aria-label="Open ALIA assistant" style={{
      position:"fixed", right:18, bottom:"calc(150px + env(safe-area-inset-bottom,0px))", zIndex:80,
      display:"flex", alignItems:"center", gap:8, minHeight:44, padding:"0 15px", border:"1px solid #e6c894",
      borderRadius:999, background:"linear-gradient(135deg,#315443,#1a3c34)", boxShadow:"0 12px 28px #1a3c3447",
      color:"white", fontSize:13, fontWeight:700, cursor:"pointer"
    }}><Sparkles size={16} color="#f4ce7c"/>Talk to {config.displayName || "ALIA"}</button>}
    {loaded && <Suspense fallback={null}><Panel open={open} onClose={close} config={config}/></Suspense>}
  </>;
}
