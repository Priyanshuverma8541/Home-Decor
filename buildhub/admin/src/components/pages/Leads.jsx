import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, RefreshCw, Edit2, MessageCircle, Mail, Trash2 } from "lucide-react";
import { leadAPI } from "../../services/api.js";
import { PageLoader, EmptyState, Modal, Button, StatusBadge } from "../ui/index.jsx";
import toast from "react-hot-toast";

export default function Leads() {
  const [leads,   setLeads]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState({ audience:"", status:"", search:"" });
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.audience) params.audience = filter.audience;
      if (filter.status)   params.status   = filter.status;
      if (filter.search)   params.search   = filter.search;
      const { data } = await leadAPI.list(params);
      setLeads(data.leads || []);
    } catch { toast.error("Failed to load"); }
    finally { setLoading(false); }
  };

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [filter]);

  const remove = async (id) => {
    if (!confirm("Delete this lead permanently?")) return;
    try {
      await leadAPI.remove(id);
      toast.success("Lead deleted");
      load();
    } catch { toast.error("Delete failed"); }
  };

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1.5rem", flexWrap:"wrap", gap:10 }}>
        <div>
          <p className="section-tag">CRM</p>
          <h1 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.75rem", color:"#0a0a0a" }}>Leads</h1>
        </div>
        <Button variant="ghost" onClick={load}><RefreshCw style={{ width:13, height:13 }}/>Refresh</Button>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:"1.25rem", flexWrap:"wrap" }}>
        <div style={{ position:"relative", flex:1, minWidth:220 }}>
          <Search style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", width:14, height:14, color:"#a1a1aa", pointerEvents:"none" }}/>
          <input className="input" style={{ paddingLeft:36 }} placeholder="Search by name, email, company..."
            value={filter.search} onChange={e=>setFilter(f=>({...f,search:e.target.value}))}/>
        </div>
        <select className="input" style={{ width:"auto", minWidth:130 }} value={filter.audience} onChange={e=>setFilter(f=>({...f,audience:e.target.value}))}>
          <option value="">All audiences</option>
          <option value="student">Students</option>
          <option value="business">Businesses</option>
        </select>
        <select className="input" style={{ width:"auto", minWidth:130 }} value={filter.status} onChange={e=>setFilter(f=>({...f,status:e.target.value}))}>
          <option value="">All status</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="won">Won</option>
          <option value="lost">Lost</option>
        </select>
      </div>

      {loading ? <PageLoader/> : leads.length === 0 ? (
        <EmptyState title="No leads found" message="Inquiries from /services and /contact appear here."/>
      ) : (
        <div className="card" style={{ overflow:"hidden" }}>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"0.825rem" }}>
              <thead>
                <tr style={{ background:"#fafafa" }}>
                  {["Name","Type","Project","Budget","Status","Source","Date","Actions"].map(h => (
                    <th key={h} style={{ padding:"0.75rem 1rem", textAlign:"left", color:"#71717a", fontWeight:500, fontSize:"0.7rem", textTransform:"uppercase", letterSpacing:"0.05em", whiteSpace:"nowrap", borderBottom:"1px solid #e4e4e7" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leads.map(l => (
                  <tr key={l._id} style={{ borderBottom:"1px solid #f4f4f5" }}>
                    <td style={{ padding:"0.75rem 1rem" }}>
                      <p style={{ color:"#0a0a0a", fontWeight:500 }}>{l.fullName}</p>
                      <p style={{ color:"#71717a", fontSize:"0.7rem" }}>{l.email}{l.phone && ` · ${l.phone}`}</p>
                      {l.company && <p style={{ color:"#52525b", fontSize:"0.7rem" }}>{l.company}</p>}
                    </td>
                    <td style={{ padding:"0.75rem 1rem" }}>
                      <span className={`badge ${l.audience==="student"?"badge-violet":"badge-blue"}`} style={{ textTransform:"capitalize" }}>{l.audience}</span>
                    </td>
                    <td style={{ padding:"0.75rem 1rem", color:"#3f3f46", maxWidth:180, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{l.projectType || "—"}</td>
                    <td style={{ padding:"0.75rem 1rem", color:"#3f3f46" }}>{l.budget || "—"}</td>
                    <td style={{ padding:"0.75rem 1rem" }}><StatusBadge status={l.status}/></td>
                    <td style={{ padding:"0.75rem 1rem", color:"#71717a", textTransform:"capitalize", fontSize:"0.75rem" }}>{l.source}</td>
                    <td style={{ padding:"0.75rem 1rem", color:"#71717a", fontSize:"0.75rem", whiteSpace:"nowrap" }}>
                      {new Date(l.createdAt).toLocaleString("en-IN",{ day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" })}
                    </td>
                    <td style={{ padding:"0.75rem 1rem", display:"flex", gap:4 }}>
                      <Button variant="ghost" onClick={()=>setEditing(l)} style={{ minHeight:30, padding:"0 8px", fontSize:"0.7rem" }}>
                        <Edit2 style={{ width:11, height:11 }}/>Edit
                      </Button>
                      <Button variant="ghost" onClick={()=>remove(l._id)} style={{ minHeight:30, padding:"0 8px", fontSize:"0.7rem" }}>
                        <Trash2 style={{ width:11, height:11 }}/>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AnimatePresence>
        {editing && <LeadEditModal lead={editing} onClose={()=>setEditing(null)} onSaved={() => { setEditing(null); load(); }}/>}
      </AnimatePresence>
    </div>
  );
}

function LeadEditModal({ lead, onClose, onSaved }) {
  const [form, setForm] = useState({
    status: lead.status,
    convertedAmount: lead.convertedAmount || 0,
    addNote: "",
  });
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await leadAPI.update(lead._id, form);
      toast.success("Lead updated");
      onSaved();
    } catch { toast.error("Update failed"); }
    finally { setSaving(false); }
  };

  return (
    <Modal title={lead.fullName} onClose={onClose} width={520}>
      <div style={{ background:"#fafafa", borderRadius:8, padding:"0.875rem 1rem", marginBottom:14, fontSize:"0.825rem" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
          <div><p style={{ color:"#71717a", fontSize:"0.7rem" }}>Email</p><p style={{ color:"#0a0a0a" }}>{lead.email}</p></div>
          <div><p style={{ color:"#71717a", fontSize:"0.7rem" }}>Phone</p><p style={{ color:"#0a0a0a" }}>{lead.phone || "—"}</p></div>
          {lead.company  && <div><p style={{ color:"#71717a", fontSize:"0.7rem" }}>Company</p><p style={{ color:"#0a0a0a" }}>{lead.company}</p></div>}
          {lead.college  && <div><p style={{ color:"#71717a", fontSize:"0.7rem" }}>College</p><p style={{ color:"#0a0a0a" }}>{lead.college}</p></div>}
          {lead.budget   && <div><p style={{ color:"#71717a", fontSize:"0.7rem" }}>Budget</p><p style={{ color:"#0a0a0a" }}>{lead.budget}</p></div>}
          {lead.timeline && <div><p style={{ color:"#71717a", fontSize:"0.7rem" }}>Timeline</p><p style={{ color:"#0a0a0a" }}>{lead.timeline}</p></div>}
        </div>
        {lead.message && <p style={{ marginTop:10, paddingTop:10, borderTop:"1px solid #e4e4e7", color:"#52525b", fontStyle:"italic", lineHeight:1.6 }}>"{lead.message}"</p>}

        <div style={{ display:"flex", gap:6, marginTop:10 }}>
          {lead.phone && <a href={`https://wa.me/91${lead.phone.replace(/\D/g,"")}`} target="_blank" rel="noopener noreferrer" className="btn-ghost" style={{ minHeight:32, padding:"0 10px", fontSize:"0.7rem" }}><MessageCircle style={{ width:11, height:11 }}/>WhatsApp</a>}
          <a href={`mailto:${lead.email}`} className="btn-ghost" style={{ minHeight:32, padding:"0 10px", fontSize:"0.7rem" }}><Mail style={{ width:11, height:11 }}/>Email</a>
        </div>
      </div>

      {lead.notes?.length > 0 && (
        <div style={{ marginBottom:14 }}>
          <p style={{ fontSize:"0.7rem", color:"#71717a", textTransform:"uppercase", letterSpacing:"0.08em", fontWeight:600, marginBottom:6 }}>Activity Notes</p>
          <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
            {lead.notes.map((n, i) => (
              <div key={i} style={{ padding:"0.625rem 0.875rem", background:"#fafafa", borderRadius:6, fontSize:"0.8rem", color:"#3f3f46" }}>
                {n.text}
                <p style={{ fontSize:"0.65rem", color:"#a1a1aa", marginTop:3 }}>{new Date(n.addedAt).toLocaleString("en-IN")}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={save} style={{ display:"flex", flexDirection:"column", gap:12 }}>
        <div>
          <label className="label">Status</label>
          <select className="input" value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))}>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="qualified">Qualified</option>
            <option value="won">Won (Converted)</option>
            <option value="lost">Lost</option>
          </select>
        </div>
        {form.status === "won" && (
          <div>
            <label className="label">Converted Amount (₹)</label>
            <input type="number" className="input" value={form.convertedAmount} onChange={e=>setForm(f=>({...f,convertedAmount:Number(e.target.value)}))}/>
          </div>
        )}
        <div>
          <label className="label">Add Note (optional)</label>
          <textarea className="input" rows={2} style={{ resize:"vertical" }} value={form.addNote} onChange={e=>setForm(f=>({...f,addNote:e.target.value}))} placeholder="Called him at 3pm, sending quote tomorrow..."/>
        </div>
        <div style={{ display:"flex", justifyContent:"flex-end", gap:8 }}>
          <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}
