import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Code2, MessageCircle, Check, GraduationCap, Zap, Users, Award, Search } from "lucide-react";
import { projectAPI } from "../../services/api.js";
import { useSettings } from "../../context/SettingsContext.jsx";
import { SkeletonCard, EmptyState } from "../ui/index.jsx";

const CATS = ["all","mern","fullstack","design","ai"];

const HOW_IT_WORKS = [
  { step:"01", title:"Browse & buy",        desc:"Pick a project, choose your tier (₹499 to ₹4999), pay via UPI" },
  { step:"02", title:"Get instant access",  desc:"Within 30 minutes you receive GitHub repo + documentation by email" },
  { step:"03", title:"Schedule your call",  desc:"Book a 1-on-1 Zoom session with me to walk through the code" },
  { step:"04", title:"Submit with confidence",desc:"Use it for your final project, learn the code, ace your viva" },
];

const FAQS = [
  { q:"Is this code I can submit for my final-year project?",
    a:"Yes. These are real production projects that I built and deployed. They're far more advanced than what most students submit. You get full source code, documentation, and walkthrough — perfect for understanding and customizing." },
  { q:"What if I don't understand the code?",
    a:"That's exactly why I include the 1-on-1 call (in ₹999+ tiers). I'll walk you through the entire codebase, answer any questions, and even help you customize it. The Mentorship tier (₹1999) includes ongoing chat support too." },
  { q:"How fast is delivery?",
    a:"After payment confirmation on WhatsApp, you'll get GitHub access + docs PDF + Zoom booking link by email within 30 minutes during the day, max 12 hours overnight." },
  { q:"Can I customize the project?",
    a:"Yes. You own the code after purchase. Customize, rebrand, add features. The Custom Build tier (₹4999) gets you a project built specifically for your topic." },
  { q:"What if I have issues during my viva?",
    a:"Mentorship tier students get viva prep — I'll help you understand the architecture, prepare common questions, and even do a mock viva on Zoom." },
  { q:"Refund policy?",
    a:"If you don't receive your code within 24 hours, full refund — no questions asked. Once code is delivered, no refunds since the digital product can't be taken back." },
];

export default function Students() {
  const { settings } = useSettings();
  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [cat,      setCat]      = useState("all");
  const [search,   setSearch]   = useState("");

  useEffect(() => {
    projectAPI.list({ type: "sellable" })
      .then(({ data }) => setProjects(data.projects || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = projects.filter(p =>
    (cat === "all" || p.category === cat) &&
    (!search.trim() || p.title.toLowerCase().includes(search.toLowerCase()) || p.techStack?.some(t => t.toLowerCase().includes(search.toLowerCase())))
  );

  return (
    <div style={{ overflowX:"hidden" }}>
      {/* Hero */}
      <section className="mesh-bg" style={{ padding:"4rem 1rem 3rem" }}>
        <div style={{ maxWidth:900, margin:"0 auto", textAlign:"center" }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"6px 14px", background:"#f5f3ff", border:"1px solid #ddd6fe", borderRadius:9999, marginBottom:"1.25rem" }}>
            <GraduationCap style={{ width:14, height:14, color:"#7c3aed" }}/>
            <span style={{ fontSize:"0.78rem", color:"#5b21b6", fontWeight:500 }}>For College Students</span>
          </div>
          <h1 style={{ fontSize:"clamp(2rem,6vw,3.25rem)", color:"#0a0a0a", lineHeight:1.1, marginBottom:"1rem" }}>
            Final-year projects built by a<br/><span style={{ color:"#7c3aed" }}>working developer</span>
          </h1>
          <p style={{ fontSize:"1rem", color:"#52525b", lineHeight:1.7, maxWidth:560, margin:"0 auto 1.5rem" }}>
            Real production code, full documentation, and 1-on-1 guidance. Stand out at your viva — submit code that actually works.
          </p>
          <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
            <a href="#projects" className="btn-primary">Browse Projects <ArrowRight style={{ width:14, height:14 }}/></a>
            <a href={`https://wa.me/91${settings.whatsappNumber}?text=${encodeURIComponent("Hi! I'm a student and I want to know about your projects.")}`} target="_blank" rel="noopener noreferrer" className="btn-wa">
              <MessageCircle style={{ width:14, height:14 }}/>Ask on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" style={{ padding:"4rem 1rem", background:"#fafafa" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2.5rem" }}>
            <p className="section-tag">How it works</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"#0a0a0a" }}>4 simple steps</h2>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem" }} className="how-grid">
            {HOW_IT_WORKS.map(({ step, title, desc }, i) => (
              <motion.div key={step} initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*.08 }}
                className="card" style={{ padding:"1.5rem 1.5rem 1.75rem" }}>
                <p style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"0.7rem", color:"#7c3aed", marginBottom:8, fontWeight:600 }}>{step}</p>
                <h3 style={{ fontSize:"1.05rem", color:"#0a0a0a", marginBottom:6 }}>{title}</h3>
                <p style={{ fontSize:"0.85rem", color:"#52525b", lineHeight:1.65 }}>{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing tiers reference */}
      <section id="pricing" style={{ padding:"4rem 1rem" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2.5rem" }}>
            <p className="section-tag">Pricing</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"#0a0a0a" }}>Pick what you need</h2>
            <p style={{ fontSize:"0.95rem", color:"#52525b", marginTop:8, maxWidth:520, margin:"8px auto 0" }}>Same project, different levels of guidance. Choose based on how much help you want.</p>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem" }} className="tiers-grid">
            {[
              { name:"Code Only",         price:499,  features:["Full source code","Documentation PDF","Live demo link","Setup guide"], color:"#3f3f46", bg:"#f4f4f5" },
              { name:"Code + 1hr Call",   price:999,  features:["Everything in Code Only","1-on-1 Zoom walkthrough","Live demo with explanation","Q&A session"], color:"#7c3aed", bg:"#f5f3ff", popular:true },
              { name:"Full Mentorship",   price:1999, features:["Everything above","Customization help","WhatsApp chat support (2 weeks)","Viva preparation","Mock viva on Zoom"], color:"#059669", bg:"#ecfdf5" },
              { name:"Custom Build",      price:4999, features:["Project built for YOUR topic","Custom features per your need","2 revision rounds","Full mentorship included","Submission-ready"], color:"#d97706", bg:"#fffbeb" },
            ].map(({ name, price, features, color, bg, popular }, i) => (
              <motion.div key={name} initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*.08 }}
                className="card" style={{ padding:"1.5rem 1.5rem 1.75rem", border: popular ? `2px solid ${color}` : "1px solid #e4e4e7", position:"relative", display:"flex", flexDirection:"column" }}>
                {popular && <span style={{ position:"absolute", top:-10, right:14, background:color, color:"white", fontSize:"0.65rem", padding:"3px 9px", borderRadius:9999, fontWeight:600, letterSpacing:"0.05em" }}>POPULAR</span>}
                <span style={{ display:"inline-block", padding:"3px 10px", borderRadius:6, background:bg, color, fontSize:"0.7rem", fontWeight:600, marginBottom:14, alignSelf:"flex-start" }}>{name}</span>
                <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"2rem", fontWeight:700, color:"#0a0a0a", marginBottom:"1rem" }}>
                  ₹{price.toLocaleString("en-IN")}
                  <span style={{ fontSize:"0.7rem", color:"#71717a", fontWeight:400, marginLeft:6 }}>onwards</span>
                </p>
                <ul style={{ listStyle:"none", padding:0, margin:"0 0 14px", display:"flex", flexDirection:"column", gap:8, flex:1 }}>
                  {features.map(f => (
                    <li key={f} style={{ display:"flex", alignItems:"flex-start", gap:8, fontSize:"0.825rem", color:"#3f3f46" }}>
                      <Check style={{ width:14, height:14, color, flexShrink:0, marginTop:2 }}/>{f}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
          <p style={{ textAlign:"center", fontSize:"0.8rem", color:"#71717a", marginTop:18 }}>
            Final price varies per project. See exact pricing on each project page.
          </p>
        </div>
      </section>

      {/* Projects grid */}
      <section id="projects" style={{ padding:"4rem 1rem", background:"#fafafa", minHeight:"50vh" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2rem" }}>
            <p className="section-tag">Available now</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"#0a0a0a" }}>Browse all projects</h2>
          </div>

          {/* Search */}
          <div style={{ position:"relative", maxWidth:480, margin:"0 auto 1.25rem" }}>
            <Search style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", width:14, height:14, color:"#a1a1aa", pointerEvents:"none" }}/>
            <input className="input" style={{ paddingLeft:38 }} placeholder="Search by name or technology..." value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>

          {/* Categories */}
          <div className="no-scrollbar" style={{ display:"flex", gap:8, overflowX:"auto", justifyContent:"center", marginBottom:"1.75rem", padding:"0 1rem" }}>
            {CATS.map(c => (
              <button key={c} onClick={()=>setCat(c)}
                style={{ flexShrink:0, padding:"0 1rem", height:34, borderRadius:9999, fontSize:"0.78rem", fontWeight:500, cursor:"pointer", border:"1px solid", borderColor: cat===c?"#7c3aed":"#e4e4e7", background: cat===c?"#7c3aed":"white", color: cat===c?"white":"#52525b", textTransform:"capitalize" }}>
                {c === "all" ? "All Projects" : c}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1.25rem" }} className="proj-grid">
              {Array(3).fill(0).map((_, i) => <SkeletonCard key={i}/>)}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState title="No projects match" message="Try a different category or search term." action={
              <button onClick={()=>{ setCat("all"); setSearch(""); }} className="btn-primary">Clear filters</button>
            }/>
          ) : (
            <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1.25rem" }} className="proj-grid">
              {filtered.map((p, i) => (
                <motion.div key={p._id} initial={{ opacity:0, y:18 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*.05 }}>
                  <Link to={`/students/${p.slug}`} className="card" style={{ display:"flex", flexDirection:"column", overflow:"hidden", textDecoration:"none", color:"inherit", height:"100%" }}>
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
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" style={{ padding:"4rem 1rem" }}>
        <div style={{ maxWidth:780, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2.5rem" }}>
            <p className="section-tag">FAQs</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"#0a0a0a" }}>Common questions</h2>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {FAQS.map((f, i) => (
              <motion.details key={f.q} initial={{ opacity:0, y:14 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*.04 }}
                className="card" style={{ padding:"1rem 1.25rem", cursor:"pointer" }}>
                <summary style={{ fontSize:"0.95rem", fontWeight:600, color:"#0a0a0a", listStyle:"none", display:"flex", justifyContent:"space-between", gap:10, alignItems:"center" }}>
                  {f.q}
                  <span style={{ fontSize:"1.4rem", color:"#a1a1aa", fontWeight:400 }}>+</span>
                </summary>
                <p style={{ fontSize:"0.875rem", color:"#52525b", lineHeight:1.7, marginTop:10 }}>{f.a}</p>
              </motion.details>
            ))}
          </div>
        </div>
      </section>

      <style>{`@media(min-width:640px){.how-grid{grid-template-columns:repeat(2,1fr)!important}.tiers-grid{grid-template-columns:repeat(2,1fr)!important}.proj-grid{grid-template-columns:repeat(2,1fr)!important;gap:1.5rem!important}}@media(min-width:1024px){.how-grid{grid-template-columns:repeat(4,1fr)!important}.tiers-grid{grid-template-columns:repeat(4,1fr)!important}.proj-grid{grid-template-columns:repeat(3,1fr)!important}}`}</style>
    </div>
  );
}
