import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Check, MessageCircle, Globe, ShoppingBag, Smartphone, Users, Layers, Zap, ExternalLink } from "lucide-react";
import { projectAPI, leadAPI } from "../../services/api.js";
import { useSettings } from "../../context/SettingsContext.jsx";
import { SkeletonCard, Button } from "../ui/index.jsx";
import toast from "react-hot-toast";

const SERVICES = [
  { Icon:ShoppingBag, title:"E-commerce Stores",     desc:"Complete shopping platforms with payments, admin panel, and live order tracking", price:"₹15,000 onwards" },
  { Icon:Building2,   title:"Business Websites",      desc:"Custom-designed websites that convert visitors into customers", price:"₹8,000 onwards" },
  { Icon:Layers,      title:"Admin Dashboards",       desc:"Internal tools and admin panels with role-based access and analytics", price:"₹12,000 onwards" },
  { Icon:Globe,       title:"SaaS Platforms",         desc:"Multi-tenant SaaS products with billing, user management, and integrations", price:"₹35,000 onwards" },
  { Icon:Users,       title:"CRM & Booking Systems",  desc:"Customer management, appointment booking, and automated follow-ups", price:"₹15,000 onwards" },
  { Icon:Smartphone,  title:"Mobile-Responsive Sites",desc:"Every site is mobile-first, fast on slow networks, and works offline", price:"Included" },
];

const PROCESS = [
  { step:"01", title:"Free consultation",  desc:"30-min call to understand your business and what you actually need" },
  { step:"02", title:"Quote & timeline",    desc:"Clear proposal with fixed price, deliverables, and milestones" },
  { step:"03", title:"Build & launch",      desc:"Iterative builds with weekly demos. Live before deadline" },
  { step:"04", title:"Ongoing support",     desc:"30 days of free fixes, then optional maintenance for ₹1500/mo" },
];

export default function Services() {
  const { settings } = useSettings();
  const [portfolio, setPortfolio] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName:"", email:"", phone:"", company:"", projectType:"",
    budget:"", timeline:"", message:"",
  });

  useEffect(() => {
    projectAPI.list({ type:"portfolio" })
      .then(({ data }) => setPortfolio(data.projects || []))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName || !form.email) { toast.error("Name and email required"); return; }
    setSubmitting(true);
    try {
      await leadAPI.create({ ...form, audience:"business", source:"website" });
      toast.success("Got it! I'll get back to you within 24 hours.");
      setForm({ fullName:"", email:"", phone:"", company:"", projectType:"", budget:"", timeline:"", message:"" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    } finally { setSubmitting(false); }
  };

  return (
    <div style={{ overflowX:"hidden" }}>
      {/* Hero */}
      <section className="mesh-bg" style={{ padding:"4rem 1rem 3rem" }}>
        <div style={{ maxWidth:900, margin:"0 auto", textAlign:"center" }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"6px 14px", background:"#ecfdf5", border:"1px solid #a7f3d0", borderRadius:9999, marginBottom:"1.25rem" }}>
            <Building2 style={{ width:14, height:14, color:"#059669" }}/>
            <span style={{ fontSize:"0.78rem", color:"#065f46", fontWeight:500 }}>For Businesses</span>
          </div>
          <h1 style={{ fontSize:"clamp(2rem,6vw,3.25rem)", color:"#0a0a0a", lineHeight:1.1, marginBottom:"1rem" }}>
            Custom websites that <br/><span style={{ color:"#059669" }}>actually drive sales</span>
          </h1>
          <p style={{ fontSize:"1rem", color:"#52525b", lineHeight:1.7, maxWidth:560, margin:"0 auto 1.5rem" }}>
            From local shops to SaaS platforms — get a website that's fast, mobile-perfect, and built to grow your business. Real code, real results.
          </p>
          <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
            <a href="#contact-form" className="btn-accent">Get a Free Quote <ArrowRight style={{ width:14, height:14 }}/></a>
            <a href="#portfolio" className="btn-outline">See Our Work</a>
          </div>
        </div>
      </section>

      {/* Services grid */}
      <section style={{ padding:"4rem 1rem", background:"#fafafa" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2.5rem" }}>
            <p className="section-tag">What we build</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"#0a0a0a" }}>Six things, done well</h2>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem" }} className="serv-grid">
            {SERVICES.map(({ Icon, title, desc, price }, i) => (
              <motion.div key={title} initial={{ opacity:0, y:18 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*.06 }}
                className="card" style={{ padding:"1.5rem 1.5rem 1.75rem" }}>
                <div style={{ width:42, height:42, borderRadius:11, background:"#ecfdf5", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:14 }}>
                  <Icon style={{ width:20, height:20, color:"#059669" }}/>
                </div>
                <h3 style={{ fontSize:"1.05rem", color:"#0a0a0a", marginBottom:6 }}>{title}</h3>
                <p style={{ fontSize:"0.85rem", color:"#52525b", lineHeight:1.65, marginBottom:14 }}>{desc}</p>
                <p style={{ fontSize:"0.8rem", color:"#059669", fontWeight:600, fontFamily:"'JetBrains Mono',monospace" }}>{price}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Portfolio */}
      <section id="portfolio" style={{ padding:"4rem 1rem", background:"linear-gradient(135deg,#0f0a1f,#1a1033)" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2.5rem" }}>
            <p className="section-tag" style={{ color:"#a78bfa" }}>Our Work</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"white" }}>Real businesses, real results</h2>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1.25rem" }} className="port-grid">
            {loading
              ? Array(2).fill(0).map((_, i) => <SkeletonCard key={i}/>)
              : portfolio.map((p, i) => (
                <motion.div key={p._id} initial={{ opacity:0, y:18 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*.08 }}
                  className="card" style={{ display:"flex", flexDirection:"column", overflow:"hidden", background:"rgba(255,255,255,.05)", border:"1px solid rgba(255,255,255,.1)", color:"white" }}>
                  <div className="img-zoom" style={{ aspectRatio:"16/10", background:"rgba(255,255,255,.05)", overflow:"hidden" }}>
                    <img src={p.thumbnail} alt={p.title} style={{ width:"100%", height:"100%", objectFit:"cover" }} loading="lazy"/>
                  </div>
                  <div style={{ padding:"1.5rem" }}>
                    <p style={{ fontSize:"0.7rem", color:"#a78bfa", marginBottom:6, fontFamily:"'JetBrains Mono',monospace", textTransform:"uppercase", letterSpacing:"0.08em" }}>
                      {p.industry} {p.builtIn && `• ${p.builtIn}`}
                    </p>
                    <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.15rem", color:"white", marginBottom:8, lineHeight:1.3 }}>{p.title}</h3>
                    <p style={{ fontSize:"0.875rem", color:"rgba(255,255,255,.65)", lineHeight:1.65, marginBottom:14 }}>{p.shortDesc}</p>
                    {p.techStack?.length > 0 && (
                      <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginBottom:14 }}>
                        {p.techStack.slice(0,5).map(t => (
                          <span key={t} style={{ fontSize:"0.65rem", padding:"3px 8px", borderRadius:4, background:"rgba(255,255,255,.08)", color:"rgba(255,255,255,.7)", fontFamily:"'JetBrains Mono',monospace" }}>{t}</span>
                        ))}
                      </div>
                    )}
                    {p.testimonial && (
                      <p style={{ fontSize:"0.825rem", color:"rgba(255,255,255,.55)", fontStyle:"italic", lineHeight:1.6, paddingLeft:12, borderLeft:"2px solid #a78bfa", marginBottom:14 }}>
                        "{p.testimonial}" {p.clientName && <span style={{ color:"rgba(255,255,255,.4)", fontStyle:"normal" }}>— {p.clientName}</span>}
                      </p>
                    )}
                    {p.liveDemoUrl && (
                      <a href={p.liveDemoUrl} target="_blank" rel="noopener noreferrer"
                        style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:"0.825rem", color:"#86efac", fontWeight:600, textDecoration:"none" }}>
                        Visit live site <ExternalLink style={{ width:13, height:13 }}/>
                      </a>
                    )}
                  </div>
                </motion.div>
              ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section style={{ padding:"4rem 1rem", background:"#fafafa" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2.5rem" }}>
            <p className="section-tag">How we work</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"#0a0a0a" }}>Simple, transparent process</h2>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem" }} className="proc-grid">
            {PROCESS.map(({ step, title, desc }, i) => (
              <motion.div key={step} initial={{ opacity:0, y:16 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*.06 }}
                className="card" style={{ padding:"1.5rem 1.5rem 1.75rem" }}>
                <p style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"0.7rem", color:"#059669", marginBottom:8, fontWeight:600 }}>{step}</p>
                <h3 style={{ fontSize:"1rem", color:"#0a0a0a", marginBottom:6 }}>{title}</h3>
                <p style={{ fontSize:"0.825rem", color:"#52525b", lineHeight:1.65 }}>{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact form */}
      <section id="contact-form" style={{ padding:"4rem 1rem" }}>
        <div style={{ maxWidth:760, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2.25rem" }}>
            <p className="section-tag">Let's talk</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"#0a0a0a", marginBottom:8 }}>Get a free quote</h2>
            <p style={{ fontSize:"0.95rem", color:"#52525b" }}>Tell me about your business — I'll respond within 24 hours.</p>
          </div>

          <form onSubmit={submit} className="card" style={{ padding:"1.75rem" }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }} className="form-grid">
              <div>
                <label className="label">Your Name *</label>
                <input required className="input" value={form.fullName} onChange={e=>setForm(f=>({...f,fullName:e.target.value}))} placeholder="Rahul Kumar"/>
              </div>
              <div>
                <label className="label">Company / Business</label>
                <input className="input" value={form.company} onChange={e=>setForm(f=>({...f,company:e.target.value}))} placeholder="Your business name"/>
              </div>
              <div>
                <label className="label">Email *</label>
                <input required type="email" className="input" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="you@business.com"/>
              </div>
              <div>
                <label className="label">Phone / WhatsApp</label>
                <input type="tel" className="input" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="9876543210"/>
              </div>
              <div>
                <label className="label">Project Type</label>
                <select className="input" value={form.projectType} onChange={e=>setForm(f=>({...f,projectType:e.target.value}))}>
                  <option value="">Select...</option>
                  <option>E-commerce Store</option>
                  <option>Business Website</option>
                  <option>Admin Dashboard</option>
                  <option>SaaS Platform</option>
                  <option>CRM / Booking System</option>
                  <option>Other / Not sure</option>
                </select>
              </div>
              <div>
                <label className="label">Budget Range</label>
                <select className="input" value={form.budget} onChange={e=>setForm(f=>({...f,budget:e.target.value}))}>
                  <option value="">Select...</option>
                  <option>Under ₹10,000</option>
                  <option>₹10,000 – ₹25,000</option>
                  <option>₹25,000 – ₹50,000</option>
                  <option>₹50,000+</option>
                  <option>Not sure yet</option>
                </select>
              </div>
            </div>
            <div style={{ marginBottom:14 }}>
              <label className="label">Timeline</label>
              <select className="input" value={form.timeline} onChange={e=>setForm(f=>({...f,timeline:e.target.value}))}>
                <option value="">When do you need it?</option>
                <option>ASAP / Within 2 weeks</option>
                <option>Within 1 month</option>
                <option>1-3 months</option>
                <option>Flexible</option>
              </select>
            </div>
            <div style={{ marginBottom:18 }}>
              <label className="label">Tell me about your project</label>
              <textarea className="input" rows={4} style={{ resize:"vertical" }} value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))} placeholder="What's the business? What do you want the website to do? Any examples you like?"/>
            </div>
            <Button type="submit" variant="accent" loading={submitting} className="" style={{ width:"100%", justifyContent:"center" }}>
              Send Inquiry <ArrowRight style={{ width:14, height:14 }}/>
            </Button>
            <p style={{ fontSize:"0.75rem", color:"#a1a1aa", textAlign:"center", marginTop:12 }}>
              Or WhatsApp directly: <a href={`https://wa.me/91${settings.whatsappNumber}`} target="_blank" rel="noopener noreferrer" style={{ color:"#059669", fontWeight:500 }}>+91 {settings.whatsappNumber}</a>
            </p>
          </form>
        </div>
      </section>

      <style>{`
        @media(min-width:768px){.serv-grid{grid-template-columns:repeat(3,1fr)!important;gap:1.5rem!important}.port-grid{grid-template-columns:repeat(2,1fr)!important;gap:1.5rem!important}.proc-grid{grid-template-columns:repeat(4,1fr)!important}}
        @media(max-width:639px){.form-grid{grid-template-columns:1fr!important}}
      `}</style>
    </div>
  );
}
