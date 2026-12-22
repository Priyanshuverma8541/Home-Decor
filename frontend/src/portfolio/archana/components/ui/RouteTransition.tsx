import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { reduced } from "../../lib/motion";

export default function RouteTransition() {
  const el = useRef<HTMLDivElement>(null); const { pathname } = useLocation();
  useLayoutEffect(() => {
    if (reduced || !el.current) return;
    const t = gsap.fromTo(el.current, { yPercent: 0 }, { yPercent: -100, duration: 0.8, ease: "power3.inOut", delay: 0.1 });
    return () => { t.kill(); };
  }, [pathname]);
  return (
    <div ref={el} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] bg-arch-panel" style={{ transform: "translateY(-100%)" }}>
      <div className="absolute bottom-0 inset-x-0 h-px bg-arch-cyan" />
    </div>
  );
}
