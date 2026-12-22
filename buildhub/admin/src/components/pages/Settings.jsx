import { useEffect, useState, useRef } from "react";
import { Upload, Image as ImageIcon } from "lucide-react";
import { settingsAPI } from "../../services/api.js";
import { PageLoader, Button } from "../ui/index.jsx";
import toast from "react-hot-toast";

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p style={{ fontSize:"0.7rem", color:"#a1a1aa", marginTop:4 }}>{hint}</p>}
    </div>
  );
}

export default function Settings() {
  const [s,       setS]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const qrInputRef    = useRef(null);
  const photoInputRef = useRef(null);

  useEffect(() => {
    settingsAPI.get().then(({ data }) => setS(data.settings)).catch(() => toast.error("Failed to load")).finally(()=>setLoading(false));
  }, []);

  const set = (key) => (e) => setS(prev => ({ ...prev, [key]: e?.target?.type === "checkbox" ? e.target.checked : e?.target?.value ?? e }));

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await settingsAPI.update(s);
      setS(data.settings);
      toast.success("Settings saved");
    } catch { toast.error("Save failed"); }
    finally { setSaving(false); }
  };

  const uploadQR = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData(); fd.append("qr", file);
    try {
      const { data } = await settingsAPI.uploadQR(fd);
      setS(prev => ({ ...prev, qrImageUrl: data.qrImageUrl }));
      toast.success("QR uploaded");
    } catch { toast.error("Upload failed"); }
  };

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData(); fd.append("photo", file);
    try {
      const { data } = await settingsAPI.uploadPhoto(fd);
      setS(prev => ({ ...prev, founderPhotoUrl: data.founderPhotoUrl }));
      toast.success("Photo uploaded");
    } catch { toast.error("Upload failed"); }
  };

  if (loading) return <PageLoader/>;

  return (
    <div>
      <div style={{ marginBottom:"1.75rem" }}>
        <p className="section-tag">Configuration</p>
        <h1 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.75rem", color:"#0a0a0a" }}>Settings</h1>
        <p style={{ fontSize:"0.875rem", color:"#71717a", marginTop:4 }}>Edit your brand, contact info, and payment details.</p>
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:"1.25rem" }}>

        {/* Brand */}
        <div className="card" style={{ padding:"1.5rem" }}>
          <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"#0a0a0a", marginBottom:"1rem" }}>Brand & Hero</h2>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }} className="set-grid">
            <Field label="Brand Name"><input className="input" value={s.brandName||""} onChange={set("brandName")}/></Field>
            <Field label="Tagline"><input className="input" value={s.tagline||""} onChange={set("tagline")}/></Field>
            <div style={{ gridColumn:"span 2" }}>
              <Field label="Hero Headline"><input className="input" value={s.heroHeadline||""} onChange={set("heroHeadline")}/></Field>
            </div>
            <div style={{ gridColumn:"span 2" }}>
              <Field label="Hero Subtext"><textarea className="input" rows={2} style={{ resize:"vertical" }} value={s.heroSubtext||""} onChange={set("heroSubtext")}/></Field>
            </div>
          </div>
        </div>

        {/* Founder */}
        <div className="card" style={{ padding:"1.5rem" }}>
          <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"#0a0a0a", marginBottom:"1rem" }}>About You (Founder)</h2>
          <div style={{ display:"flex", gap:18, alignItems:"flex-start", flexWrap:"wrap" }}>
            <div>
              <div style={{ width:96, height:96, borderRadius:"50%", overflow:"hidden", border:"2px dashed #d4d4d8", background:"#fafafa", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:8 }}>
                {s.founderPhotoUrl ? <img src={s.founderPhotoUrl} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }}/> : <ImageIcon style={{ width:24, height:24, color:"#a1a1aa" }}/>}
              </div>
              <input ref={photoInputRef} type="file" accept="image/*" onChange={uploadPhoto} style={{ display:"none" }}/>
              <Button variant="ghost" onClick={() => photoInputRef.current?.click()} style={{ minHeight:30, padding:"0 10px", fontSize:"0.7rem" }}>
                <Upload style={{ width:11, height:11 }}/>Upload
              </Button>
            </div>
            <div style={{ flex:1, minWidth:250, display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }} className="founder-fields">
              <Field label="Founder Name"><input className="input" value={s.founderName||""} onChange={set("founderName")}/></Field>
              <Field label="Role"><input className="input" value={s.founderRole||""} onChange={set("founderRole")}/></Field>
              <div style={{ gridColumn:"span 2" }}>
                <Field label="Bio"><textarea className="input" rows={3} style={{ resize:"vertical" }} value={s.founderBio||""} onChange={set("founderBio")}/></Field>
              </div>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="card" style={{ padding:"1.5rem" }}>
          <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"#0a0a0a", marginBottom:"1rem" }}>Contact & Social</h2>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }} className="set-grid">
            <Field label="WhatsApp Number" hint="Without +91"><input className="input" value={s.whatsappNumber||""} onChange={set("whatsappNumber")}/></Field>
            <Field label="Support Phone"><input className="input" value={s.supportPhone||""} onChange={set("supportPhone")}/></Field>
            <Field label="Support Email"><input type="email" className="input" value={s.supportEmail||""} onChange={set("supportEmail")}/></Field>
            <Field label="Instagram Handle" hint="Without @"><input className="input" value={s.instagramHandle||""} onChange={set("instagramHandle")}/></Field>
            <Field label="City"><input className="input" value={s.city||""} onChange={set("city")}/></Field>
          </div>
        </div>

        {/* Payment */}
        <div className="card" style={{ padding:"1.5rem" }}>
          <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"#0a0a0a", marginBottom:"1rem" }}>UPI Payment</h2>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }} className="set-grid">
            <Field label="UPI ID" hint="example: yourname@ybl, yourname@paytm"><input className="input" value={s.upiId||""} onChange={set("upiId")}/></Field>
            <Field label="UPI Display Name"><input className="input" value={s.upiName||""} onChange={set("upiName")}/></Field>
          </div>
          <Field label="Custom QR Image (optional)" hint="Upload your own QR if you don't want auto-generated">
            <div style={{ display:"flex", gap:14, alignItems:"flex-start", marginTop:6 }}>
              {s.qrImageUrl && (
                <div style={{ width:120, height:120, borderRadius:8, overflow:"hidden", background:"#fafafa", border:"1px solid #e4e4e7" }}>
                  <img src={s.qrImageUrl} alt="QR" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                </div>
              )}
              <input ref={qrInputRef} type="file" accept="image/*" onChange={uploadQR} style={{ display:"none" }}/>
              <Button variant="ghost" onClick={() => qrInputRef.current?.click()} style={{ minHeight:34, padding:"0 12px", fontSize:"0.78rem" }}>
                <Upload style={{ width:12, height:12 }}/>Upload QR
              </Button>
            </div>
          </Field>
        </div>

        {/* SEO */}
        <div className="card" style={{ padding:"1.5rem" }}>
          <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"#0a0a0a", marginBottom:"1rem" }}>SEO</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <Field label="SEO Title (60 chars)"><input className="input" maxLength={70} value={s.seoTitle||""} onChange={set("seoTitle")}/></Field>
            <Field label="SEO Description (160 chars)"><textarea className="input" rows={2} style={{ resize:"vertical" }} maxLength={170} value={s.seoDescription||""} onChange={set("seoDescription")}/></Field>
          </div>
        </div>

        {/* Feature flags */}
        <div className="card" style={{ padding:"1.5rem" }}>
          <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"#0a0a0a", marginBottom:"1rem" }}>Site Banner</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            <label style={{ display:"flex", alignItems:"center", gap:12, padding:"0.75rem 1rem", border:"1px solid #e4e4e7", borderRadius:8, cursor:"pointer", background: s.showAnnouncement ? "#f5f3ff" : "transparent" }}>
              <input type="checkbox" checked={s.showAnnouncement||false} onChange={set("showAnnouncement")} style={{ width:16, height:16, accentColor:"#7c3aed" }}/>
              <div style={{ flex:1 }}>
                <p style={{ fontSize:"0.875rem", fontWeight:500, color:"#0a0a0a" }}>Show announcement banner</p>
                <p style={{ fontSize:"0.7rem", color:"#71717a", marginTop:1 }}>Displays at top of every page when on</p>
              </div>
            </label>
            <Field label="Announcement Text"><input className="input" placeholder="🎉 Festival Sale: 20% off all projects with code FESTIVAL20" value={s.announcementText||""} onChange={set("announcementText")}/></Field>
          </div>
        </div>

        {/* Save */}
        <div style={{ display:"flex", justifyContent:"flex-end", gap:8, position:"sticky", bottom:8 }}>
          <Button onClick={save} loading={saving}>Save All Settings</Button>
        </div>
      </div>

      <style>{`@media(min-width:768px){.set-grid{grid-template-columns:repeat(2,1fr)!important}.founder-fields{grid-template-columns:repeat(2,1fr)!important}}`}</style>
    </div>
  );
}
