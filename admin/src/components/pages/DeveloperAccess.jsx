import { useCallback, useEffect, useState } from "react";
import { KeyRound, Plus, RefreshCw, ShieldCheck, UserCog, UserX } from "lucide-react";
import toast from "react-hot-toast";
import { developerAccessAPI } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const SECTIONS = [
  ["dashboard", "Dashboard"], ["commerce", "Orders, products & marketplace"], ["customers", "Customer data, CRM & audience"],
  ["marketing", "Campaigns & marketing"], ["analytics", "Analytics"], ["growth", "Growth, jobs & community"],
  ["content", "Site content & experiences"], ["ai", "Livings AI & ALIA"], ["platform", "Platform apps & modules"],
  ["privacy", "Privacy data"], ["settings", "Platform settings"], ["development", "Development Desk"],
];
const emptyForm = { fullName: "", email: "", password: "", adminPermissions: ["dashboard"] };

export default function DeveloperAccess() {
  const { user } = useAuth();
  const [developers, setDevelopers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState("");
  const [editPermissions, setEditPermissions] = useState([]);
  const [resetPassword, setResetPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const { data } = await developerAccessAPI.list(); setDevelopers(data.developers || []); }
    catch (error) { toast.error(error.response?.data?.message || "Could not load developer accounts"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (user?.role !== "admin") return <div className="card" style={{ padding:24 }}>Only a super admin can manage developer access.</div>;

  const togglePermission = (permission) => setForm((current) => ({ ...current, adminPermissions: current.adminPermissions.includes(permission) ? current.adminPermissions.filter((item) => item !== permission) : [...current.adminPermissions, permission] }));
  const create = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      await developerAccessAPI.create(form);
      toast.success("Developer account created"); setForm(emptyForm); setShowPassword(false); await load();
    } catch (error) { toast.error(error.response?.data?.message || "Could not create account"); }
    finally { setSaving(false); }
  };
  const savePermissions = async (id) => {
    setSaving(true);
    try {
      await developerAccessAPI.update(id, { adminPermissions: editPermissions, ...(resetPassword ? { password: resetPassword } : {}) });
      toast.success(resetPassword ? "Access and password updated" : "Access updated"); setEditing(""); setResetPassword(""); await load();
    } catch (error) { toast.error(error.response?.data?.message || "Could not update access"); }
    finally { setSaving(false); }
  };
  const toggleActive = async (developer) => {
    try { await developerAccessAPI.update(developer._id, { isActive: !developer.isActive }); toast.success(developer.isActive ? "Account suspended" : "Account reactivated"); await load(); }
    catch (error) { toast.error(error.response?.data?.message || "Could not update account"); }
  };
  const checkboxes = (values, onChange, prefix) => <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))", gap:8, marginTop:12 }}>
    {SECTIONS.map(([key, label]) => <label key={`${prefix}-${key}`} style={{ display:"flex", gap:9, alignItems:"center", border:"1px solid #eadfd2", borderRadius:10, padding:"9px 11px", color:"#493628", fontSize:13 }}><input type="checkbox" checked={values.includes(key)} onChange={() => onChange(key)}/>{label}</label>)}
  </div>;

  return <div style={{ maxWidth:1120, margin:"0 auto", display:"grid", gap:20 }}>
    <header style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, flexWrap:"wrap" }}>
      <div><p className="section-tag">Admin · Operations & access</p><h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:"1.8rem", color:"#2c1f14" }}>Developer access</h1><p style={{ color:"#806d5c", marginTop:5 }}>Create individual team logins and grant only the Admin sections each developer needs.</p></div>
      <button className="btn-outline" onClick={load} disabled={loading}><RefreshCw size={15}/> Refresh</button>
    </header>

    <form className="card" onSubmit={create} style={{ padding:22 }}>
      <h2 style={{ display:"flex", alignItems:"center", gap:9, fontSize:17, color:"#2c1f14" }}><UserCog size={19}/> Add a developer</h2>
      <p style={{ color:"#806d5c", fontSize:13, marginTop:6 }}>The password is stored as a one-way hash. Share the initial password with the developer through a secure channel.</p>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))", gap:12, marginTop:16 }}>
        <label className="label">Full name<input className="input" required maxLength={100} autoComplete="name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName:event.target.value })}/></label>
        <label className="label">Work email<input className="input" type="email" required autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email:event.target.value })}/></label>
        <label className="label">Initial password<input className="input" type="password" required minLength={12} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password:event.target.value })} placeholder="At least 12 characters"/></label>
      </div>
      <div style={{ marginTop:16 }}><strong style={{ fontSize:14, color:"#493628" }}>Allowed Admin sections</strong>{checkboxes(form.adminPermissions, togglePermission, "new")}</div>
      <button className="btn-clay" type="submit" disabled={saving} style={{ display:"inline-flex", gap:8, alignItems:"center", marginTop:16 }}><Plus size={16}/>{saving ? "Creating…" : "Create developer login"}</button>
    </form>

    <section className="card" style={{ padding:22 }}>
      <div style={{ display:"flex", alignItems:"center", gap:9, marginBottom:14 }}><ShieldCheck size={19} color="#3f806a"/><h2 style={{ fontSize:17, color:"#2c1f14" }}>Team accounts</h2></div>
      {loading ? <p>Loading accounts…</p> : developers.length === 0 ? <p style={{ color:"#806d5c" }}>No developer accounts yet. Create the first login above.</p> : <div style={{ display:"grid", gap:12 }}>
        {developers.map((developer) => <article key={developer._id} style={{ border:"1px solid #eadfd2", borderRadius:12, padding:15 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12, flexWrap:"wrap" }}>
            <div><strong style={{ color:"#2c1f14" }}>{developer.fullName}</strong><div style={{ color:"#806d5c", fontSize:13, marginTop:3 }}>{developer.email}</div><div style={{ color:developer.isActive ? "#28745c" : "#a14f42", fontSize:12, marginTop:6 }}>{developer.isActive ? "Active" : "Suspended"} · {developer.adminPermissions?.length || 0} sections</div></div>
            <div style={{ display:"flex", gap:8 }}>
              <button className="btn-outline" onClick={() => { setEditing(editing === developer._id ? "" : developer._id); setEditPermissions(developer.adminPermissions || []); setResetPassword(""); }}><KeyRound size={14}/>{editing === developer._id ? "Close" : "Edit access"}</button>
              <button className="btn-outline" onClick={() => toggleActive(developer)}><UserX size={14}/>{developer.isActive ? "Suspend" : "Reactivate"}</button>
            </div>
          </div>
          {editing === developer._id && <div style={{ marginTop:14, paddingTop:14, borderTop:"1px solid #eadfd2" }}>
            <strong style={{ fontSize:14, color:"#493628" }}>Allowed Admin sections</strong>{checkboxes(editPermissions, (key) => setEditPermissions((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]), developer._id)}
            <label className="label" style={{ display:"block", marginTop:12 }}>Reset password (optional)<input className="input" type="password" minLength={12} autoComplete="new-password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} placeholder="Leave blank to keep current password"/></label>
            <button className="btn-clay" disabled={saving} onClick={() => savePermissions(developer._id)} style={{ marginTop:10 }}>Save access</button>
          </div>}
        </article>)}
      </div>}
    </section>
    <p style={{ display:"flex", gap:8, alignItems:"flex-start", color:"#806d5c", fontSize:12 }}><ShieldCheck size={15}/> Developer accounts cannot manage team access. Their assigned sections are checked by both the Admin interface and backend APIs.</p>
  </div>;
}
