import { motion, AnimatePresence } from "framer-motion";
import { Loader2, X, PackageOpen } from "lucide-react";

export function PageLoader() {
  return (
    <div style={{ minHeight:"60vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14 }}>
      <div style={{ width:32, height:32, border:"2.5px solid #e4e4e7", borderTopColor:"#7c3aed", borderRadius:"50%" }} className="spin"/>
      <p style={{ fontSize:11, color:"#71717a", textTransform:"uppercase", letterSpacing:"0.15em" }}>Loading…</p>
    </div>
  );
}

export function EmptyState({ title, message, action, icon: Icon = PackageOpen }) {
  return (
    <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
      style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"4rem 1rem", textAlign:"center" }}>
      <Icon style={{ width:42, height:42, color:"#a1a1aa", marginBottom:14 }}/>
      <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.15rem", color:"#18181b", marginBottom:6 }}>{title}</h3>
      {message && <p style={{ fontSize:"0.875rem", color:"#71717a", marginBottom:18, maxWidth:340 }}>{message}</p>}
      {action}
    </motion.div>
  );
}

export function StatCard({ label, value, sub, icon: Icon, color = "#7c3aed" }) {
  return (
    <div className="card" style={{ padding:"1.125rem 1.25rem" }}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:8 }}>
        <div style={{ minWidth:0, flex:1 }}>
          <p style={{ fontSize:"0.75rem", color:"#71717a", fontWeight:500, marginBottom:6 }}>{label}</p>
          <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.6rem", color:"#18181b", lineHeight:1.1, fontWeight:700 }}>{value}</p>
          {sub && <p style={{ fontSize:"0.75rem", color:"#71717a", marginTop:4 }}>{sub}</p>}
        </div>
        {Icon && (
          <div style={{ width:36, height:36, borderRadius:10, background:`${color}18`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <Icon style={{ width:18, height:18, color }}/>
          </div>
        )}
      </div>
    </div>
  );
}

export function Button({ children, variant="primary", loading=false, disabled, onClick, type="button", className="", style={} }) {
  const cls = { primary:"btn-primary", success:"btn-success", danger:"btn-danger", ghost:"btn-ghost" };
  return (
    <button type={type} disabled={disabled||loading} onClick={onClick} className={`${cls[variant]||"btn-primary"} ${className}`} style={style}>
      {loading && <Loader2 style={{ width:14, height:14, flexShrink:0 }} className="spin"/>}
      {children}
    </button>
  );
}

export function Modal({ title, onClose, children, width = 480 }) {
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
        style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.55)", backdropFilter:"blur(4px)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:"1rem" }}
        onClick={onClose}>
        <motion.div initial={{ opacity:0, scale:.97, y:12 }} animate={{ opacity:1, scale:1, y:0 }} exit={{ opacity:0, scale:.97, y:12 }}
          onClick={e => e.stopPropagation()}
          style={{ background:"white", borderRadius:"0.75rem", width:"100%", maxWidth:width, maxHeight:"90vh", overflow:"auto", boxShadow:"0 24px 64px rgba(0,0,0,.2)" }}>
          {title && (
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0.875rem 1.25rem", borderBottom:"1px solid #e4e4e7", position:"sticky", top:0, background:"white", zIndex:1 }}>
              <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"#18181b" }}>{title}</h3>
              <button onClick={onClose} style={{ width:28, height:28, borderRadius:6, border:"none", background:"#f4f4f5", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", color:"#71717a" }}>
                <X style={{ width:13, height:13 }}/>
              </button>
            </div>
          )}
          <div style={{ padding:"1.25rem" }}>{children}</div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function StatusBadge({ status }) {
  const map = {
    pending:    "badge-warn",
    paid:       "badge-success",
    refunded:   "badge-gray",
    cancelled:  "badge-danger",
    delivered:  "badge-success",
    needs_action: "badge-warn",
    new:        "badge-blue",
    contacted:  "badge-violet",
    qualified:  "badge-success",
    won:        "badge-success",
    lost:       "badge-danger",
  };
  return <span className={`badge ${map[status]||"badge-gray"}`} style={{ textTransform:"capitalize" }}>{status?.replace("_"," ")}</span>;
}
