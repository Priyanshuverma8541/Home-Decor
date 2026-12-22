import { useEffect, useState } from "react";
import { ExternalLink, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { archanaPortfolioAPI } from "../../services/api.js";

const fields = {
  profile: [["name","Name"],["headline","Headline"],["summary","About", "area"],["location","Location"],["targetRoles","Target roles (one per line)","list"],["photoUrl","Portrait URL"],["resumeUrl","Resume PDF URL"]],
  education: [["degree","Degree"],["institution","Institution"],["location","Location"],["start","Start"],["end","End"],["score","Score"],["showScore","Show score publicly","bool"]],
  experience: [["role","Role"],["company","Company"],["location","Location"],["start","Start"],["end","End"],["kind","Type"],["bullets","Highlights (one per line)","list"]],
  skills: [["name","Skill"],["category","Category"],["kind","Type","skillKind"],["buildingPart","3D highlight","part"],["detail","Description","area"]],
  projects: [["title","Title"],["slug","URL slug"],["discipline","Discipline"],["tools","Tools (one per line)","list"],["description","Description","area"],["responsibilities","Responsibilities (one per line)","list"],["outcomes","Outcomes (one per line)","list"],["illustrative","Illustrative case study","bool"],["glbUrl","3D model URL"]],
};
const blanks = {
  education: { degree:"", institution:"", location:"", start:"", end:"", score:"", showScore:false },
  experience: { role:"", company:"", location:"", start:"", end:"", kind:"job", bullets:[] },
  skills: { name:"", category:"", kind:"domain", buildingPart:"wire", detail:"" },
  projects: { title:"", slug:"", discipline:"", tools:[], description:"", responsibilities:[], outcomes:[], illustrative:true, glbUrl:"" },
};
const tabs = ["profile","education","experience","skills","projects","enquiries"];
const publicUrl = (import.meta.env.VITE_PUBLIC_SITE_URL || (window.location.hostname === "localhost" ? "http://localhost:5176" : "https://savitrilivings.vercel.app")).replace(/\/$/, "") + "/portfolio/archana";
const panel = { background:"#fff", border:"1px solid #e9dfd1", borderRadius:16, padding:18 };
const input = { width:"100%", border:"1px solid #ddcfbf", background:"#fffdfa", borderRadius:8, padding:"9px 10px", color:"#34291f", font:"inherit", fontSize:13 };
const button = { display:"inline-flex", alignItems:"center", gap:7, border:"1px solid #d9cbb9", borderRadius:9, padding:"9px 13px", background:"#fff", color:"#375344", fontWeight:700, cursor:"pointer" };
const primary = { ...button, background:"#315443", color:"white", borderColor:"#315443" };
function Field({ spec: [key, label, type], value, onChange }) {
  if (type === "bool") return <label style={{ display:"flex", gap:8, alignItems:"center", fontSize:13 }}><input type="checkbox" checked={!!value} onChange={e=>onChange(key,e.target.checked)}/>{label}</label>;
  const choices = type === "skillKind" ? ["domain","software"] : type === "part" ? ["wire","rebar","slab","column","core","cube"] : null;
  return <label style={{ display:"grid", gap:5, fontSize:12, color:"#65523e" }}>{label}
    {choices ? <select style={input} value={value || choices[0]} onChange={e=>onChange(key,e.target.value)}>{choices.map(x=><option key={x}>{x}</option>)}</select>
      : type === "area" || type === "list" ? <textarea rows={type === "area" ? 4 : 3} style={input} value={type === "list" ? (value || []).join("\n") : value || ""} onChange={e=>onChange(key,type === "list" ? e.target.value.split("\n") : e.target.value)}/>
      : <input style={input} value={value || ""} onChange={e=>onChange(key,e.target.value)}/>}
  </label>;
}
export default function ArchanaPortfolioAdmin() {
  const [draft,setDraft] = useState(null), [enquiries,setEnquiries] = useState([]), [publishedAt,setPublishedAt] = useState(null);
  const [tab,setTab] = useState("profile"), [busy,setBusy] = useState(false), [error,setError] = useState("");
  const load = async () => {
    setError("");
    try { const { data } = await archanaPortfolioAPI.get(); setDraft(data.draft); setEnquiries(data.enquiries); setPublishedAt(data.publishedAt); }
    catch (e) { setError(e.response?.data?.message || "Could not load the portfolio."); }
  };
  useEffect(()=>{ load(); },[]);
  const change = (fn) => setDraft(current=>{ const next=structuredClone(current); fn(next); return next; });
  const save = async (publish = false) => {
    setBusy(true);
    try {
      const { data } = await archanaPortfolioAPI.save(draft); setDraft(data.draft);
      if (publish) { const result=await archanaPortfolioAPI.publish(); setPublishedAt(result.data.publishedAt); }
      toast.success(publish ? "Portfolio published" : "Draft saved");
    } catch (e) { toast.error(e.response?.data?.message || "Could not save the portfolio."); }
    finally { setBusy(false); }
  };
  const updateEnquiry = async (id,status) => {
    try { const { data } = await archanaPortfolioAPI.enquiry(id,status); setEnquiries(items=>items.map(x=>x._id===id ? data : x)); }
    catch (e) { toast.error(e.response?.data?.message || "Could not update enquiry."); }
  };
  return <div style={{ display:"grid", gap:14, maxWidth:1200, margin:"0 auto" }}>
    <header style={{ ...panel, display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, flexWrap:"wrap", background:"linear-gradient(120deg,#fffaf0,#edf4ef)" }}>
      <div><div style={{ color:"#97733a", fontSize:11, letterSpacing:".15em", fontWeight:800 }}><Sparkles size={14}/> CAREER PORTFOLIO</div>
        <h1 style={{ margin:"5px 0", fontSize:28 }}>Archana Portfolio</h1><p style={{ margin:0, color:"#71634f", fontSize:13 }}>Edit the profile, case studies and skills. Publish a saved draft to the public portfolio.</p>
        {publishedAt && <small>Last published: {new Date(publishedAt).toLocaleString()}</small>}</div>
      <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
        <a style={button} href={publicUrl} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Public site</a>
        <button type="button" style={button} disabled={!draft || busy} onClick={()=>save(false)}><Save size={15}/> Save draft</button>
        <button type="button" style={primary} disabled={!draft || busy} onClick={()=>save(true)}>Publish</button>
      </div>
    </header>
    {error ? <section style={panel}><p role="alert">{error}</p><button style={button} onClick={load}>Retry</button></section> : !draft ? <p>Loading portfolio…</p> : <>
      <nav aria-label="Portfolio editor" style={{ display:"flex", gap:7, flexWrap:"wrap" }}>{tabs.map(t=><button key={t} style={tab===t ? primary : button} onClick={()=>setTab(t)}>{t[0].toUpperCase()+t.slice(1)}</button>)}</nav>
      {tab === "profile" ? <section style={{ ...panel, display:"grid", gap:12 }}>
        <h2 style={{ margin:0 }}>Profile</h2>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:12 }}>
          {fields.profile.map(spec=><Field key={spec[0]} spec={spec} value={draft.profile[spec[0]]} onChange={(k,v)=>change(d=>{d.profile[k]=v;})}/>)}
        </div>
        <h3 style={{ margin:"8px 0 0" }}>Contact details</h3><p style={{ margin:0, fontSize:12, color:"#71634f" }}>Only checked details appear on the public page after publishing.</p>
        {["email","linkedin","phone"].map(k=><div key={k} style={{ display:"grid", gridTemplateColumns:"minmax(140px,1fr) auto", gap:12, alignItems:"end" }}>
          <Field spec={[k,k[0].toUpperCase()+k.slice(1)]} value={draft.profile.contact?.[k]} onChange={(_,v)=>change(d=>{d.profile.contact={...d.profile.contact,[k]:v};})}/>
          <label style={{ fontSize:13 }}><input type="checkbox" checked={!!draft.profile.publish?.[k]} onChange={e=>change(d=>{d.profile.publish={...d.profile.publish,[k]:e.target.checked};})}/> Public</label>
        </div>)}
      </section> : tab === "enquiries" ? <section style={{ ...panel, display:"grid", gap:10 }}><h2 style={{ margin:0 }}>Enquiries</h2>
        {!enquiries.length && <p>No messages yet.</p>}
        {enquiries.map(e=><article key={e._id} style={{ border:"1px solid #eee4d8", padding:12, borderRadius:10 }}>
          <strong>{e.name}</strong> · <a href={"mailto:"+e.email}>{e.email}</a><p style={{ whiteSpace:"pre-wrap" }}>{e.message}</p>
          <small>{new Date(e.createdAt).toLocaleString()}</small> <select style={input} value={e.status} onChange={ev=>updateEnquiry(e._id,ev.target.value)}>{["new","read","closed"].map(s=><option key={s}>{s}</option>)}</select>
        </article>)}
      </section> : <section style={{ ...panel, display:"grid", gap:12 }}>
        <h2 style={{ margin:0, textTransform:"capitalize" }}>{tab}</h2>
        {(draft[tab] || []).map((item,i)=><article key={i} style={{ border:"1px solid #eee4d8", padding:12, borderRadius:10, display:"grid", gap:10 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}><strong>{item.title || item.name || item.role || item.degree || "New entry"}</strong>
            <button style={button} onClick={()=>change(d=>{d[tab].splice(i,1);})}><Trash2 size={14}/> Remove</button></div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))", gap:10 }}>
            {fields[tab].map(spec=><Field key={spec[0]} spec={spec} value={item[spec[0]]} onChange={(k,v)=>change(d=>{d[tab][i][k]=v;})}/>)}
          </div>
        </article>)}
        <button style={button} onClick={()=>change(d=>{d[tab].push(structuredClone(blanks[tab]));})}><Plus size={15}/> Add entry</button>
      </section>}
    </>}
  </div>;
}
