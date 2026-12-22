import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Code2, Mail, Lock } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Login() {
  const [form, setForm] = useState({ email:"", password:"" });
  const { login, loading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (isAuthenticated) navigate("/", { replace:true }); }, [isAuthenticated]);

  const submit = async (e) => {
    e.preventDefault();
    const r = await login(form.email, form.password);
    if (r.success) navigate("/", { replace:true });
  };

  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(135deg,#fafafa 0%,#f5f3ff 100%)", display:"flex", alignItems:"center", justifyContent:"center", padding:"2rem 1rem" }}>
      <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} style={{ width:"100%", maxWidth:380 }}>
        <div className="card" style={{ padding:"2rem 2.25rem" }}>
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10, marginBottom:"1.75rem" }}>
            <div style={{ width:48, height:48, borderRadius:12, background:"linear-gradient(135deg,#8b5cf6,#7c3aed)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Code2 style={{ width:22, height:22, color:"white" }}/>
            </div>
            <div style={{ textAlign:"center" }}>
              <h1 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.4rem", color:"#0a0a0a" }}>BuildHub Admin</h1>
              <p style={{ fontSize:"0.825rem", color:"#71717a", marginTop:2 }}>Sign in to manage your platform</p>
            </div>
          </div>

          <form onSubmit={submit} style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <div>
              <label className="label">Email</label>
              <div style={{ position:"relative" }}>
                <Mail style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", width:14, height:14, color:"#a1a1aa", pointerEvents:"none" }}/>
                <input required type="email" className="input" style={{ paddingLeft:36 }}
                  value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="admin@email.com"/>
              </div>
            </div>
            <div>
              <label className="label">Password</label>
              <div style={{ position:"relative" }}>
                <Lock style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", width:14, height:14, color:"#a1a1aa", pointerEvents:"none" }}/>
                <input required type="password" className="input" style={{ paddingLeft:36 }} placeholder="••••••••"
                  value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))}/>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary" style={{ width:"100%", justifyContent:"center", marginTop:6, minHeight:42 }}>
              {loading ? <span style={{ width:16, height:16, border:"2px solid rgba(255,255,255,.3)", borderTopColor:"white", borderRadius:"50%", display:"inline-block" }} className="spin"/> : "Sign In"}
            </button>
          </form>

          <p style={{ fontSize:"0.7rem", color:"#a1a1aa", textAlign:"center", marginTop:"1.25rem", paddingTop:"1rem", borderTop:"1px solid #e4e4e7" }}>
            This panel is restricted to BuildHub admins.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
