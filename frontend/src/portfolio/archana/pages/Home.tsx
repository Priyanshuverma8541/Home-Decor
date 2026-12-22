import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { usePageMeta } from "../hooks/usePageMeta";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useApi } from "../services/useApi";
import { useInView } from "../hooks/useInView";
import { reduced, lowPower, hasWebGL } from "../lib/motion";
import { scrollToEl } from "../lib/smooth";
import { img } from "../lib/cloudinary";
import type { Profile, Experience, Skill, Project, Education } from "../types";
import type { Part } from "../components/three/parts";
import { PART_LABEL } from "../components/three/parts";
import PortraitPlaceholder from "../components/ui/PortraitPlaceholder";
import ErrorBoundary from "../components/ui/ErrorBoundary";
import Chat from "../components/ai/Chat";
import Timeline from "../sections/Timeline";
import DesignStudio from "../sections/DesignStudio";
import FitAnalyzer from "../sections/FitAnalyzer";
import Contact from "../sections/Contact";

gsap.registerPlugin(ScrollTrigger);
const HeroScene = lazy(() => import("../components/three/HeroScene"));
const SkillsViewer = lazy(() => import("../components/three/SkillsViewer"));

function Blueprint() {
  return <svg className="arch-blueprint" viewBox="0 0 520 420" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.4">
      {[0,1,2,3,4].map(i=><path key={i} d={"M75 " + (315-i*49) + " L265 " + (375-i*49) + " L445 " + (280-i*49) + " L255 " + (220-i*49) + " Z"} />)}
      {[75,170,265].map((x,i)=><path key={x} d={"M"+x+" "+(315+i*30)+" v-196"} />)}
      <path d="M355 327 V131 M445 280 V84 M255 220 V24 M75 119 L255 24 L445 84" />
      <path strokeDasharray="4 6" d="M48 327 L265 398 L478 286 M48 112 L48 327 M478 75 V286" />
    </g>
  </svg>;
}

function State({ loading, error }: { loading: boolean; error: string | null }) {
  if (loading) return <p className="text-arch-steel" role="status">Loading…</p>;
  if (error) return <p className="text-arch-brass" role="alert">Could not load this section: {error}</p>;
  return null;
}

export default function Home() {
  const progress = useRef(reduced ? 1 : 0);
  const [heroRef, heroActive] = useInView<HTMLElement>("0px");
  const webgl = useRef(hasWebGL()).current;
  const profile = useApi<Profile>("/profile"), exp = useApi<Experience[]>("/experience"), skills = useApi<Skill[]>("/skills"),
    projects = useApi<Project[]>("/projects"), edu = useApi<Education[]>("/education");
  const [skill, setSkill] = useState<Skill | null>(null);
  const hl = useRef<Part>(null);
  const { hash } = useLocation();
  const p = profile.data;
  usePageMeta((p?.name || "Archana Singh") + " | Savitri Livings Portfolio");

  useEffect(() => {
    if (reduced || !heroRef.current) return;
    const st = ScrollTrigger.create({ trigger: heroRef.current, start: "top top", end: "bottom bottom", scrub: true, onUpdate: (s) => (progress.current = s.progress) });
    return () => st.kill();
  }, [heroRef]);
  useEffect(() => { const id = requestAnimationFrame(() => ScrollTrigger.refresh()); return () => cancelAnimationFrame(id); }, [profile.data, exp.data, skills.data, projects.data, edu.data]);
  useEffect(() => { if (!hash) return; const t = setTimeout(() => scrollToEl(document.querySelector(hash)), 120); return () => clearTimeout(t); }, [hash]);

  const pick = (s: Skill) => { setSkill(s); hl.current = s.buildingPart as Part; };
  const initials = (p?.name ?? "Archana Singh").split(" ").map((w) => w[0]).join("");

  return (
    <main>
      <section ref={heroRef} style={{ height: reduced ? "100svh" : "250svh" }} className="relative">
        <div className="sticky top-0 h-svh overflow-hidden arch-grid-bg">
          {webgl ? <ErrorBoundary fallback={<Blueprint />}><Suspense fallback={<Blueprint />}><div className="absolute inset-0"><HeroScene progress={progress} lowPower={lowPower} active={heroActive} /></div></Suspense></ErrorBoundary> : <Blueprint />}
          <div className="relative z-10 h-full flex flex-col justify-end pb-16 px-6 md:px-16 pointer-events-none">
            <p className="arch-kicker">ARCHITECTURE · ENGINEERING · BIM</p>
            <h1 className="font-arch-display font-semibold text-5xl md:text-8xl leading-none">{p?.name ?? "Archana Singh"}</h1>
            <p className="font-arch-display text-xl md:text-2xl text-arch-steel mt-4">{p?.headline ?? "Construction Engineer · Quantity Surveyor · BIM Modeller"}</p>
            <div className="arch-hero-actions pointer-events-auto"><a href="#projects">Explore case studies <span>↗</span></a><a href="#contact">Get in touch <span>→</span></a></div>
            <p className="font-arch-mono text-xs text-arch-cyan mt-6">{reduced ? "" : "Scroll: model, rebar, concrete, finish"}</p>
          </div>
        </div>
      </section>

      <section id="about" className="px-6 md:px-16 py-28 grid md:grid-cols-[1fr_auto] gap-12 max-w-5xl">
        <div>
          <h2 className="font-arch-display text-4xl mb-6">Where site work meets the model</h2>
          <State loading={profile.loading} error={profile.error} />
          <p className="text-lg text-arch-steel leading-relaxed max-w-prose">{p?.summary}</p>
          {p?.targetRoles && <p className="font-arch-mono text-sm text-arch-cyan mt-6">Looking for: {p.targetRoles.join(", ")}</p>}
        </div>
        {p?.photoUrl ? <img src={img(p.photoUrl, 640)} alt={`Portrait of ${p.name}`} loading="lazy" width={320} height={400} className="w-full max-w-xs border border-arch-steel/20" /> : <PortraitPlaceholder initials={initials} />}
      </section>

      <section id="skills" className="px-6 md:px-16 py-28 bg-arch-panel">
        <h2 className="font-arch-display text-4xl mb-2">Skills and software</h2>
        <p className="text-arch-steel mb-8">Select a skill to light up the part of the building it relates to.</p>
        <State loading={skills.loading} error={skills.error} />
        <div className="grid md:grid-cols-2 gap-10">
          <div>
            <ul className="flex flex-wrap gap-3">{skills.data?.map((s) => (
              <li key={s._id}><button aria-pressed={skill?._id === s._id} onClick={() => pick(s)} className={`px-4 py-2 border ${skill?._id === s._id ? "border-arch-cyan text-arch-cyan" : "border-arch-steel/30"} ${s.kind === "software" ? "font-arch-mono text-sm" : ""}`}>{s.name}</button></li>))}</ul>
            <div aria-live="polite" className="border border-arch-steel/20 p-6 min-h-32 mt-6">
              {skill ? <><h3 className="font-arch-display text-2xl">{skill.name}</h3><p className="text-arch-steel mt-2">{skill.detail}</p><p className="font-arch-mono text-xs text-arch-cyan mt-4">Highlighted: {PART_LABEL[skill.buildingPart]}</p></> : <p className="text-arch-steel">No skill selected.</p>}
            </div>
          </div>
          {webgl ? <ErrorBoundary fallback={null}><Suspense fallback={<p className="text-arch-steel" role="status">Loading 3D view…</p>}><SkillsViewer highlight={hl} /></Suspense></ErrorBoundary> : <p className="text-arch-steel">The 3D view needs WebGL. The skill list works without it.</p>}
        </div>
      </section>

      <DesignStudio />

      <section id="projects" className="px-6 md:px-16 py-28 bg-arch-panel">
        <h2 className="font-arch-display text-4xl mb-2">Work case studies</h2>
        <p className="text-arch-steel mb-8 max-w-2xl">Based on verified roles. No client drawings or figures are shown, so each case study is an illustrative summary.</p>
        <State loading={projects.loading} error={projects.error} />
        <div className="grid md:grid-cols-3 gap-6">{projects.data?.map((x) => (
          <article key={x._id} className="border border-arch-steel/20 p-6 flex flex-col">
            <p className="font-arch-mono text-xs text-arch-cyan">{x.discipline}</p>
            <h3 className="font-arch-display text-xl my-3">{x.title}</h3>
            <p className="text-arch-steel text-sm flex-1">{x.description}</p>
            {x.tools.length > 0 && <p className="font-arch-mono text-xs mt-4 text-arch-steel">{x.tools.join(", ")}</p>}
            <Link to={`/portfolio/archana/projects/${x.slug}`} className="mt-5 inline-block border border-arch-cyan text-arch-cyan px-4 py-2 text-center hover:bg-arch-cyan hover:text-arch-ink">Explore case study</Link>
          </article>))}</div>
      </section>

      <section id="experience" className="px-6 md:px-16 py-28">
        <h2 className="font-arch-display text-4xl mb-10">Experience</h2>
        <State loading={exp.loading} error={exp.error} />
        {exp.data && <Timeline items={exp.data} />}
        <h2 className="font-arch-display text-4xl mt-20 mb-8">Education</h2>
        <State loading={edu.loading} error={edu.error} />
        <ul className="space-y-4">{edu.data?.map((e) => <li key={e._id}><h3 className="font-arch-display text-xl">{e.degree}</h3><p className="text-arch-steel">{e.institution}, {e.start} to {e.end}{e.score ? `, ${e.score}` : ""}</p></li>)}</ul>
      </section>

      <section id="assistant" className="px-6 md:px-16 py-28 bg-arch-panel">
        <h2 className="font-arch-display text-4xl mb-2">Ask the portfolio</h2>
        <p className="text-arch-steel mb-6">Answers come only from the approved profile on this page.</p>
        <Chat />
        <FitAnalyzer />
      </section>
      <Contact profile={p} />
    </main>
  );
}
