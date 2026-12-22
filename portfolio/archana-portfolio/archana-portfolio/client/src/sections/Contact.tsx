import { useState } from "react";
import { api } from "../services/api";
import MagneticButton from "../components/ui/MagneticButton";
import type { Profile } from "../types";

export default function Contact({ profile }: { profile: Profile | null }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle"); const [msg, setMsg] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; setState("sending");
    try { await api.contact(Object.fromEntries(new FormData(form)) as Record<string, string>); setState("sent"); form.reset(); }
    catch (x) { setMsg((x as Error).message); setState("error"); }
  }
  const field = "w-full bg-ink border border-steel/30 px-3 py-2 mt-1";
  return (
    <section id="contact" className="px-6 md:px-16 py-28 grid md:grid-cols-2 gap-12">
      <div>
        <h2 className="font-display text-4xl mb-4">Get in touch</h2>
        <p className="text-steel mb-6">Based in {profile?.location ?? "Kolkata, India"}. Open to Construction Engineer, Planning Engineer and Quantity Surveyor roles.</p>
        {profile?.email && <p><a className="text-cyan underline" href={`mailto:${profile.email}`}>{profile.email}</a></p>}
        {profile?.resumeUrl && <p><a className="text-cyan underline" href={profile.resumeUrl} download rel="noopener noreferrer">Download resume (PDF)</a></p>}
        {profile?.linkedin && <p><a className="text-cyan underline" href={profile.linkedin} rel="noopener noreferrer" target="_blank">LinkedIn profile</a></p>}
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">Name<input name="name" required minLength={2} maxLength={80} className={field} /></label>
        <label className="block">Email<input name="email" type="email" required className={field} /></label>
        <label className="block">Message<textarea name="message" required minLength={10} maxLength={2000} rows={5} className={field} /></label>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <MagneticButton type="submit" disabled={state === "sending"} className="bg-cyan text-ink px-6 py-2 font-display font-semibold">{state === "sending" ? "Sending…" : "Send message"}</MagneticButton>
        {state === "sent" && <p role="status" className="text-cyan">Message sent.</p>}
        {state === "error" && <p role="alert" className="text-brass">{msg}</p>}
      </form>
    </section>
  );
}
