import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Blocks, BookOpen, Bookmark, BriefcaseBusiness,
  Calculator, ChevronRight, Code2, Compass, Download, FileCode2, Globe, Grid2X2,
  GraduationCap, Layers3, LayoutTemplate, Percent, Ruler, Search, Sparkles, Wallet, Wrench
} from "lucide-react";
import { moduleAPI } from "../../services/api.js";
import { useSiteConfig } from "../../context/SiteConfigContext.jsx";
import ToolCalculator, { calculators } from "./ToolCalculator.jsx";
import "./tools-workspace.css";

const categories = [
  ["all","All tools",Grid2X2], ["saved","Saved",Bookmark], ["everyday","Everyday",Calculator],
  ["development","Development",Code2], ["business","Business",BriefcaseBusiness],
  ["creation","Website creation",LayoutTemplate], ["intelligence","AI & learning",Sparkles],
  ["careers","Careers",GraduationCap], ["published","Published modules",Blocks]
];
const entries = [
  ["emi","EMI calculator","Estimate loan payments and total interest.","everyday",Calculator],
  ["budget","Monthly budget","Compare income and planned spending.","everyday",Wallet],
  ["length","Length converter","Convert centimetres, inches and metres.","everyday",Ruler],
  ["gst","GST calculator","Calculate GST and the total price.","everyday",Percent],
  ["discount","Discount calculator","Find the final price and savings.","everyday",Percent],
  ["split","Bill splitter","Divide a shared bill between people.","everyday",Wallet],
  ["percent","Percentage calculator","Calculate a percentage of any value.","everyday",Percent],
  ["area","Area calculator","Convert rectangular area to square feet.","everyday",Ruler],
  ["developer-zone","Developer Zone","Open SFMC tools, checklists and developer guidance.","development",Code2,"/tools/developer-zone"],
  ["developer-work","Developer workspace","Track assigned modules, submissions and reviews.","development",FileCode2,"/developer"],
  ["checklists","SFMC checklists","Review checklist templates in Developer Zone.","development",BookOpen,"/tools/developer-zone"],
  ["downloader","Media Downloader","Download permitted public direct media files.","development",Download,"/media-downloader"],
  ["crm","Personal CRM","Organize contacts and follow-ups.","business",BriefcaseBusiness,"/my-crm"],
  ["business-crm","Business CRM","Manage workspaces, recruitment pipelines and forms.","business",Layers3,"/business-crm"],
  ["buildhub","BuildHub","Explore project services and build opportunities.","business",Wrench,"/buildhub"],
  ["development","Development hub","Browse Savitri development products and resources.","development",Compass,"/development"],
  ["builder","Website & Portfolio Builder","Create and publish websites, portfolios and landing pages.","creation",LayoutTemplate,"/portfolio-builder"],
  ["alia","ALIA assistant","Ask the Savitri Livings AI guide for help.","intelligence",Sparkles,"/livings-ai"],
  ["skillup","SkillUp","Explore learning resources and skill-building guides.","intelligence",BookOpen,"/skillup"],
  ["career","Career Growth","Explore employers and published opportunities.","careers",GraduationCap,"/career-growth"],
  ["growth","Growth Livings","Discover professional growth resources.","careers",Globe,"/growth-livings"]
].map(([id,title,description,category,Icon,href]) => ({ id,title,description,category,Icon,href,calculator:!href }));

function moduleEntry(product) {
  const direct = product.visibility?.directRoute;
  const href = direct ? product.frontendRoute : product.publishedRelease?.deploymentUrl;
  return { id:"module:"+product.productId, title:product.name, description:product.description || "Published Savitri Livings module.",
    category:"published", Icon:Blocks, href:href && (direct && !href.startsWith("/") ? "/"+href : href),
    external:!direct, image:product.thumbnailUrl || product.logoUrl };
}

function ToolTile({ item, saved, onSave, onOpen }) {
  const Icon = item.Icon || Blocks;
  const content = <><span className="tw-tile-icon">{item.image ? <img src={item.image} alt="" loading="lazy"/> : <Icon size={19}/>}</span>
    <span className="tw-tile-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
    <ArrowUpRight className="tw-tile-arrow" size={16}/></>;
  return <article className="tw-tile">
    {item.calculator ? <button type="button" className="tw-tile-link" onClick={() => onOpen(item)}>{content}</button>
      : item.href ? item.external && /^https?:\/\//i.test(item.href)
        ? <a className="tw-tile-link" href={item.href} target="_blank" rel="noreferrer">{content}</a>
        : <Link className="tw-tile-link" to={item.href}>{content}</Link>
      : <div className="tw-tile-link">{content}<small>Unavailable</small></div>}
    <button type="button" className={"tw-save" + (saved ? " is-saved" : "")} onClick={() => onSave(item.id)}
      aria-label={(saved ? "Remove " : "Save ") + item.title + (saved ? " from saved tools" : " to saved tools")} aria-pressed={saved}><Bookmark size={15}/></button>
  </article>;
}

export default function Tools() {
  const [params,setParams] = useSearchParams();
  const category = categories.some(([id]) => id === params.get("category")) ? params.get("category") : "all";
  const selected = params.get("tool") || "";
  const [query,setQuery] = useState("");
  const [saved,setSaved] = useState(() => {
    try { const value = JSON.parse(localStorage.getItem("savitri-saved-tools") || "[]"); return Array.isArray(value) ? value : []; }
    catch { return []; }
  });
  const [modules,setModules] = useState([]);
  const [moduleState,setModuleState] = useState("loading");
  const searchRef = useRef(null), calcRef = useRef(null);
  const config = useSiteConfig();
  const logo = config.chrome?.primaryNav?.logoImage || "/brand/savitri-mark-120.webp";
  const loadModules = () => {
    setModuleState("loading");
    moduleAPI.discover("tools").then(({ data }) => { setModules((data.products || []).map(moduleEntry)); setModuleState("ready"); })
      .catch(() => setModuleState("error"));
  };
  useEffect(() => { loadModules(); }, []);
  useEffect(() => {
    const key = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown",key); return () => window.removeEventListener("keydown",key);
  }, []);
  useEffect(() => { if (selected) calcRef.current?.scrollIntoView({ behavior:"smooth", block:"nearest" }); }, [selected]);
  const changeCategory = id => {
    const next = new URLSearchParams(params);
    if (id === "all") next.delete("category"); else next.set("category",id);
    next.delete("tool"); setParams(next); setQuery("");
  };
  const openCalculator = id => { const next = new URLSearchParams(params); next.set("tool",id); setParams(next); };
  const closeCalculator = () => { const next = new URLSearchParams(params); next.delete("tool"); setParams(next); };
  const toggleSaved = id => setSaved(current => {
    const next = current.includes(id) ? current.filter(x => x !== id) : [...current,id];
    try { localStorage.setItem("savitri-saved-tools",JSON.stringify(next)); } catch { /* Storage can be disabled. */ }
    return next;
  });
  const all = useMemo(() => [...entries,...modules], [modules]);
  const filtered = all.filter(item => {
    const matchesCategory = category === "all" || (category === "saved" ? saved.includes(item.id) : item.category === category);
    const haystack = [item.title,item.description,item.category].join(" ").toLowerCase();
    return matchesCategory && query.trim().toLowerCase().split(/\s+/).every(word => haystack.includes(word));
  });
  const current = entries.find(item => item.id === selected && item.calculator);
  const groupOrder = category === "all" ? categories.slice(2).map(([id]) => id) : [category];
  return <div className="tw-workspace">
    <aside className="tw-sidebar">
      <Link className="tw-brand" to="/"><span><img src={logo} alt="" onError={e => { e.currentTarget.style.display="none"; }}/><b>SL</b></span><div><strong>Savitri Livings</strong><small>Tools workspace</small></div></Link>
      <div className="tw-nav-label">WORKSPACE</div>
      <nav aria-label="Tool categories">{categories.map(([id,label,Icon]) => <button type="button" key={id}
        className={category === id ? "is-active" : ""} aria-current={category === id ? "page" : undefined} onClick={() => changeCategory(id)}>
        <Icon size={17}/><span>{label}</span>{id === "saved" && saved.length > 0 && <em>{saved.length}</em>}
      </button>)}</nav>
      <div className="tw-sidebar-help"><Sparkles size={17}/><strong>Need a hand?</strong><p>Explore Savitri with ALIA.</p><Link to="/livings-ai">Open ALIA <ArrowRight size={14}/></Link></div>
    </aside>
    <div className="tw-main">
      <header className="tw-top"><div className="tw-crumb"><Link to="/">Savitri Livings</Link><ChevronRight size={14}/><b>Tools</b></div>
        <label className="tw-search"><Search size={17}/><input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tools…" aria-label="Search tools"/><kbd>Ctrl K</kbd></label></header>
      <div className="tw-content">
        <section className="tw-hero"><div><span className="tw-eyebrow"><i/> SAVITRI LIVINGS WORKSPACE</span>
          <h1>Tools &amp; utilities</h1><p>Practical tools for everyday work, business, development and growth.</p></div>
          <div className="tw-hero-art" aria-hidden="true"><span><Layers3 size={30}/></span><span><Wrench size={23}/></span><span><Code2 size={21}/></span></div></section>
        {current && <div ref={calcRef}><ToolCalculator key={current.id} tool={current.id} definition={{ ...calculators[current.id], title:current.title, description:current.description }} onClose={closeCalculator}/></div>}
        <div className="tw-section-heading"><div><span className="tw-eyebrow">{category === "saved" ? "YOUR COLLECTION" : "TOOL DIRECTORY"}</span>
          <h2>{categories.find(([id]) => id === category)?.[1]}</h2></div><span className="tw-count">{filtered.length} tools</span></div>
        {!filtered.length && <div className="tw-empty"><Search size={22}/><strong>{category === "saved" && !query ? "No saved tools yet" : "No matching tools"}</strong>
          <p>{category === "saved" && !query ? "Use the bookmark on any tool to keep it here." : "Try a different search or category."}</p>
          <button type="button" onClick={() => changeCategory("all")}>Browse all tools</button></div>}
        {groupOrder.map(id => {
          const items = filtered.filter(item => item.category === id);
          if (!items.length) return null;
          return <section className="tw-group" key={id}><header><h3>{categories.find(([key]) => key === id)?.[1]}</h3><span>{items.length}</span></header>
            <div className="tw-grid">{items.map(item => <ToolTile key={item.id} item={item} saved={saved.includes(item.id)} onSave={toggleSaved} onOpen={item => openCalculator(item.id)}/>)}</div></section>;
        })}
        {category === "saved" && filtered.length > 0 && <div className="tw-grid">{filtered.map(item => <ToolTile key={item.id} item={item} saved onSave={toggleSaved} onOpen={item => openCalculator(item.id)}/>)}</div>}
        {(category === "all" || category === "published") && moduleState !== "ready" && <div className="tw-module-status" role="status">
          {moduleState === "loading" ? "Loading published modules…" : <>Published modules are temporarily unavailable. <button type="button" onClick={loadModules}>Retry</button></>}</div>}
        {category === "published" && moduleState === "ready" && !modules.length && <p className="tw-note">No published modules are available yet.</p>}
        {current && <button type="button" className="tw-text-button" onClick={closeCalculator}><ArrowLeft size={15}/> Close calculator</button>}
      </div>
    </div>
  </div>;
}
