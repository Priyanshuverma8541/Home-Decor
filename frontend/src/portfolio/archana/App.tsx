import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lenis, setLenis } from "./lib/smooth";
import { reduced } from "./lib/motion";
import Cursor from "./components/ui/Cursor";
import RouteTransition from "./components/ui/RouteTransition";
import Home from "./pages/Home";
import ProjectPage from "./pages/ProjectPage";
import "./portfolio.css";
import { PortfolioProvider, usePortfolio } from "./services/PortfolioContext";

gsap.registerPlugin(ScrollTrigger);
export const ARCHANA_BASE = "/portfolio/archana";
const NAV = ["about", "skills", "studio", "projects", "experience", "assistant", "contact"];

function Shell() {
  const { pathname, hash } = useLocation();
  const { data, preview, retry } = usePortfolio();
  const profile = data?.profile;
  useEffect(() => {
    if (reduced) return;
    const l = new Lenis(); setLenis(l);
    l.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); l.destroy(); setLenis(null); };
  }, []);
  useEffect(() => {
    if (hash) return;
    if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0);
    ScrollTrigger.refresh();
  }, [pathname, hash]);
  return (
    <div className="arch-portfolio">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 bg-arch-cyan text-arch-ink p-2 z-[70]">Skip to content</a>
      <header className="fixed top-0 inset-x-0 z-40 flex justify-between gap-6 px-6 md:px-16 py-4 bg-arch-ink/60 backdrop-blur">
        <Link to={ARCHANA_BASE} className="font-arch-display font-semibold shrink-0">{profile?.name || "Archana Singh"}</Link>
        <nav aria-label="Primary" className="flex gap-5 text-sm text-arch-steel overflow-x-auto">
          {NAV.map((s) => <Link key={s} to={{ pathname: ARCHANA_BASE, hash: `#${s}` }} className="hover:text-arch-cyan capitalize">{s}</Link>)}
        </nav>
      </header>
      {preview && <div role="status" className="fixed bottom-3 right-3 z-50 max-w-xs rounded border border-arch-steel/40 bg-arch-panel px-3 py-2 text-xs text-arch-paper">
        Local preview � Backend unavailable. <button onClick={retry} className="underline text-arch-cyan">Reconnect</button>
      </div>}
      <div id="main"><Routes><Route index element={<Home />} /><Route path="projects/:slug" element={<ProjectPage />} /><Route path="*" element={<main className="px-6 md:px-16 pt-32"><h1 className="font-arch-display text-4xl">Page not found</h1><Link to={ARCHANA_BASE} className="text-arch-cyan underline">Go to the portfolio</Link></main>} /></Routes></div>
      <footer className="px-6 md:px-16 py-8 text-sm text-arch-steel">© {new Date().getFullYear()} {profile?.name || "Archana Singh"} · <Link to="/">Savitri Livings</Link></footer>
      <RouteTransition /><Cursor />
    </div>
  );
}
export default function ArchanaPortfolio() { return <PortfolioProvider><Shell /></PortfolioProvider>; }
