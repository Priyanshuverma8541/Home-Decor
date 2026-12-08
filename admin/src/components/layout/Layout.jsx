import { useState } from "react";
import { Outlet, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Sidebar from "./Sidebar.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import "./Layout.css";

const PAGE_TITLES = { "/": "Storefront dashboard", "/orders": "Orders", "/products": "Products", "/marketplace": "Marketplace", "/savinexa": "SaviNexa talent", "/savinexa/website": "SaviNexa website", "/arcade": "Arcade admin controls", "/arcade/modi-dash": "Modi Dash settings", "/platform": "Platform apps & keys", "/modules": "Product & module management", "/agent": "ALIA agent control", "/explorer": "Savitri Explorer", "/career-growth": "Career Growth", "/skillup-earn": "SkillUp, Earn & Wallet", "/site-studio": "Site Studio", "/pages": "Savitri Pages", "/analytics": "Analytics", "/settings": "Settings" };

export function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const pageTitle = PAGE_TITLES[pathname] || pathname.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ") || "Admin";
  return (
    <div className="admin-shell">
      {/* Desktop sidebar */}
      <aside className="admin-desktop-sidebar hidden md:block">
        <Sidebar />
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="bd" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              onClick={() => setOpen(false)}
              style={{ position:"fixed", inset:0, zIndex:80, background:"rgba(6,12,24,.58)", backdropFilter:"blur(5px)" }}/>
            <motion.div key="sb" initial={{ x:"-100%" }} animate={{ x:0 }} exit={{ x:"-100%" }}
              transition={{ type:"tween", duration:.25 }}
              style={{ position:"fixed", top:0, left:0, bottom:0, zIndex:90, width:264, maxWidth:"88vw" }}>
              <Sidebar onClose={() => setOpen(false)}/>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", minWidth:0 }}>
        {/* Mobile topbar */}
        <div className="admin-mobile-topbar md:hidden">
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:28, height:28, borderRadius:9, border:"1px solid rgba(255,255,255,.35)", background:"linear-gradient(135deg,#54bfd2,#7775c2)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <span style={{ fontSize:14 }}>✦</span>
            </div>
            <span style={{ fontFamily:"'Playfair Display',serif", fontSize:"0.9rem", color:"white", fontWeight:600 }}>Savitri Livings</span>
          </div>
          <span className="admin-mobile-label">CONTROL DECK</span><button onClick={() => setOpen(!open)} aria-label={open ? "Close admin menu" : "Open admin menu"}>
            {open ? <X style={{ width:16, height:16 }}/> : <Menu style={{ width:16, height:16 }}/>}
          </button>
        </div>
        <main className="admin-main">
          <header className="admin-topbar"><div><span>ADMIN / SAVITRI LIVINGS</span><strong>{pageTitle}</strong></div><div className="admin-topbar-status"><i/>Operations online</div></header>
          <div className="admin-content"><Outlet /></div>
        </main>
      </div>
      <style>{`@media(min-width:768px){.hidden.md\\:block{display:block!important}}.hidden{display:none}`}</style>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}
