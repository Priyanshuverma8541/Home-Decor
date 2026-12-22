import { motion, AnimatePresence } from "framer-motion";
import { Loader2, X, Code2 } from "lucide-react";

export function PageLoader() {
  return (
    <div style={{ minHeight:"60vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14 }}>
      <div style={{ width:36, height:36, border:"3px solid #e4e4e7", borderTopColor:"#7c3aed", borderRadius:"50%" }} className="spin"/>
      <p style={{ fontSize:11, fontFamily:"'JetBrains Mono',monospace", color:"#71717a", textTransform:"uppercase", letterSpacing:"0.15em" }}>Loading…</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card" style={{ overflow:"hidden" }}>
      <div className="skeleton" style={{ aspectRatio:"16/10", width:"100%", borderRadius:0 }}/>
      <div style={{ padding:"1.25rem" }}>
        <div className="skeleton" style={{ height:14, width:"75%", marginBottom:10, borderRadius:6 }}/>
        <div className="skeleton" style={{ height:12, width:"50%", marginBottom:18, borderRadius:6 }}/>
        <div className="skeleton" style={{ height:38, width:"100%", borderRadius:9 }}/>
      </div>
    </div>
  );
}

export function EmptyState({ title, message, action, icon: Icon = Code2 }) {
  return (
    <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }}
      style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"4rem 1rem", textAlign:"center" }}>
      <Icon style={{ width:48, height:48, color:"#a1a1aa", marginBottom:16 }}/>
      <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.4rem", color:"#27272a", marginBottom:8 }}>{title}</h3>
      {message && <p style={{ fontSize:"0.875rem", color:"#71717a", marginBottom:20, maxWidth:340 }}>{message}</p>}
      {action}
    </motion.div>
  );
}

export function Button({ children, variant="primary", loading=false, disabled, onClick, type="button", className="", style={}, as: As }) {
  const cls = { primary:"btn-primary", accent:"btn-accent", outline:"btn-outline", wa:"btn-wa", ghost:"btn-ghost" };
  const Component = As || "button";
  const props = { type, disabled: disabled||loading, onClick, className: `${cls[variant]||"btn-primary"} ${className}`, style };
  return (
    <Component {...props}>
      {loading && <Loader2 style={{ width:15, height:15, flexShrink:0 }} className="spin"/>}
      {children}
    </Component>
  );
}

export function Modal({ title, onClose, children, width = 480 }) {
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
        style={{ position:"fixed", inset:0, background:"rgba(15,10,31,.7)", backdropFilter:"blur(6px)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:"1rem" }}
        onClick={onClose}>
        <motion.div initial={{ opacity:0, scale:.96, y:14 }} animate={{ opacity:1, scale:1, y:0 }} exit={{ opacity:0, scale:.96, y:14 }}
          onClick={e => e.stopPropagation()}
          style={{ background:"white", borderRadius:"1rem", width:"100%", maxWidth:width, maxHeight:"90vh", overflow:"auto", boxShadow:"0 24px 64px rgba(15,10,31,.3)" }}>
          {title && (
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"1rem 1.5rem", borderBottom:"1px solid #e4e4e7", position:"sticky", top:0, background:"white", zIndex:1 }}>
              <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.1rem", fontWeight:700, color:"#0a0a0a" }}>{title}</h3>
              <button onClick={onClose} style={{ width:30, height:30, borderRadius:8, border:"none", background:"#f4f4f5", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", color:"#71717a" }}>
                <X style={{ width:14, height:14 }}/>
              </button>
            </div>
          )}
          <div style={{ padding:"1.5rem" }}>{children}</div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function Section({ tag, title, subtitle, children, dark = false }) {
  return (
    <section style={{ padding:"4rem 1rem", background: dark ? "#0f0a1f" : "transparent" }}>
      <div style={{ maxWidth:1200, margin:"0 auto" }}>
        {(tag || title) && (
          <div style={{ textAlign:"center", marginBottom:"2.5rem" }}>
            {tag && <p className="section-tag" style={{ color: dark ? "#a78bfa" : undefined }}>{tag}</p>}
            {title && <h2 style={{ fontSize:"clamp(1.75rem,4vw,2.5rem)", color: dark ? "white" : "#0a0a0a", marginBottom:"0.75rem" }}>{title}</h2>}
            {subtitle && <p style={{ fontSize:"1rem", color: dark ? "rgba(255,255,255,.65)" : "#52525b", maxWidth:560, margin:"0 auto" }}>{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
