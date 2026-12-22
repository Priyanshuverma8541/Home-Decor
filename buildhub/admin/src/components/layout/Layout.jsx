import { useState } from "react";
import { Outlet, NavLink, Link, Navigate, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Code2, LayoutDashboard, ShoppingBag, Users, FolderKanban, Settings as SettingsIcon, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

const NAV = [
  { to:"/",          Icon:LayoutDashboard, label:"Dashboard", end:true },
  { to:"/orders",    Icon:ShoppingBag,     label:"Orders" },
  { to:"/leads",     Icon:Users,           label:"Leads" },
  { to:"/projects",  Icon:FolderKanban,    label:"Projects" },
  { to:"/settings",  Icon:SettingsIcon,    label:"Settings" },
];

function SidebarContent({ onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <div style={{ width:"100%", height:"100%", background:"white", display:"flex", flexDirection:"column", borderRight:"1px solid #e4e4e7" }}>
      <div style={{ padding:"1.125rem 1.25rem", borderBottom:"1px solid #e4e4e7" }}>
        <Link to="/" onClick={onClose} style={{ display:"flex", alignItems:"center", gap:10, textDecoration:"none" }}>
          <div style={{ width:32, height:32, borderRadius:9, background:"linear-gradient(135deg,#8b5cf6,#7c3aed)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Code2 style={{ width:15, height:15, color:"white" }}/>
          </div>
          <div>
            <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1rem", fontWeight:700, color:"#0a0a0a" }}>BuildHub</p>
            <p style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"0.6rem", color:"#7c3aed", textTransform:"uppercase", letterSpacing:"0.1em", marginTop:-2 }}>Admin</p>
          </div>
        </Link>
      </div>

      <nav style={{ flex:1, padding:"0.75rem 0.625rem", overflowY:"auto" }}>
        {NAV.map(({ to, Icon, label, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onClose}
            style={({ isActive }) => ({
              display:"flex", alignItems:"center", gap:10,
              padding:"0.6rem 0.75rem", borderRadius:6,
              fontSize:"0.875rem", fontWeight:500, textDecoration:"none", marginBottom:1,
              color: isActive ? "#7c3aed" : "#3f3f46",
              background: isActive ? "#f5f3ff" : "transparent",
            })}>
            {({ isActive }) => <><Icon style={{ width:15, height:15, flexShrink:0, color: isActive ? "#7c3aed" : "#71717a" }}/>{label}</>}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding:"0.875rem 1.25rem", borderTop:"1px solid #e4e4e7" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
          <div style={{ width:32, height:32, borderRadius:"50%", background:"linear-gradient(135deg,#8b5cf6,#7c3aed)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:13, fontWeight:600 }}>{user?.fullName?.[0]}</div>
          <div style={{ minWidth:0, flex:1 }}>
            <p style={{ fontSize:"0.8rem", fontWeight:500, color:"#0a0a0a", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user?.fullName}</p>
            <p style={{ fontSize:"0.7rem", color:"#71717a", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:"0.5rem 0.75rem", borderRadius:6, fontSize:"0.8rem", color:"#71717a", background:"transparent", border:"none", cursor:"pointer" }}>
          <LogOut style={{ width:13, height:13 }}/>Sign out
        </button>
      </div>
    </div>
  );
}

export function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"#fafafa" }}>
      <aside className="hidden md:block" style={{ width:240, position:"sticky", top:0, height:"100vh", flexShrink:0 }}>
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={()=>setOpen(false)}
              style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.45)", zIndex:80 }}/>
            <motion.div initial={{ x:-260 }} animate={{ x:0 }} exit={{ x:-260 }} transition={{ type:"tween", duration:.22 }}
              style={{ position:"fixed", top:0, left:0, bottom:0, width:240, zIndex:90 }}>
              <SidebarContent onClose={()=>setOpen(false)}/>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div style={{ flex:1, display:"flex", flexDirection:"column", minWidth:0 }}>
        <div className="md:hidden" style={{ height:52, background:"white", borderBottom:"1px solid #e4e4e7", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 1rem" }}>
          <Link to="/" style={{ display:"flex", alignItems:"center", gap:8, textDecoration:"none" }}>
            <Code2 style={{ width:16, height:16, color:"#7c3aed" }}/>
            <span style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"0.95rem", color:"#0a0a0a", fontWeight:700 }}>BuildHub</span>
          </Link>
          <button onClick={()=>setOpen(!open)} style={{ width:32, height:32, borderRadius:6, border:"1px solid #e4e4e7", background:"white", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
            {open ? <X style={{ width:14, height:14 }}/> : <Menu style={{ width:14, height:14 }}/>}
          </button>
        </div>
        <main style={{ flex:1, padding:"1.5rem", overflowY:"auto" }}><Outlet /></main>
      </div>

      <style>{`@media(min-width:768px){.hidden.md\\:block{display:block!important}}.hidden{display:none}@media(max-width:767px){.md\\:hidden{display:flex!important}}@media(min-width:768px){.md\\:hidden{display:none!important}}`}</style>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace/>;
  return children;
}
