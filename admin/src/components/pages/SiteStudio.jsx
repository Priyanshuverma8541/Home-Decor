import { useLocation, useSearchParams } from "react-router-dom";
import { Blocks, BrainCircuit, Paintbrush } from "lucide-react";
import SiteExperience from "./SiteExperience.jsx";
import SitePagesStudio from "./SitePagesStudio.jsx";
import SiteInformation from "./SiteInformation.jsx";

export default function SiteStudio() {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const tab = params.get("tab") === "information" ? "information" : params.get("tab") === "pages" || (!params.has("tab") && pathname.endsWith("site-pages")) ? "pages" : "global";
  return <div className="sl-site-studio"><style>{`.sl-site-studio{font-size:13px;line-height:1.35}.sl-site-studio-tabs{position:sticky;top:0;z-index:15;display:flex;gap:5px;padding:5px;margin:-4px 0 10px;background:#f7f2ea;border:1px solid #e8dccb;border-radius:10px}.sl-site-studio-tabs button{display:inline-flex;align-items:center;gap:7px;border:0;border-radius:7px;padding:7px 10px;background:transparent;color:#725438;font-size:12px;font-weight:700;cursor:pointer}.sl-site-studio-tabs button[aria-selected=true]{color:#fff;background:#315443;box-shadow:0 2px 6px #20372d33}.sl-site-studio>main{max-width:none!important;padding:2px 0 24px!important}.sl-site-studio h1{font-size:23px!important}.sl-site-studio h2{font-size:15px!important}.sl-site-studio section{border-radius:11px!important;padding:12px!important;margin-bottom:9px!important;box-shadow:0 3px 12px #402b1809!important}.sl-site-studio input,.sl-site-studio select,.sl-site-studio textarea{font-size:12px!important;min-height:34px!important;padding:6px 8px!important;border-radius:7px!important}.sl-site-studio p{line-height:1.4}.sl-site-studio header{margin-bottom:10px!important}`}</style>
    <nav className="sl-site-studio-tabs" aria-label="Site customization workspace">
      <button type="button" aria-selected={tab === "global"} onClick={() => setParams({ tab: "global" })}><Paintbrush size={15}/> Global design & homepage</button>
      <button type="button" aria-selected={tab === "pages"} onClick={() => setParams({ tab: "pages" })}><Blocks size={15}/> Pages, routes & sections</button>
      <button type="button" aria-selected={tab === "information"} onClick={() => setParams({ tab: "information" })}><BrainCircuit size={15}/> Site Information · LivingsAI</button>
    </nav>
    {tab === "global" ? <SiteExperience/> : tab === "pages" ? <SitePagesStudio/> : <SiteInformation/>}
  </div>;
}
