import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, GraduationCap, Building2, Code2, Zap, Users, Check, Star, MessageCircle, ExternalLink, Sparkles } from "lucide-react";
import { projectAPI } from "../../services/api.js";
import { useSettings } from "../../context/SettingsContext.jsx";
import { SkeletonCard } from "../ui/index.jsx";

const fade = (d=0) => ({ initial:{opacity:0,y:24}, whileInView:{opacity:1,y:0}, viewport:{once:true,margin:"-60px"}, transition:{duration:.6,delay:d} });

const STATS = [
  { value:"3+",   label:"Live deployments" },
  { value:"100%", label:"Real production code" },
  { value:"24h",  label:"Response time" },
];

export default function Home() {
  const { settings } = useSettings();
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    projectAPI.list({ featured: "true", limit: 6 })
      .then(({ data }) => setFeatured(data.projects || []))
      .finally(() => setLoading(false));
  }, []);

  const sellable = featured.filter(p => p.type === "sellable");
  const portfolio = featured.filter(p => p.type === "portfolio");

  return (
    <div style={{ overflowX:"hidden" }}>
      {/* ── HERO ────────────────────────────────────────── */}
      <section className="mesh-bg" style={{ position:"relative", padding:"5rem 1rem 4rem" }}>
        <div style={{ maxWidth:1100, margin:"0 auto", textAlign:"center" }}>
          <motion.div initial={{ opacity:0, y:14 }} animate={{ opacity:1, y:0 }} transition={{ duration:.5 }}
            style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"6px 14px", background:"#f5f3ff", border:"1px solid #ddd6fe", borderRadius:9999, marginBottom:"1.5rem" }}>
            <Sparkles style={{ width:13, height:13, color:"#7c3aed" }}/>
            <span style={{ fontSize:"0.78rem", color:"#5b21b6", fontWeight:500 }}>Production code from real working projects</span>
          </motion.div>

          <motion.h1 initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} transition={{ duration:.7, delay:.1 }}
            style={{ fontSize:"clamp(2.25rem,7vw,4rem)", color:"#0a0a0a", lineHeight:1.05, marginBottom:"1.25rem" }}>
            {settings.heroHeadline?.split(".").map((part, i, arr) => (
              <span key={i}>{part}{i < arr.length - 1 && (i === 1 ? <span style={{ color:"#7c3aed" }}>.</span> : ".")}</span>
            ))}
          </motion.h1>

          <motion.p initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:.7, delay:.2 }}
            style={{ fontSize:"1.05rem", color:"#52525b", lineHeight:1.7, marginBottom:"2.25rem", maxWidth:600, margin:"0 auto 2.25rem" }}>
            {settings.heroSubtext}
          </motion.p>

          {/* Audience split CTAs */}
          <motion.div initial={{ opacity:0, y:14 }} animate={{ opacity:1, y:0 }} transition={{ duration:.6, delay:.3 }}
            style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem", maxWidth:760, margin:"0 auto" }} className="cta-split">
            <Link to="/students" className="card" style={{ padding:"1.5rem 1.75rem", textDecoration:"none", display:"flex", flexDirection:"column", alignItems:"flex-start", gap:8, textAlign:"left", border:"1.5px solid #ddd6fe" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
                <div style={{ width:38, height:38, borderRadius:10, background:"linear-gradient(135deg,#a78bfa,#7c3aed)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <GraduationCap style={{ width:18, height:18, color:"white" }}/>
                </div>
                <span style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.1rem", color:"#0a0a0a", fontWeight:700 }}>I'm a Student</span>
              </div>
              <p style={{ fontSize:"0.875rem", color:"#52525b", lineHeight:1.55 }}>Get production-ready MERN projects with full source code, documentation, and 1-on-1 mentorship from a working developer.</p>
              <span style={{ display:"inline-flex", alignItems:"center", gap:5, color:"#7c3aed", fontSize:"0.8rem", fontWeight:600, marginTop:6 }}>
                Browse projects <ArrowRight style={{ width:13, height:13 }}/>
              </span>
            </Link>

            <Link to="/services" className="card" style={{ padding:"1.5rem 1.75rem", textDecoration:"none", display:"flex", flexDirection:"column", alignItems:"flex-start", gap:8, textAlign:"left", border:"1.5px solid #d1fae5" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
                <div style={{ width:38, height:38, borderRadius:10, background:"linear-gradient(135deg,#34d399,#059669)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <Building2 style={{ width:18, height:18, color:"white" }}/>
                </div>
                <span style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.1rem", color:"#0a0a0a", fontWeight:700 }}>I run a Business</span>
              </div>
              <p style={{ fontSize:"0.875rem", color:"#52525b", lineHeight:1.55 }}>Get a custom website, e-commerce store, or admin dashboard built for your business — with payments, CRM, and admin panel included.</p>
              <span style={{ display:"inline-flex", alignItems:"center", gap:5, color:"#059669", fontSize:"0.8rem", fontWeight:600, marginTop:6 }}>
                See our work <ArrowRight style={{ width:13, height:13 }}/>
              </span>
            </Link>
          </motion.div>

          {/* Stats */}
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:.7, delay:.45 }}
            style={{ display:"flex", gap:"3rem", justifyContent:"center", marginTop:"3rem", flexWrap:"wrap" }}>
            {STATS.map(({ value, label }) => (
              <div key={label} style={{ textAlign:"center" }}>
                <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.75rem", fontWeight:700, color:"#7c3aed" }}>{value}</p>
                <p style={{ fontSize:"0.75rem", color:"#71717a", marginTop:2 }}>{label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── WHAT MAKES US DIFFERENT ────────────────────── */}
      <section style={{ padding:"4rem 1rem", background:"#fafafa" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <motion.div {...fade(0)} style={{ textAlign:"center", marginBottom:"2.5rem" }}>
            <p className="section-tag">Why BuildHub</p>
            <h2 style={{ fontSize:"clamp(1.75rem,4vw,2.5rem)", color:"#0a0a0a", marginBottom:"0.75rem" }}>Different from every other "project shop"</h2>
            <p style={{ fontSize:"0.95rem", color:"#52525b", maxWidth:520, margin:"0 auto" }}>Most platforms sell recycled CRUD apps. BuildHub sells real production code that's currently running and serving real customers.</p>
          </motion.div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem" }} className="diff-grid">
            {[
              { Icon:Code2, title:"Production-ready code", desc:"Every project here is deployed and currently running. Not toy code — real businesses use it.", color:"#7c3aed", bg:"#f5f3ff" },
              { Icon:Zap,   title:"Fast delivery",         desc:"Get your project files within 30 minutes of payment. No waiting, no back-and-forth.", color:"#f59e0b", bg:"#fffbeb" },
              { Icon:Users, title:"1-on-1 mentorship",     desc:"Most plans include a personal call. Ask anything — code, deployment, viva preparation.", color:"#059669", bg:"#ecfdf5" },
            ].map(({ Icon, title, desc, color, bg }, i) => (
              <motion.div key={title} {...fade(i*.1)} className="card" style={{ padding:"1.75rem 1.5rem" }}>
                <div style={{ width:42, height:42, borderRadius:11, background:bg, display:"flex", alignItems:"center", justifyContent:"center", marginBottom:14 }}>
                  <Icon style={{ width:20, height:20, color }}/>
                </div>
                <h3 style={{ fontSize:"1.1rem", color:"#0a0a0a", marginBottom:6 }}>{title}</h3>
                <p style={{ fontSize:"0.875rem", color:"#52525b", lineHeight:1.65 }}>{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
        <style>{`@media(min-width:768px){.cta-split{grid-template-columns:1fr 1fr!important}.diff-grid{grid-template-columns:repeat(3,1fr)!important}}`}</style>
      </section>

      {/* ── FEATURED STUDENT PROJECTS ────────────────── */}
      {(loading || sellable.length > 0) && (
        <section style={{ padding:"4rem 1rem" }}>
          <div style={{ maxWidth:1200, margin:"0 auto" }}>
            <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", flexWrap:"wrap", gap:14, marginBottom:"2rem" }}>
              <div>
                <p className="section-tag">For Students</p>
                <h2 style={{ fontSize:"clamp(1.5rem,3.5vw,2rem)", color:"#0a0a0a" }}>Featured Projects</h2>
              </div>
              <Link to="/students" style={{ display:"flex", alignItems:"center", gap:5, color:"#7c3aed", fontSize:"0.875rem", fontWeight:600, textDecoration:"none" }}>
                View all <ArrowRight style={{ width:14, height:14 }}/>
              </Link>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1.25rem" }} className="proj-grid">
              {loading
                ? Array(3).fill(0).map((_, i) => <SkeletonCard key={i}/>)
                : sellable.slice(0,3).map((p, i) => (
                    <motion.div key={p._id} {...fade(i*.08)}>
                      <ProjectCard project={p}/>
                    </motion.div>
                  ))
              }
            </div>
          </div>
        </section>
      )}

      {/* ── BUSINESS PORTFOLIO ──────────────────────── */}
      {portfolio.length > 0 && (
        <section style={{ padding:"4rem 1rem", background:"linear-gradient(135deg,#0f0a1f,#1a1033)" }}>
          <div style={{ maxWidth:1200, margin:"0 auto" }}>
            <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", flexWrap:"wrap", gap:14, marginBottom:"2rem" }}>
              <div>
                <p className="section-tag" style={{ color:"#a78bfa" }}>Our Work</p>
                <h2 style={{ fontSize:"clamp(1.5rem,3.5vw,2rem)", color:"white" }}>Real businesses, real results</h2>
              </div>
              <Link to="/services" style={{ display:"flex", alignItems:"center", gap:5, color:"#a78bfa", fontSize:"0.875rem", fontWeight:600, textDecoration:"none" }}>
                See all work <ArrowRight style={{ width:14, height:14 }}/>
              </Link>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1.25rem" }} className="port-grid">
              {portfolio.slice(0,3).map((p, i) => (
                <motion.div key={p._id} {...fade(i*.08)}>
                  <PortfolioCard project={p}/>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FOUNDER ──────────────────────────────────── */}
      <section style={{ padding:"4rem 1rem", background:"#fafafa" }}>
        <div style={{ maxWidth:880, margin:"0 auto" }}>
          <div className="card" style={{ padding:"2rem 2.25rem", display:"grid", gridTemplateColumns:"1fr", gap:"1.5rem", alignItems:"center" }} className="founder-grid">
            {settings.founderPhotoUrl && (
              <div style={{ display:"flex", justifyContent:"center" }}>
                <div style={{ width:140, height:140, borderRadius:"50%", overflow:"hidden", background:"#f5f3ff", border:"3px solid #ddd6fe" }}>
                  <img src={settings.founderPhotoUrl} alt={settings.founderName} style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                </div>
              </div>
            )}
            <div>
              <p className="section-tag">Built by</p>
              <h3 style={{ fontSize:"1.5rem", color:"#0a0a0a", marginBottom:4 }}>{settings.founderName}</h3>
              <p style={{ fontSize:"0.85rem", color:"#7c3aed", fontWeight:500, marginBottom:14 }}>{settings.founderRole}</p>
              <p style={{ fontSize:"0.9rem", color:"#52525b", lineHeight:1.7, marginBottom:14 }}>{settings.founderBio}</p>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                <a href={`https://wa.me/91${settings.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="btn-wa" style={{ minHeight:38, padding:"0 1rem", fontSize:"0.825rem" }}>
                  <MessageCircle style={{ width:14, height:14 }}/>WhatsApp
                </a>
                <Link to="/contact" className="btn-outline" style={{ minHeight:38, padding:"0 1rem", fontSize:"0.825rem" }}>Contact me</Link>
              </div>
            </div>
          </div>
        </div>
        <style>{`
          @media(min-width:768px){
            .proj-grid,.port-grid{grid-template-columns:repeat(3,1fr)!important;gap:1.5rem!important}
            .founder-grid{grid-template-columns:160px 1fr!important;gap:2rem!important}
          }
        `}</style>
      </section>

      {/* ── FINAL CTA ─────────────────────────────── */}
      <section style={{ background:"linear-gradient(135deg,#7c3aed,#5b21b6)", padding:"4rem 1rem", textAlign:"center" }}>
        <div style={{ maxWidth:640, margin:"0 auto" }}>
          <motion.h2 {...fade(0)} style={{ fontSize:"clamp(1.75rem,5vw,2.5rem)", color:"white", marginBottom:"0.75rem" }}>Ready to build something real?</motion.h2>
          <motion.p {...fade(.1)} style={{ color:"rgba(255,255,255,.85)", fontSize:"1rem", marginBottom:"2rem", lineHeight:1.6 }}>
            Whether you need a project for college or a website for your business — let's talk.
          </motion.p>
          <motion.div {...fade(.2)} style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
            <Link to="/students" style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"0 1.5rem", minHeight:46, borderRadius:10, background:"white", color:"#7c3aed", fontSize:"0.9rem", fontWeight:600, textDecoration:"none" }}>
              For Students <ArrowRight style={{ width:14, height:14 }}/>
            </Link>
            <Link to="/services" style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"0 1.5rem", minHeight:46, borderRadius:10, background:"transparent", color:"white", fontSize:"0.9rem", fontWeight:600, border:"1.5px solid rgba(255,255,255,.4)", textDecoration:"none" }}>
              For Businesses <ArrowRight style={{ width:14, height:14 }}/>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

/* ── Card components ─────────────────────────────── */
function ProjectCard({ project: p }) {
  return (
    <Link to={`/students/${p.slug}`} className="card" style={{ display:"flex", flexDirection:"column", overflow:"hidden", textDecoration:"none", color:"inherit" }}>
      <div className="img-zoom" style={{ aspectRatio:"16/10", background:"#f4f4f5", overflow:"hidden" }}>
        <img src={p.thumbnail} alt={p.title} style={{ width:"100%", height:"100%", objectFit:"cover" }} loading="lazy"/>
      </div>
      <div style={{ padding:"1.25rem", flex:1, display:"flex", flexDirection:"column" }}>
        <div style={{ display:"flex", gap:6, marginBottom:8, flexWrap:"wrap" }}>
          <span className="badge badge-violet" style={{ textTransform:"uppercase", letterSpacing:"0.05em", fontSize:"0.65rem" }}>{p.category}</span>
          {p.isFeatured && <span className="badge badge-amber" style={{ fontSize:"0.65rem" }}>⭐ Featured</span>}
        </div>
        <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"#0a0a0a", marginBottom:6, lineHeight:1.3 }}>{p.title}</h3>
        <p style={{ fontSize:"0.825rem", color:"#52525b", lineHeight:1.55, marginBottom:14, overflow:"hidden", textOverflow:"ellipsis", display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical" }}>{p.shortDesc}</p>
        <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginBottom:14 }}>
          {p.techStack?.slice(0,4).map(t => (
            <span key={t} style={{ fontSize:"0.65rem", padding:"3px 8px", borderRadius:4, background:"#f4f4f5", color:"#52525b", fontFamily:"'JetBrains Mono',monospace" }}>{t}</span>
          ))}
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:"auto", paddingTop:12, borderTop:"1px solid #f4f4f5" }}>
          <div>
            <p style={{ fontSize:"0.65rem", color:"#71717a", textTransform:"uppercase", letterSpacing:"0.05em" }}>Starts at</p>
            <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.25rem", fontWeight:700, color:"#7c3aed" }}>₹{p.pricing?.codeOnly?.toLocaleString("en-IN") || "—"}</p>
          </div>
          <span style={{ display:"inline-flex", alignItems:"center", gap:4, color:"#7c3aed", fontSize:"0.8rem", fontWeight:600 }}>
            View tiers <ArrowRight style={{ width:13, height:13 }}/>
          </span>
        </div>
      </div>
    </Link>
  );
}

function PortfolioCard({ project: p }) {
  return (
    <div className="card" style={{ display:"flex", flexDirection:"column", overflow:"hidden", background:"rgba(255,255,255,.05)", border:"1px solid rgba(255,255,255,.1)", color:"white" }}>
      <div className="img-zoom" style={{ aspectRatio:"16/10", background:"rgba(255,255,255,.05)", overflow:"hidden" }}>
        <img src={p.thumbnail} alt={p.title} style={{ width:"100%", height:"100%", objectFit:"cover" }} loading="lazy"/>
      </div>
      <div style={{ padding:"1.25rem" }}>
        <p style={{ fontSize:"0.7rem", color:"#a78bfa", marginBottom:6, fontFamily:"'JetBrains Mono',monospace", textTransform:"uppercase", letterSpacing:"0.08em" }}>{p.industry}</p>
        <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.05rem", color:"white", marginBottom:6, lineHeight:1.3 }}>{p.title}</h3>
        <p style={{ fontSize:"0.825rem", color:"rgba(255,255,255,.6)", lineHeight:1.55, marginBottom:12 }}>{p.shortDesc}</p>
        {p.liveDemoUrl && (
          <a href={p.liveDemoUrl} target="_blank" rel="noopener noreferrer"
            style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:"0.8rem", color:"#86efac", fontWeight:600, textDecoration:"none" }}>
            View live <ExternalLink style={{ width:12, height:12 }}/>
          </a>
        )}
      </div>
    </div>
  );
}
