import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Code2, MessageCircle, Instagram, Mail } from "lucide-react";
import { useSettings } from "../../context/SettingsContext.jsx";

const NAV = [
  { to:"/",         label:"Home",     end:true },
  { to:"/students", label:"For Students" },
  { to:"/services", label:"For Businesses" },
  { to:"/contact",  label:"Contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const { settings } = useSettings();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", fn, { passive:true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);

  return (
    <>
      <header style={{
        position:"fixed", top:0, left:0, right:0, zIndex:100, height:64,
        background: scrolled || open ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.8)",
        backdropFilter:"blur(14px)",
        borderBottom: scrolled ? "1px solid #e4e4e7" : "1px solid transparent",
        transition:"all .25s",
      }}>
        <div style={{ maxWidth:1200, margin:"0 auto", padding:"0 1rem", height:"100%", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <Link to="/" style={{ display:"flex", alignItems:"center", gap:8, textDecoration:"none" }}>
            <div style={{ width:34, height:34, borderRadius:9, background:"linear-gradient(135deg,#8b5cf6,#7c3aed)", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 4px 12px rgba(124,58,237,.3)" }}>
              <Code2 style={{ width:17, height:17, color:"white" }}/>
            </div>
            <span style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.15rem", fontWeight:700, color:"#0a0a0a", letterSpacing:"-0.02em" }}>{settings.brandName}</span>
          </Link>

          <nav className="desk-nav" style={{ display:"none", alignItems:"center", gap:4 }}>
            {NAV.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end}
                style={({ isActive }) => ({
                  padding:"0.5rem 0.875rem", borderRadius:8,
                  fontSize:"0.875rem", fontWeight:500, textDecoration:"none",
                  color: isActive ? "#7c3aed" : "#3f3f46",
                  background: isActive ? "#f5f3ff" : "transparent",
                })}>{label}</NavLink>
            ))}
          </nav>

          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <Link to="/contact" className="btn-primary desk-nav" style={{ display:"none", minHeight:38, padding:"0 1.125rem", fontSize:"0.85rem" }}>Get Started</Link>
            <button className="mob-only" onClick={() => setOpen(!open)} style={{ width:40, height:40, borderRadius:8, border:"1px solid #e4e4e7", background:"white", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
              {open ? <X style={{ width:16, height:16 }}/> : <Menu style={{ width:16, height:16 }}/>}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              onClick={() => setOpen(false)}
              style={{ position:"fixed", inset:0, zIndex:90, background:"rgba(15,10,31,.5)" }}/>
            <motion.div initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }} transition={{ type:"tween", duration:.25 }}
              style={{ position:"fixed", top:0, right:0, bottom:0, zIndex:110, width:"82vw", maxWidth:300, background:"white", display:"flex", flexDirection:"column" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 1.25rem", height:64, borderBottom:"1px solid #e4e4e7" }}>
                <Link to="/" style={{ display:"flex", alignItems:"center", gap:8, textDecoration:"none" }}>
                  <Code2 style={{ width:17, height:17, color:"#7c3aed" }}/>
                  <span style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", fontWeight:700, color:"#0a0a0a" }}>{settings.brandName}</span>
                </Link>
                <button onClick={() => setOpen(false)} style={{ width:30, height:30, borderRadius:8, border:"none", background:"#f4f4f5", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <X style={{ width:14, height:14, color:"#71717a" }}/>
                </button>
              </div>
              <nav style={{ flex:1, padding:"1rem 0.75rem" }}>
                {NAV.map(({ to, label, end }) => (
                  <NavLink key={to} to={to} end={end}
                    style={({ isActive }) => ({
                      display:"block", padding:"0.875rem 1rem", borderRadius:10,
                      fontSize:"0.95rem", fontWeight:500, textDecoration:"none", marginBottom:2,
                      color: isActive ? "#7c3aed" : "#3f3f46",
                      background: isActive ? "#f5f3ff" : "transparent",
                    })}>{label}</NavLink>
                ))}
                <div style={{ height:1, background:"#e4e4e7", margin:"0.75rem 0.5rem" }}/>
                <Link to="/contact" className="btn-primary" style={{ width:"calc(100% - 1rem)", margin:"0 0.5rem", justifyContent:"center" }}>Get Started</Link>
              </nav>
              <div style={{ padding:"1rem 1.25rem", borderTop:"1px solid #e4e4e7", display:"flex", gap:10, justifyContent:"center" }}>
                <a href={`https://wa.me/91${settings.whatsappNumber}`} target="_blank" rel="noopener noreferrer" style={{ width:38, height:38, borderRadius:"50%", background:"#dcfce7", display:"flex", alignItems:"center", justifyContent:"center", color:"#16a34a" }}>
                  <MessageCircle style={{ width:15, height:15 }}/>
                </a>
                <a href={`https://instagram.com/${settings.instagramHandle}`} target="_blank" rel="noopener noreferrer" style={{ width:38, height:38, borderRadius:"50%", background:"#fce7f3", display:"flex", alignItems:"center", justifyContent:"center", color:"#db2777" }}>
                  <Instagram style={{ width:15, height:15 }}/>
                </a>
                <a href={`mailto:${settings.supportEmail}`} style={{ width:38, height:38, borderRadius:"50%", background:"#dbeafe", display:"flex", alignItems:"center", justifyContent:"center", color:"#2563eb" }}>
                  <Mail style={{ width:15, height:15 }}/>
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <style>{`
        @media(min-width:768px){.desk-nav{display:flex!important}.mob-only{display:none!important}}
        @media(max-width:767px){.desk-nav{display:none!important}}
      `}</style>
    </>
  );
}
