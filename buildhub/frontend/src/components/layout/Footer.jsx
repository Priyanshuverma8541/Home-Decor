import { Link } from "react-router-dom";
import { Code2, MessageCircle, Instagram, Mail, MapPin } from "lucide-react";
import { useSettings } from "../../context/SettingsContext.jsx";

export default function Footer() {
  const { settings } = useSettings();
  return (
    <footer style={{ background:"#0f0a1f", color:"white", padding:"3rem 1rem 2rem" }}>
      <div style={{ maxWidth:1200, margin:"0 auto" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"2rem", marginBottom:"2rem" }} className="foot-grid">
          {/* Brand */}
          <div style={{ gridColumn:"span 1" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
              <div style={{ width:32, height:32, borderRadius:8, background:"linear-gradient(135deg,#8b5cf6,#7c3aed)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Code2 style={{ width:16, height:16, color:"white" }}/>
              </div>
              <span style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.15rem", fontWeight:700 }}>{settings.brandName}</span>
            </div>
            <p style={{ fontSize:"0.85rem", color:"rgba(255,255,255,.55)", lineHeight:1.7, marginBottom:18, maxWidth:280 }}>
              {settings.tagline}
            </p>
            <div style={{ display:"flex", gap:8 }}>
              <a href={`https://wa.me/91${settings.whatsappNumber}`} target="_blank" rel="noopener noreferrer"
                style={{ width:36, height:36, borderRadius:"50%", background:"rgba(255,255,255,.08)", display:"flex", alignItems:"center", justifyContent:"center", color:"#86efac" }}>
                <MessageCircle style={{ width:14, height:14 }}/>
              </a>
              <a href={`https://instagram.com/${settings.instagramHandle}`} target="_blank" rel="noopener noreferrer"
                style={{ width:36, height:36, borderRadius:"50%", background:"rgba(255,255,255,.08)", display:"flex", alignItems:"center", justifyContent:"center", color:"#f9a8d4" }}>
                <Instagram style={{ width:14, height:14 }}/>
              </a>
              <a href={`mailto:${settings.supportEmail}`}
                style={{ width:36, height:36, borderRadius:"50%", background:"rgba(255,255,255,.08)", display:"flex", alignItems:"center", justifyContent:"center", color:"#93c5fd" }}>
                <Mail style={{ width:14, height:14 }}/>
              </a>
            </div>
          </div>

          {/* Students */}
          <div>
            <h4 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"0.85rem", color:"white", marginBottom:14, fontWeight:600 }}>For Students</h4>
            <ul style={{ listStyle:"none", padding:0, display:"flex", flexDirection:"column", gap:10 }}>
              {[
                { to:"/students",          label:"Browse Projects" },
                { to:"/students#pricing",  label:"Pricing Tiers" },
                { to:"/students#how",      label:"How It Works" },
                { to:"/students#faq",      label:"FAQs" },
              ].map(l => (
                <li key={l.to}><Link to={l.to} style={{ fontSize:"0.85rem", color:"rgba(255,255,255,.55)", textDecoration:"none" }}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Businesses */}
          <div>
            <h4 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"0.85rem", color:"white", marginBottom:14, fontWeight:600 }}>For Businesses</h4>
            <ul style={{ listStyle:"none", padding:0, display:"flex", flexDirection:"column", gap:10 }}>
              {[
                { to:"/services",          label:"Our Services" },
                { to:"/services#portfolio",label:"Portfolio" },
                { to:"/services#pricing",  label:"Pricing" },
                { to:"/contact",           label:"Get a Quote" },
              ].map(l => (
                <li key={l.to}><Link to={l.to} style={{ fontSize:"0.85rem", color:"rgba(255,255,255,.55)", textDecoration:"none" }}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"0.85rem", color:"white", marginBottom:14, fontWeight:600 }}>Contact</h4>
            <ul style={{ listStyle:"none", padding:0, display:"flex", flexDirection:"column", gap:10 }}>
              <li style={{ display:"flex", alignItems:"flex-start", gap:8, fontSize:"0.85rem", color:"rgba(255,255,255,.55)" }}>
                <MapPin style={{ width:13, height:13, marginTop:3, flexShrink:0, color:"#a78bfa" }}/>{settings.city}
              </li>
              <li><a href={`tel:+91${settings.supportPhone}`}     style={{ fontSize:"0.85rem", color:"rgba(255,255,255,.55)", textDecoration:"none" }}>+91 {settings.supportPhone}</a></li>
              <li><a href={`mailto:${settings.supportEmail}`}      style={{ fontSize:"0.85rem", color:"rgba(255,255,255,.55)", textDecoration:"none" }}>{settings.supportEmail}</a></li>
              <li><a href={`https://instagram.com/${settings.instagramHandle}`} target="_blank" rel="noopener noreferrer" style={{ fontSize:"0.85rem", color:"rgba(255,255,255,.55)", textDecoration:"none" }}>@{settings.instagramHandle}</a></li>
            </ul>
          </div>
        </div>

        <div style={{ height:1, background:"linear-gradient(to right, transparent, rgba(255,255,255,.15), transparent)", marginBottom:"1.25rem" }}/>
        <p style={{ fontSize:"0.75rem", color:"rgba(255,255,255,.35)", textAlign:"center" }}>
          &copy; {new Date().getFullYear()} {settings.brandName}. Built by {settings.founderName} with care 🚀
        </p>
      </div>
      <style>{`@media(min-width:768px){.foot-grid{grid-template-columns:2fr 1fr 1fr 1fr!important}}`}</style>
    </footer>
  );
}
