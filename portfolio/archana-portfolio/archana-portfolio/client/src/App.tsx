import { useEffect } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lenis, setLenis } from "./lib/smooth";
import { reduced } from "./lib/motion";
import Cursor from "./components/ui/Cursor";
import RouteTransition from "./components/ui/RouteTransition";
import Home from "./pages/Home";
import ProjectPage from "./pages/ProjectPage";

gsap.registerPlugin(ScrollTrigger);
const NAV = ["about", "skills", "studio", "projects", "experience", "assistant", "contact"];

function Shell() {
  const { pathname, hash } = useLocation();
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
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 bg-cyan text-ink p-2 z-[70]">Skip to content</a>
      <header className="fixed top-0 inset-x-0 z-40 flex justify-between gap-6 px-6 md:px-16 py-4 bg-ink/60 backdrop-blur">
        <Link to="/" className="font-display font-semibold shrink-0">Archana Singh</Link>
        <nav aria-label="Primary" className="flex gap-5 text-sm text-steel overflow-x-auto">
          {NAV.map((s) => <Link key={s} to={{ pathname: "/", hash: `#${s}` }} className="hover:text-cyan capitalize">{s}</Link>)}
        </nav>
      </header>
      <div id="main"><Routes><Route path="/" element={<Home />} /><Route path="/projects/:slug" element={<ProjectPage />} /><Route path="*" element={<main className="px-6 md:px-16 pt-32"><h1 className="font-display text-4xl">Page not found</h1><Link to="/" className="text-cyan underline">Go to the portfolio</Link></main>} /></Routes></div>
      <footer className="px-6 md:px-16 py-8 text-sm text-steel">© {new Date().getFullYear()} Archana Singh</footer>
      <RouteTransition /><Cursor />
    </>
  );
}
export default function App() { return <BrowserRouter><Shell /></BrowserRouter>; }
