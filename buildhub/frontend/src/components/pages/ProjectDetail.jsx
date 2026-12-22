import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Check, MessageCircle, ExternalLink, Github, Play, X, Copy, Loader2, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import { projectAPI, orderAPI, settingsAPI } from "../../services/api.js";
import { useSettings } from "../../context/SettingsContext.jsx";
import { PageLoader, Modal, Button } from "../ui/index.jsx";

const TIER_DATA = [
  { key:"codeOnly",    name:"Code Only",         color:"#3f3f46", bg:"#f4f4f5", features:["Full source code","Documentation PDF","Live demo link","Setup guide"] },
  { key:"codeAndCall", name:"Code + 1hr Call",   color:"#7c3aed", bg:"#f5f3ff", features:["Everything in Code Only","1-on-1 Zoom walkthrough","Live demo with explanation","Q&A session"], popular:true },
  { key:"mentorship",  name:"Full Mentorship",   color:"#059669", bg:"#ecfdf5", features:["Everything above","Customization help","WhatsApp chat support (2 weeks)","Viva preparation","Mock viva on Zoom"] },
  { key:"customBuild", name:"Custom Build",      color:"#d97706", bg:"#fffbeb", features:["Project built for YOUR topic","Custom features per your need","2 revision rounds","Full mentorship included","Submission-ready"] },
];

export default function ProjectDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [selectedTier, setSelectedTier] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    projectAPI.detail(slug)
      .then(({ data }) => setProject(data.project))
      .catch(() => navigate("/students"))
      .finally(() => setLoading(false));
  }, [slug, navigate]);

  if (loading)  return <PageLoader/>;
  if (!project) return null;

  const allImages = [project.thumbnail, ...(project.images || [])].filter(Boolean);

  return (
    <div style={{ overflowX:"hidden" }}>
      {/* Breadcrumb */}
      <div style={{ padding:"1.25rem 1rem 0" }}>
        <div style={{ maxWidth:1200, margin:"0 auto", fontSize:"0.8rem", color:"#71717a", display:"flex", alignItems:"center", gap:6 }}>
          <Link to="/students" style={{ color:"#71717a", textDecoration:"none", display:"flex", alignItems:"center", gap:4 }}>
            <ArrowLeft style={{ width:13, height:13 }}/>Students
          </Link>
          <ChevronRight style={{ width:12, height:12 }}/>
          <span style={{ color:"#0a0a0a", fontWeight:500 }}>{project.title}</span>
        </div>
      </div>

      {/* Top section — gallery + summary */}
      <section style={{ padding:"1.5rem 1rem" }}>
        <div style={{ maxWidth:1200, margin:"0 auto", display:"grid", gridTemplateColumns:"1fr", gap:"2rem" }} className="detail-grid">
          {/* Gallery */}
          <div>
            <div className="card" style={{ overflow:"hidden", marginBottom:14, padding:0 }}>
              <div style={{ aspectRatio:"16/10", background:"#f4f4f5" }}>
                <img src={allImages[activeImg]} alt={project.title} style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
              </div>
            </div>
            {allImages.length > 1 && (
              <div className="no-scrollbar" style={{ display:"flex", gap:8, overflowX:"auto" }}>
                {allImages.map((img, i) => (
                  <button key={i} onClick={()=>setActiveImg(i)}
                    style={{ flexShrink:0, width:84, height:60, borderRadius:8, overflow:"hidden", border: activeImg===i ? "2px solid #7c3aed" : "1.5px solid #e4e4e7", background:"#f4f4f5", cursor:"pointer", padding:0 }}>
                    <img src={img} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                  </button>
                ))}
              </div>
            )}
            {project.demoVideoUrl && (
              <a href={project.demoVideoUrl} target="_blank" rel="noopener noreferrer" className="btn-outline" style={{ width:"100%", marginTop:12, justifyContent:"center" }}>
                <Play style={{ width:14, height:14 }}/>Watch Demo Video
              </a>
            )}
          </div>

          {/* Summary */}
          <div>
            <div style={{ display:"flex", gap:6, marginBottom:10, flexWrap:"wrap" }}>
              <span className="badge badge-violet" style={{ textTransform:"uppercase", letterSpacing:"0.05em", fontSize:"0.65rem" }}>{project.category}</span>
              {project.isFeatured && <span className="badge badge-amber" style={{ fontSize:"0.65rem" }}>⭐ Featured</span>}
            </div>
            <h1 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"clamp(1.5rem,3.5vw,2rem)", color:"#0a0a0a", marginBottom:10, lineHeight:1.2 }}>{project.title}</h1>
            <p style={{ fontSize:"1rem", color:"#52525b", lineHeight:1.7, marginBottom:18 }}>{project.shortDesc}</p>

            {project.techStack?.length > 0 && (
              <div style={{ marginBottom:18 }}>
                <p style={{ fontSize:"0.7rem", color:"#71717a", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:8, fontWeight:600 }}>Tech Stack</p>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {project.techStack.map(t => (
                    <span key={t} style={{ fontSize:"0.75rem", padding:"4px 10px", borderRadius:6, background:"#f4f4f5", color:"#3f3f46", fontFamily:"'JetBrains Mono',monospace" }}>{t}</span>
                  ))}
                </div>
              </div>
            )}

            {(project.liveDemoUrl || project.githubUrl) && (
              <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:20 }}>
                {project.liveDemoUrl && (
                  <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="btn-outline" style={{ minHeight:38, padding:"0 1rem", fontSize:"0.825rem" }}>
                    <ExternalLink style={{ width:13, height:13 }}/>Live Demo
                  </a>
                )}
                {project.githubUrl && (
                  <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-outline" style={{ minHeight:38, padding:"0 1rem", fontSize:"0.825rem" }}>
                    <Github style={{ width:13, height:13 }}/>Preview Repo
                  </a>
                )}
              </div>
            )}

            <div style={{ background:"#f5f3ff", border:"1px solid #ddd6fe", borderRadius:12, padding:"1rem 1.25rem" }}>
              <p style={{ fontSize:"0.7rem", color:"#5b21b6", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:4, fontWeight:600 }}>Starting at</p>
              <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"2rem", fontWeight:700, color:"#5b21b6" }}>
                ₹{project.pricing?.codeOnly?.toLocaleString("en-IN")}
              </p>
              <p style={{ fontSize:"0.8rem", color:"#7c3aed", marginTop:2 }}>Pick a tier below to get started</p>
            </div>
          </div>
        </div>
      </section>

      {/* What you get */}
      {project.features?.length > 0 && (
        <section style={{ padding:"3rem 1rem", background:"#fafafa" }}>
          <div style={{ maxWidth:1100, margin:"0 auto" }}>
            <p className="section-tag">What you get</p>
            <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.5rem", color:"#0a0a0a", marginBottom:"1.5rem" }}>Everything included in this project</h2>
            <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:10 }} className="feat-grid">
              {project.features.map((f, i) => (
                <motion.div key={i} initial={{ opacity:0, x:-10 }} whileInView={{ opacity:1, x:0 }} viewport={{ once:true }} transition={{ delay:i*.04 }}
                  style={{ display:"flex", alignItems:"flex-start", gap:10, padding:"0.75rem 1rem", background:"white", borderRadius:8, border:"1px solid #e4e4e7" }}>
                  <Check style={{ width:14, height:14, color:"#10b981", flexShrink:0, marginTop:3 }}/>
                  <span style={{ fontSize:"0.875rem", color:"#3f3f46", lineHeight:1.55 }}>{f}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Long description */}
      {project.longDesc && (
        <section style={{ padding:"3rem 1rem" }}>
          <div style={{ maxWidth:780, margin:"0 auto" }}>
            <p className="section-tag">About this project</p>
            <p style={{ fontSize:"1rem", color:"#3f3f46", lineHeight:1.85 }}>{project.longDesc}</p>
          </div>
        </section>
      )}

      {/* Pricing tiers — main CTA */}
      <section id="tiers" style={{ padding:"3rem 1rem", background:"#fafafa" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:"2rem" }}>
            <p className="section-tag">Choose your tier</p>
            <h2 style={{ fontSize:"clamp(1.6rem,4vw,2.25rem)", color:"#0a0a0a" }}>Pick what you need</h2>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem" }} className="tier-detail-grid">
            {TIER_DATA.map(tier => {
              const price = project.pricing?.[tier.key] || 0;
              return (
                <motion.div key={tier.key} initial={{ opacity:0, y:18 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}
                  className="card" style={{ padding:"1.5rem 1.5rem 1.75rem", border: tier.popular ? `2px solid ${tier.color}` : "1px solid #e4e4e7", position:"relative", display:"flex", flexDirection:"column" }}>
                  {tier.popular && <span style={{ position:"absolute", top:-10, right:14, background:tier.color, color:"white", fontSize:"0.65rem", padding:"3px 9px", borderRadius:9999, fontWeight:600, letterSpacing:"0.05em" }}>POPULAR</span>}
                  <span style={{ display:"inline-block", padding:"3px 10px", borderRadius:6, background:tier.bg, color:tier.color, fontSize:"0.7rem", fontWeight:600, marginBottom:14, alignSelf:"flex-start" }}>{tier.name}</span>
                  <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.85rem", fontWeight:700, color:"#0a0a0a", marginBottom:"0.875rem" }}>₹{price.toLocaleString("en-IN")}</p>
                  <ul style={{ listStyle:"none", padding:0, margin:"0 0 16px", display:"flex", flexDirection:"column", gap:8, flex:1 }}>
                    {tier.features.map(f => (
                      <li key={f} style={{ display:"flex", alignItems:"flex-start", gap:8, fontSize:"0.825rem", color:"#3f3f46" }}>
                        <Check style={{ width:14, height:14, color:tier.color, flexShrink:0, marginTop:2 }}/>{f}
                      </li>
                    ))}
                  </ul>
                  <button onClick={() => { setSelectedTier(tier.key); setCheckoutOpen(true); }}
                    className="btn-primary" style={{ width:"100%", justifyContent:"center", background: tier.popular ? tier.color : "#0a0a0a", boxShadow:"none" }}>
                    Get this tier <ChevronRight style={{ width:14, height:14 }}/>
                  </button>
                </motion.div>
              );
            })}
          </div>

          <div style={{ textAlign:"center", marginTop:"2rem" }}>
            <p style={{ fontSize:"0.875rem", color:"#71717a", marginBottom:10 }}>Have questions before buying?</p>
            <a href={`https://wa.me/91${settings.whatsappNumber}?text=${encodeURIComponent(`Hi! I'm interested in ${project.title}. Can we talk?`)}`} target="_blank" rel="noopener noreferrer" className="btn-wa">
              <MessageCircle style={{ width:14, height:14 }}/>Ask on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Checkout modal */}
      <AnimatePresence>
        {checkoutOpen && selectedTier && (
          <CheckoutModal
            project={project}
            tierKey={selectedTier}
            onClose={() => setCheckoutOpen(false)}
            settings={settings}
          />
        )}
      </AnimatePresence>

      <style>{`
        @media(min-width:768px){
          .detail-grid{grid-template-columns:1.2fr 1fr!important}
          .feat-grid{grid-template-columns:repeat(2,1fr)!important}
          .tier-detail-grid{grid-template-columns:repeat(2,1fr)!important}
        }
        @media(min-width:1024px){
          .tier-detail-grid{grid-template-columns:repeat(4,1fr)!important}
        }
      `}</style>
    </div>
  );
}

/* ── CHECKOUT MODAL ─────────────────────────────────────── */
function CheckoutModal({ project, tierKey, onClose, settings }) {
  const tier = TIER_DATA.find(t => t.key === tierKey);
  const price = project.pricing?.[tierKey] || 0;

  // Step 1: details   Step 2: payment   Step 3: confirmed
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [form, setForm] = useState({
    fullName:"", email:"", phone:"", college:"", notes:"",
  });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.phone) {
      toast.error("Name, email, and phone are required"); return;
    }
    setSubmitting(true);
    try {
      const { data } = await orderAPI.create({
        projectId: project._id,
        tier: tierKey,
        ...form,
      });
      setOrder(data.order);
      setPayment(data.payment);
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || "Order creation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const upiUrl = payment ? `upi://pay?pa=${payment.upiId}&pn=${encodeURIComponent(payment.upiName)}&am=${price}&tn=${encodeURIComponent(`${project.title} ${order.orderNumber}`)}` : "";
  const qrApi  = payment ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiUrl)}` : "";

  const whatsappMsg = order ? encodeURIComponent(`Hi! I just placed order ${order.orderNumber} for ${project.title} (${tier.name}, ₹${price}). I've made the UPI payment. Please confirm.`) : "";

  return (
    <Modal title={step === 1 ? "Your details" : step === 2 ? "Pay via UPI" : "Order placed!"} onClose={onClose} width={520}>
      {step === 1 && (
        <form onSubmit={submit} style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {/* Order summary */}
          <div style={{ background:"#f5f3ff", border:"1px solid #ddd6fe", borderRadius:10, padding:"0.875rem 1rem", marginBottom:6 }}>
            <p style={{ fontSize:"0.7rem", color:"#5b21b6", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:4, fontWeight:600 }}>Order Summary</p>
            <p style={{ fontSize:"0.95rem", fontWeight:600, color:"#0a0a0a" }}>{project.title}</p>
            <p style={{ fontSize:"0.8rem", color:"#52525b", marginTop:2 }}>{tier.name}</p>
            <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.5rem", fontWeight:700, color:"#5b21b6", marginTop:8 }}>₹{price.toLocaleString("en-IN")}</p>
          </div>

          <div>
            <label className="label">Your Name *</label>
            <input required className="input" value={form.fullName} onChange={e=>setForm(f=>({...f,fullName:e.target.value}))} placeholder="Priya Sharma"/>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            <div>
              <label className="label">Email *</label>
              <input required type="email" className="input" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="you@email.com"/>
            </div>
            <div>
              <label className="label">Phone *</label>
              <input required type="tel" className="input" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="9876543210"/>
            </div>
          </div>
          <div>
            <label className="label">College / Year (optional)</label>
            <input className="input" value={form.college} onChange={e=>setForm(f=>({...f,college:e.target.value}))} placeholder="IIT Patna, Final Year"/>
          </div>
          <div>
            <label className="label">Anything specific you want? (optional)</label>
            <textarea className="input" rows={3} style={{ resize:"vertical" }} value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Specific topic, viva date, particular features..."/>
          </div>

          <Button type="submit" loading={submitting} className="" style={{ width:"100%", justifyContent:"center", marginTop:6 }}>
            Continue to Payment
          </Button>
          <p style={{ fontSize:"0.7rem", color:"#a1a1aa", textAlign:"center", marginTop:4 }}>
            By continuing you agree to receive your project files at the email above.
          </p>
        </form>
      )}

      {step === 2 && order && payment && (
        <div>
          {/* Order info */}
          <div style={{ background:"#f5f3ff", borderRadius:10, padding:"0.75rem 1rem", marginBottom:14, border:"1px solid #ddd6fe" }}>
            <p style={{ fontSize:"0.7rem", color:"#5b21b6", textTransform:"uppercase", letterSpacing:"0.08em", fontWeight:600 }}>Order #{order.orderNumber}</p>
            <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.5rem", fontWeight:700, color:"#0a0a0a", marginTop:2 }}>₹{price.toLocaleString("en-IN")}</p>
          </div>

          {/* QR + UPI */}
          <div style={{ textAlign:"center", marginBottom:16 }}>
            <div style={{ display:"inline-block", padding:14, background:"white", border:"2px solid #7c3aed", borderRadius:14 }}>
              <img src={qrApi} alt="UPI QR" style={{ width:200, height:200, display:"block" }}/>
            </div>
            <p style={{ fontSize:"0.8rem", color:"#52525b", marginTop:10 }}>Scan to pay using any UPI app</p>
          </div>

          <div style={{ background:"#fafafa", borderRadius:10, padding:"0.875rem 1rem", marginBottom:14 }}>
            <p style={{ fontSize:"0.7rem", color:"#71717a", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6, fontWeight:600 }}>Or pay manually to</p>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:10 }}>
              <div style={{ minWidth:0, flex:1 }}>
                <p style={{ fontSize:"0.95rem", fontFamily:"'JetBrains Mono',monospace", fontWeight:600, color:"#0a0a0a", overflow:"hidden", textOverflow:"ellipsis" }}>{payment.upiId}</p>
                <p style={{ fontSize:"0.75rem", color:"#71717a", marginTop:2 }}>{payment.upiName}</p>
              </div>
              <button onClick={()=>{ navigator.clipboard.writeText(payment.upiId); toast.success("UPI ID copied"); }}
                className="btn-outline" style={{ minHeight:34, padding:"0 0.75rem", fontSize:"0.75rem" }}>
                <Copy style={{ width:11, height:11 }}/>Copy
              </button>
            </div>
          </div>

          <div style={{ background:"#fffbeb", border:"1px solid #fde68a", borderRadius:10, padding:"0.75rem 1rem", marginBottom:14 }}>
            <p style={{ fontSize:"0.8rem", color:"#78350f", lineHeight:1.55 }}>
              <strong>Important:</strong> After paying, send the screenshot on WhatsApp so I can confirm and deliver immediately. ⏱ Usually within 30 minutes.
            </p>
          </div>

          <a href={`https://wa.me/91${payment.whatsappNumber}?text=${whatsappMsg}`} target="_blank" rel="noopener noreferrer"
            className="btn-wa" style={{ width:"100%", justifyContent:"center" }}
            onClick={()=>setTimeout(()=>setStep(3), 800)}>
            <MessageCircle style={{ width:14, height:14 }}/>Send Payment Screenshot
          </a>

          <p style={{ fontSize:"0.7rem", color:"#a1a1aa", textAlign:"center", marginTop:12 }}>
            Save Order #{order.orderNumber} for reference
          </p>
        </div>
      )}

      {step === 3 && order && (
        <div style={{ textAlign:"center", padding:"1rem 0" }}>
          <div style={{ width:64, height:64, borderRadius:"50%", background:"#d1fae5", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
            <Check style={{ width:30, height:30, color:"#059669" }}/>
          </div>
          <h3 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.4rem", color:"#0a0a0a", marginBottom:8 }}>Order placed!</h3>
          <p style={{ fontSize:"0.9rem", color:"#52525b", lineHeight:1.65, marginBottom:16, maxWidth:380, margin:"0 auto 16px" }}>
            Your order <strong style={{ color:"#7c3aed", fontFamily:"'JetBrains Mono',monospace" }}>{order.orderNumber}</strong> is registered.
            Once I confirm your payment on WhatsApp, you'll receive an email with the GitHub repo, documentation, and Zoom booking link.
          </p>

          <div style={{ background:"#f5f3ff", borderRadius:10, padding:"0.875rem 1rem", marginBottom:16, textAlign:"left" }}>
            <p style={{ fontSize:"0.75rem", color:"#5b21b6", marginBottom:6, fontWeight:600 }}>What's next:</p>
            <ol style={{ paddingLeft:18, margin:0, fontSize:"0.825rem", color:"#3f3f46", lineHeight:1.7 }}>
              <li>I confirm your payment on WhatsApp</li>
              <li>Email arrives with GitHub access + docs + Zoom link</li>
              <li>Schedule your call (if your tier includes it)</li>
            </ol>
          </div>

          <button onClick={onClose} className="btn-primary" style={{ width:"100%", justifyContent:"center" }}>Got it!</button>
        </div>
      )}
    </Modal>
  );
}
