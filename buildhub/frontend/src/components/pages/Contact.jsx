import { useState } from "react";
import { motion } from "framer-motion";
import { MessageCircle, Mail, Instagram, MapPin, ArrowRight, Send, Linkedin } from "lucide-react";
import { leadAPI } from "../../services/api.js";
import { useSettings } from "../../context/SettingsContext.jsx";
import { Button } from "../ui/index.jsx";
import toast from "react-hot-toast";

export default function Contact() {
  const { settings } = useSettings();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ fullName:"", email:"", phone:"", message:"", audience:"business" });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.message) { toast.error("Please fill all required fields"); return; }
    setSubmitting(true);
    try {
      await leadAPI.create({ ...form, source:"website" });
      toast.success("Message sent! I'll get back to you within 24 hours.");
      setForm({ fullName:"", email:"", phone:"", message:"", audience:"business" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    } finally { setSubmitting(false); }
  };

  const channels = [
    { Icon:MessageCircle, label:"WhatsApp",  value:`+91 ${settings.whatsappNumber}`,  href:`https://wa.me/91${settings.whatsappNumber}`, color:"#10b981", bg:"#ecfdf5", note:"Fastest response" },
    { Icon:Mail,          label:"Email",     value: settings.supportEmail,             href:`mailto:${settings.supportEmail}`,           color:"#3b82f6", bg:"#dbeafe", note:"Within 24 hours" },
    { Icon:Instagram,     label:"Instagram", value:`@${settings.instagramHandle}`,    href:`https://instagram.com/${settings.instagramHandle}`, color:"#ec4899", bg:"#fce7f3", note:"Follow for updates" },
  ];

  return (
    <div style={{ overflowX:"hidden" }}>
      <section className="mesh-bg" style={{ padding:"4rem 1rem 3rem" }}>
        <div style={{ maxWidth:780, margin:"0 auto", textAlign:"center" }}>
          <p className="section-tag">Get in touch</p>
          <h1 style={{ fontSize:"clamp(2rem,5vw,3rem)", color:"#0a0a0a", lineHeight:1.1, marginBottom:"1rem" }}>
            Let's talk about your <span style={{ color:"#7c3aed" }}>project</span>
          </h1>
          <p style={{ fontSize:"1rem", color:"#52525b", lineHeight:1.7, maxWidth:560, margin:"0 auto" }}>
            Whether you're a student or a business owner — pick the channel you prefer. I respond fast, especially on WhatsApp.
          </p>
        </div>
      </section>

      {/* Channels */}
      <section style={{ padding:"3rem 1rem 1rem" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1rem" }} className="ch-grid">
            {channels.map(({ Icon, label, value, href, color, bg, note }, i) => (
              <motion.a key={label} href={href} target="_blank" rel="noopener noreferrer"
                initial={{ opacity:0, y:18 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*.06 }}
                className="card" style={{ padding:"1.5rem 1.5rem 1.75rem", textDecoration:"none", display:"flex", flexDirection:"column", color:"inherit" }}>
                <div style={{ width:42, height:42, borderRadius:11, background:bg, display:"flex", alignItems:"center", justifyContent:"center", marginBottom:14 }}>
                  <Icon style={{ width:20, height:20, color }}/>
                </div>
                <p style={{ fontSize:"0.7rem", color:"#71717a", textTransform:"uppercase", letterSpacing:"0.08em", fontWeight:600, marginBottom:4 }}>{label}</p>
                <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1rem", color:"#0a0a0a", fontWeight:600, marginBottom:6, wordBreak:"break-all" }}>{value}</p>
                <p style={{ fontSize:"0.75rem", color, fontWeight:500 }}>{note}</p>
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* Form */}
      <section style={{ padding:"3rem 1rem 5rem" }}>
        <div style={{ maxWidth:680, margin:"0 auto" }}>
          <form onSubmit={submit} className="card" style={{ padding:"2rem 2rem 2.25rem" }}>
            <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.4rem", color:"#0a0a0a", marginBottom:8 }}>Send a message</h2>
            <p style={{ fontSize:"0.875rem", color:"#71717a", marginBottom:18 }}>I read every message personally. Expect a response within 24 hours.</p>

            {/* Audience toggle */}
            <div style={{ display:"flex", gap:6, padding:4, background:"#f4f4f5", borderRadius:10, marginBottom:18 }}>
              {[
                { v:"student",  label:"I'm a student" },
                { v:"business", label:"I run a business" },
              ].map(o => (
                <button key={o.v} type="button" onClick={()=>setForm(f=>({...f,audience:o.v}))}
                  style={{ flex:1, padding:"8px 12px", borderRadius:8, border:"none", fontSize:"0.825rem", fontWeight:500, cursor:"pointer", background: form.audience===o.v ? "white" : "transparent", color: form.audience===o.v ? "#7c3aed" : "#71717a", boxShadow: form.audience===o.v ? "0 1px 3px rgba(0,0,0,.06)" : "none", transition:"all .15s" }}>
                  {o.label}
                </button>
              ))}
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }} className="contact-grid">
              <div>
                <label className="label">Your Name *</label>
                <input required className="input" value={form.fullName} onChange={e=>setForm(f=>({...f,fullName:e.target.value}))} placeholder="Your name"/>
              </div>
              <div>
                <label className="label">Email *</label>
                <input required type="email" className="input" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="you@email.com"/>
              </div>
            </div>
            <div style={{ marginBottom:12 }}>
              <label className="label">Phone / WhatsApp</label>
              <input type="tel" className="input" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="9876543210"/>
            </div>
            <div style={{ marginBottom:18 }}>
              <label className="label">Message *</label>
              <textarea required className="input" rows={5} style={{ resize:"vertical" }} value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))} placeholder="Tell me what you're looking for..."/>
            </div>
            <Button type="submit" loading={submitting} className="" style={{ width:"100%", justifyContent:"center" }}>
              <Send style={{ width:14, height:14 }}/>Send Message
            </Button>
          </form>
        </div>
      </section>

      <style>{`@media(min-width:768px){.ch-grid{grid-template-columns:repeat(3,1fr)!important;gap:1.5rem!important}}@media(max-width:639px){.contact-grid{grid-template-columns:1fr!important}}`}</style>
    </div>
  );
}
