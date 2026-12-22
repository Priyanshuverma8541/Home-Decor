import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Edit2, Trash2, Eye, EyeOff, RefreshCw, Image as ImageIcon, X } from "lucide-react";
import { projectAPI } from "../../services/api.js";
import { PageLoader, EmptyState, Modal, Button } from "../ui/index.jsx";
import toast from "react-hot-toast";

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState("");
  const [editing,  setEditing]  = useState(null); // null | "new" | project object

  const load = async () => {
    setLoading(true);
    try {
      const params = filter ? { type: filter } : {};
      const { data } = await projectAPI.listAll(params);
      setProjects(data.projects || []);
    } catch { toast.error("Failed to load"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const toggle = async (p) => {
    try {
      await projectAPI.toggle(p._id);
      toast.success(`Project ${p.isActive ? "hidden" : "shown"}`);
      load();
    } catch { toast.error("Failed"); }
  };

  const remove = async (p) => {
    if (!confirm(`Delete "${p.title}" permanently? This cannot be undone.`)) return;
    try {
      await projectAPI.remove(p._id);
      toast.success("Deleted");
      load();
    } catch { toast.error("Delete failed"); }
  };

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1.5rem", flexWrap:"wrap", gap:10 }}>
        <div>
          <p className="section-tag">Catalog</p>
          <h1 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.75rem", color:"#0a0a0a" }}>Projects</h1>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <Button variant="ghost" onClick={load}><RefreshCw style={{ width:13, height:13 }}/></Button>
          <Button onClick={() => setEditing("new")}><Plus style={{ width:14, height:14 }}/>New Project</Button>
        </div>
      </div>

      <div style={{ display:"flex", gap:6, marginBottom:"1.25rem" }}>
        {[
          { v:"",          label:"All" },
          { v:"sellable",  label:"Sellable (Students)" },
          { v:"portfolio", label:"Portfolio (Businesses)" },
        ].map(({ v, label }) => (
          <button key={v} onClick={()=>setFilter(v)}
            style={{ padding:"0.5rem 0.875rem", borderRadius:8, border:"1px solid", borderColor: filter===v ? "#7c3aed" : "#e4e4e7", background: filter===v ? "#7c3aed" : "white", color: filter===v ? "white" : "#52525b", fontSize:"0.8rem", fontWeight:500, cursor:"pointer" }}>
            {label}
          </button>
        ))}
      </div>

      {loading ? <PageLoader/> : projects.length === 0 ? (
        <EmptyState title="No projects yet" message="Click 'New Project' to add your first one."
          action={<Button onClick={()=>setEditing("new")}><Plus style={{ width:14, height:14 }}/>Create Project</Button>}/>
      ) : (
        <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem" }} className="proj-grid">
          {projects.map(p => (
            <motion.div key={p._id} initial={{ opacity:0, y:14 }} animate={{ opacity:1, y:0 }}
              className="card" style={{ overflow:"hidden", display:"flex", flexDirection:"column", opacity: p.isActive ? 1 : .55 }}>
              <div style={{ aspectRatio:"16/9", background:"#f4f4f5", overflow:"hidden", position:"relative" }}>
                <img src={p.thumbnail} alt={p.title} style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                <span style={{ position:"absolute", top:8, left:8 }}>
                  <span className={`badge ${p.type==="sellable"?"badge-violet":"badge-blue"}`}>{p.type}</span>
                </span>
                {p.isFeatured && (
                  <span style={{ position:"absolute", top:8, right:8 }}>
                    <span className="badge badge-warn">⭐ Featured</span>
                  </span>
                )}
              </div>
              <div style={{ padding:"1rem 1.25rem", flex:1, display:"flex", flexDirection:"column" }}>
                <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"0.95rem", color:"#0a0a0a", marginBottom:4 }}>{p.title}</h3>
                <p style={{ fontSize:"0.75rem", color:"#71717a", overflow:"hidden", textOverflow:"ellipsis", display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", marginBottom:10, lineHeight:1.5 }}>{p.shortDesc}</p>
                {p.type === "sellable" && (
                  <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1rem", color:"#7c3aed", fontWeight:700, marginBottom:8 }}>₹{p.pricing?.codeOnly?.toLocaleString("en-IN")}+</p>
                )}
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:"auto", paddingTop:8 }}>
                  <p style={{ fontSize:"0.7rem", color:"#a1a1aa" }}>{p.purchases || 0} sales · {p.views || 0} views</p>
                  <div style={{ display:"flex", gap:4 }}>
                    <button onClick={()=>toggle(p)} className="btn-ghost" style={{ minHeight:30, padding:"0 8px", fontSize:"0.7rem" }} title={p.isActive ? "Hide" : "Show"}>
                      {p.isActive ? <Eye style={{ width:11, height:11 }}/> : <EyeOff style={{ width:11, height:11 }}/>}
                    </button>
                    <button onClick={()=>setEditing(p)} className="btn-ghost" style={{ minHeight:30, padding:"0 8px", fontSize:"0.7rem" }}>
                      <Edit2 style={{ width:11, height:11 }}/>
                    </button>
                    <button onClick={()=>remove(p)} className="btn-ghost" style={{ minHeight:30, padding:"0 8px", fontSize:"0.7rem" }}>
                      <Trash2 style={{ width:11, height:11, color:"#ef4444" }}/>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {editing && <ProjectFormModal project={editing === "new" ? null : editing} onClose={()=>setEditing(null)} onSaved={()=>{ setEditing(null); load(); }}/>}
      </AnimatePresence>

      <style>{`@media(min-width:640px){.proj-grid{grid-template-columns:repeat(2,1fr)!important}}@media(min-width:1024px){.proj-grid{grid-template-columns:repeat(3,1fr)!important;gap:1.25rem!important}}`}</style>
    </div>
  );
}

function ProjectFormModal({ project, onClose, onSaved }) {
  const isEdit = !!project;
  const [form, setForm] = useState({
    type:        project?.type        || "sellable",
    title:       project?.title       || "",
    shortDesc:   project?.shortDesc   || "",
    longDesc:    project?.longDesc    || "",
    category:    project?.category    || "mern",
    techStack:   (project?.techStack || []).join(", "),
    features:    (project?.features  || []).join("\n"),
    liveDemoUrl: project?.liveDemoUrl || "",
    githubUrl:   project?.githubUrl   || "",
    privateGithubUrl: project?.privateGithubUrl || "",
    docsPdfUrl:  project?.docsPdfUrl  || "",
    demoVideoUrl:project?.demoVideoUrl|| "",
    clientName:  project?.clientName  || "",
    industry:    project?.industry    || "",
    builtIn:     project?.builtIn     || "",
    testimonial: project?.testimonial || "",
    isFeatured:  project?.isFeatured  || false,
    isActive:    project?.isActive    !== false,
    order:       project?.order       || 0,
    pricing:     project?.pricing     || { codeOnly:499, codeAndCall:999, mentorship:1999, customBuild:4999 },
  });
  const [thumbnail, setThumbnail] = useState(null);
  const [images,    setImages]    = useState([]);
  const [saving,    setSaving]    = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.shortDesc) { toast.error("Title and short description required"); return; }
    if (!isEdit && !thumbnail) { toast.error("Thumbnail image required"); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v === null || v === undefined) return;
        if (typeof v === "object") fd.append(k, JSON.stringify(v));
        else if (typeof v === "boolean") fd.append(k, v ? "true" : "false");
        else fd.append(k, v);
      });
      // Override array-from-string fields
      const techStack = form.techStack.split(",").map(s => s.trim()).filter(Boolean);
      const features  = form.features.split("\n").map(s => s.trim()).filter(Boolean);
      fd.set("techStack", JSON.stringify(techStack));
      fd.set("features",  JSON.stringify(features));

      if (thumbnail) fd.append("thumbnail", thumbnail);
      images.forEach(img => fd.append("images", img));

      if (isEdit) await projectAPI.update(project._id, fd);
      else        await projectAPI.create(fd);
      toast.success(isEdit ? "Project updated" : "Project created");
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    } finally { setSaving(false); }
  };

  return (
    <Modal title={isEdit ? `Edit: ${project.title}` : "New Project"} onClose={onClose} width={680}>
      <form onSubmit={submit} style={{ display:"flex", flexDirection:"column", gap:14 }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
              <option value="sellable">Sellable (for Students)</option>
              <option value="portfolio">Portfolio (for Businesses)</option>
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
              {["mern","fullstack","design","mobile","ai","other"].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Title *</label>
          <input required className="input" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/>
        </div>
        <div>
          <label className="label">Short Description (1-2 lines, shown on cards) *</label>
          <textarea required className="input" rows={2} style={{ resize:"vertical" }} value={form.shortDesc} onChange={e=>setForm(f=>({...f,shortDesc:e.target.value}))}/>
        </div>
        <div>
          <label className="label">Long Description (full project page)</label>
          <textarea className="input" rows={4} style={{ resize:"vertical" }} value={form.longDesc} onChange={e=>setForm(f=>({...f,longDesc:e.target.value}))}/>
        </div>

        {/* Images */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label className="label">Thumbnail {!isEdit && "*"}</label>
            <input type="file" accept="image/*" onChange={e=>setThumbnail(e.target.files?.[0])} className="input" style={{ padding:"0.5rem" }}/>
            {isEdit && project.thumbnail && !thumbnail && (
              <div style={{ marginTop:6 }}><img src={project.thumbnail} alt="" style={{ width:80, height:60, objectFit:"cover", borderRadius:6, border:"1px solid #e4e4e7" }}/></div>
            )}
          </div>
          <div>
            <label className="label">Gallery Images (up to 5)</label>
            <input type="file" accept="image/*" multiple onChange={e=>setImages(Array.from(e.target.files || []).slice(0,5))} className="input" style={{ padding:"0.5rem" }}/>
            {images.length > 0 && <p style={{ fontSize:"0.7rem", color:"#71717a", marginTop:4 }}>{images.length} new images selected</p>}
          </div>
        </div>

        <div>
          <label className="label">Tech Stack (comma-separated)</label>
          <input className="input" placeholder="React, Node.js, MongoDB, Tailwind" value={form.techStack} onChange={e=>setForm(f=>({...f,techStack:e.target.value}))}/>
        </div>

        <div>
          <label className="label">Features (one per line)</label>
          <textarea className="input" rows={4} style={{ resize:"vertical" }} placeholder="Customer storefront with cart&#10;Admin panel with CRM&#10;Real-time order updates" value={form.features} onChange={e=>setForm(f=>({...f,features:e.target.value}))}/>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label className="label">Live Demo URL</label>
            <input type="url" className="input" placeholder="https://..." value={form.liveDemoUrl} onChange={e=>setForm(f=>({...f,liveDemoUrl:e.target.value}))}/>
          </div>
          <div>
            <label className="label">Public GitHub URL (preview)</label>
            <input type="url" className="input" placeholder="https://github.com/..." value={form.githubUrl} onChange={e=>setForm(f=>({...f,githubUrl:e.target.value}))}/>
          </div>
        </div>

        {form.type === "sellable" && (
          <>
            <div style={{ background:"#f5f3ff", borderRadius:10, padding:"1rem", border:"1px solid #ddd6fe" }}>
              <p style={{ fontSize:"0.78rem", fontWeight:600, color:"#5b21b6", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.05em" }}>Pricing Tiers (₹)</p>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                {[
                  { key:"codeOnly",    label:"Code Only" },
                  { key:"codeAndCall", label:"Code + 1hr Call" },
                  { key:"mentorship",  label:"Full Mentorship" },
                  { key:"customBuild", label:"Custom Build" },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label style={{ fontSize:"0.7rem", color:"#52525b", fontWeight:500 }}>{label}</label>
                    <input type="number" className="input" style={{ marginTop:4 }} value={form.pricing[key] || 0} onChange={e=>setForm(f=>({...f,pricing:{...f.pricing,[key]:Number(e.target.value)}}))}/>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div>
                <label className="label">Private Repo URL (sent to buyers)</label>
                <input type="url" className="input" placeholder="https://github.com/yourname/private-repo" value={form.privateGithubUrl} onChange={e=>setForm(f=>({...f,privateGithubUrl:e.target.value}))}/>
              </div>
              <div>
                <label className="label">Docs PDF URL (Google Drive link)</label>
                <input type="url" className="input" placeholder="https://drive.google.com/..." value={form.docsPdfUrl} onChange={e=>setForm(f=>({...f,docsPdfUrl:e.target.value}))}/>
              </div>
            </div>

            <div>
              <label className="label">Demo Video URL (YouTube/Loom)</label>
              <input type="url" className="input" value={form.demoVideoUrl} onChange={e=>setForm(f=>({...f,demoVideoUrl:e.target.value}))}/>
            </div>
          </>
        )}

        {form.type === "portfolio" && (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
            <div>
              <label className="label">Client Name</label>
              <input className="input" value={form.clientName} onChange={e=>setForm(f=>({...f,clientName:e.target.value}))}/>
            </div>
            <div>
              <label className="label">Industry</label>
              <input className="input" value={form.industry} onChange={e=>setForm(f=>({...f,industry:e.target.value}))}/>
            </div>
            <div>
              <label className="label">Built In</label>
              <input className="input" placeholder="2 weeks" value={form.builtIn} onChange={e=>setForm(f=>({...f,builtIn:e.target.value}))}/>
            </div>
            <div style={{ gridColumn:"span 3" }}>
              <label className="label">Testimonial Quote</label>
              <textarea className="input" rows={2} style={{ resize:"vertical" }} value={form.testimonial} onChange={e=>setForm(f=>({...f,testimonial:e.target.value}))}/>
            </div>
          </div>
        )}

        <div style={{ display:"flex", gap:14, flexWrap:"wrap" }}>
          <label style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer" }}>
            <input type="checkbox" checked={form.isFeatured} onChange={e=>setForm(f=>({...f,isFeatured:e.target.checked}))} style={{ width:15, height:15, accentColor:"#7c3aed" }}/>
            <span style={{ fontSize:"0.825rem", color:"#3f3f46" }}>Feature on homepage</span>
          </label>
          <label style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer" }}>
            <input type="checkbox" checked={form.isActive} onChange={e=>setForm(f=>({...f,isActive:e.target.checked}))} style={{ width:15, height:15, accentColor:"#7c3aed" }}/>
            <span style={{ fontSize:"0.825rem", color:"#3f3f46" }}>Visible to public</span>
          </label>
          <div style={{ marginLeft:"auto" }}>
            <label className="label" style={{ display:"inline", marginRight:8 }}>Sort order:</label>
            <input type="number" className="input" style={{ display:"inline-block", width:70, padding:"0.4rem", minHeight:32 }} value={form.order} onChange={e=>setForm(f=>({...f,order:Number(e.target.value)}))}/>
          </div>
        </div>

        <div style={{ display:"flex", justifyContent:"flex-end", gap:8, marginTop:6, position:"sticky", bottom:0, background:"white", padding:"10px 0" }}>
          <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{isEdit ? "Save Changes" : "Create Project"}</Button>
        </div>
      </form>
    </Modal>
  );
}
