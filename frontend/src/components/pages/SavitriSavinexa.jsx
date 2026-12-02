import { useEffect, useState } from "react";
import { ArrowRight, BriefcaseBusiness, CheckCircle2, MapPin, RefreshCw, Send, Sparkles, Users } from "lucide-react";
import savinexaAPI from "../../services/savinexaApi.js";
import "./LivingPages.css";

const teamPhoto = "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1700&q=84";

export default function SavitriSavinexa() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(() => new URLSearchParams(window.location.search).get("role") || "");
  const [form, setForm] = useState({ name: "", email: "", phone: "", organization: "", profileUrl: "", message: "" });
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true; setLoading(true); setError("");
    savinexaAPI.getJobs().then(({ data }) => { if (active) setJobs(data.jobs || []); }).catch((err) => { if (active) setError(err.response?.data?.message || "Current opportunities could not be loaded."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  useEffect(() => { const oldTitle = document.title; document.title = "Careers · Savitri Livings × Savinexa"; return () => { document.title = oldTitle; }; }, []);

  useEffect(() => {
    const role = new URLSearchParams(window.location.search).get("role");
    if (!role) return undefined;
    setSelectedJob(role.slice(0, 140));
    const timer = window.setTimeout(() => document.getElementById("sl-savinexa-application")?.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
    return () => window.clearTimeout(timer);
  }, []);

  const apply = (jobTitle = "General opportunity") => { setSelectedJob(jobTitle); setNotice(""); setSubmitError(""); document.getElementById("sl-savinexa-application")?.scrollIntoView({ behavior: "smooth", block: "center" }); };
  const submit = async (event) => {
    event.preventDefault(); setSending(true); setNotice(""); setSubmitError("");
    const profile = form.profileUrl.trim() ? `\n\nLinkedIn or portfolio: ${form.profileUrl.trim()}` : "";
    const message = `${selectedJob ? `Role of interest: ${selectedJob}\n\n` : ""}${form.message.trim() || "I would like to be considered for opportunities with Savitri Livings × Savinexa."}${profile}`;
    try {
      await savinexaAPI.createEnquiry({ name: form.name, email: form.email, phone: form.phone, organization: form.organization, need: selectedJob, message, source: "savitri-livings-x-savinexa" });
      setNotice("Your interest has been shared with the Savitri Livings × Savinexa team.");
      setForm({ name: "", email: "", phone: "", organization: "", profileUrl: "", message: "" }); setSelectedJob("");
    } catch (err) { setSubmitError(err.response?.data?.message || "We couldn’t submit your interest. Please try again."); }
    finally { setSending(false); }
  };

  return <main className="sl-savinexa-page">
    <section className="sl-savinexa-hero"><img src={teamPhoto} alt="Team collaborating around a table" fetchPriority="high"/><div className="sl-savinexa-hero-shade"/><div className="sl-savinexa-hero-copy"><span className="sl-savinexa-kicker"><Sparkles size={14}/> SAVITRI LIVINGS × SAVINEXA</span><h1>Good work starts<br/><em>with good people.</em></h1><p>Discover published opportunities and share your interest in joining the Savitri Livings ecosystem.</p><button type="button" onClick={() => document.getElementById("sl-savinexa-jobs")?.scrollIntoView({ behavior: "smooth" })}>Explore opportunities <ArrowRight size={15}/></button></div></section>

    <section className="sl-savinexa-intro"><div><span className="sl-savinexa-kicker sl-savinexa-dark-kicker">A CONNECTED TEAM</span><h2>Build what’s next with us.</h2><p>Savitri Livings × Savinexa brings people and opportunities together across the work published by our team. Open roles below are loaded from the existing Savinexa careers system.</p></div><div className="sl-savinexa-intro-points"><span><BriefcaseBusiness size={18}/> Published roles from Savinexa</span><span><Users size={18}/> Interest reviewed by the existing team</span><span><MapPin size={18}/> Location shown on each opportunity</span></div></section>

    <section className="sl-savinexa-jobs" id="sl-savinexa-jobs"><div className="sl-savinexa-section-head"><div><span className="sl-savinexa-kicker sl-savinexa-dark-kicker">CAREERS & OPPORTUNITIES</span><h2>Find your next opportunity.</h2><p>Only currently published Savinexa roles appear here.</p></div><button className="sl-savinexa-refresh" type="button" onClick={() => setReloadKey((key) => key + 1)} disabled={loading}><RefreshCw size={14}/> Refresh roles</button></div>
      {loading ? <div className="sl-savinexa-job-grid">{[0,1].map((item) => <div className="sl-savinexa-job-skeleton" key={item}/>)}</div> : error ? <div className="sl-savinexa-job-state" role="alert"><p>{error}</p><button type="button" onClick={() => setReloadKey((key) => key + 1)}>Try again</button></div> : jobs.length ? <div className="sl-savinexa-job-grid">{jobs.map((job) => <article className="sl-savinexa-job-card" key={job._id}><div className="sl-savinexa-job-top"><span><BriefcaseBusiness size={17}/></span><small>OPEN OPPORTUNITY</small></div><h3>{job.title}</h3><div className="sl-savinexa-job-meta">{[job.department, job.location, job.employmentType].filter(Boolean).map((item) => <span key={item}>{item}</span>)}</div><p>{job.description}</p>{job.requirements && <details><summary>View requirements</summary><p>{job.requirements}</p></details>}<button type="button" onClick={() => apply(job.title)}>Apply for this role <ArrowRight size={15}/></button></article>)}</div> : <div className="sl-savinexa-job-state"><span><Users size={20}/></span><h3>No published roles right now</h3><p>There are no active openings at the moment. You can still share your profile for future opportunities.</p><button type="button" onClick={() => apply("Future opportunity")}>Share your interest <ArrowRight size={14}/></button></div>}
    </section>

    <section className="sl-savinexa-application" id="sl-savinexa-application"><div><span className="sl-savinexa-kicker">YOUR NEXT CHAPTER</span><h2>Let’s get to know you.</h2><p>{selectedJob ? `Share a few details to apply for “${selectedJob}”.` : "Share your experience and the kind of opportunity you’re looking for."} Your submission goes to the Savinexa enquiry system already used by the Savitri team.</p><div className="sl-savinexa-application-note"><CheckCircle2 size={17}/> You can include a LinkedIn or portfolio link in the form.</div></div><form onSubmit={submit}><label>Your name<input required maxLength={120} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/></label><label>Email address<input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })}/></label><label>Phone or WhatsApp<input type="tel" maxLength={32} autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })}/></label><label>Current organisation (optional)<input maxLength={160} value={form.organization} onChange={(event) => setForm({ ...form, organization: event.target.value })}/></label><label className="sl-savinexa-wide">LinkedIn or portfolio URL (optional)<input type="url" maxLength={500} placeholder="https://" value={form.profileUrl} onChange={(event) => setForm({ ...form, profileUrl: event.target.value })}/></label><label className="sl-savinexa-wide">A little about your experience<textarea required minLength={5} maxLength={3000} rows={4} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Tell us what you do and what kind of role you’re looking for."/></label>{submitError && <p className="sl-savinexa-error" role="alert">{submitError}</p>}{notice && <p className="sl-savinexa-success" role="status"><CheckCircle2 size={16}/>{notice}</p>}<button className="sl-savinexa-submit" type="submit" disabled={sending}>{sending ? "Submitting…" : selectedJob ? "Send application" : "Share your interest"}<Send size={15}/></button></form></section>
    <footer className="sl-savinexa-footnote">Savinexa’s separately deployed website and Admin-managed job listings remain unchanged.</footer>
  </main>;
}
