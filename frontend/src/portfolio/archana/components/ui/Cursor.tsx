import { useEffect, useRef } from "react";
import gsap from "gsap";
import { reduced } from "../../lib/motion";

export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced || !window.matchMedia("(pointer: fine)").matches || !ring.current) return;
    const el = ring.current; let hot = false;
    const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" }), y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
    const move = (e: MouseEvent) => {
      el.style.opacity = "1"; x(e.clientX); y(e.clientY);
      const now = !!(e.target as Element).closest("a,button,input,textarea,[role=button]");
      if (now !== hot) { hot = now; gsap.to(el, { scale: hot ? 1.7 : 1, duration: 0.2 }); }
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);
  return <div ref={ring} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[60] -ml-4 -mt-4 size-8 rounded-full border border-arch-cyan/70 opacity-0" />;
}
