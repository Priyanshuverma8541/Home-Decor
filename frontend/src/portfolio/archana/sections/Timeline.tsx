import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reduced } from "../lib/motion";
import type { Experience } from "../types";

gsap.registerPlugin(ScrollTrigger);

export default function Timeline({ items }: { items: Experience[] }) {
  const root = useRef<HTMLOListElement>(null); const line = useRef<SVGLineElement>(null);
  useEffect(() => {
    const lis = root.current?.querySelectorAll<HTMLElement>("li") ?? [];
    if (reduced) { lis.forEach((li) => (li.dataset.on = "1")); if (line.current) line.current.style.strokeDashoffset = "0"; return; }
    const ctx = gsap.context(() => {
      gsap.fromTo(line.current, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top 70%", end: "bottom 70%", scrub: true } });
      lis.forEach((li) => ScrollTrigger.create({ trigger: li, start: "top 65%", onEnter: () => (li.dataset.on = "1"), onLeaveBack: () => delete li.dataset.on }));
    }, root);
    return () => ctx.revert();
  }, [items]);
  return (
    <ol ref={root} className="relative max-w-3xl space-y-12 pl-10">
      <svg className="absolute left-0 top-0 h-full w-4" viewBox="0 0 16 100" preserveAspectRatio="none" aria-hidden="true">
        <line x1="8" y1="0" x2="8" y2="100" stroke="#B8C4D6" strokeOpacity=".2" vectorEffect="non-scaling-stroke" />
        <line ref={line} x1="8" y1="0" x2="8" y2="100" pathLength={1} stroke="#00E5FF" strokeWidth="2" strokeDasharray="1" strokeDashoffset="1" vectorEffect="non-scaling-stroke" />
      </svg>
      {items.map((e) => (
        <li key={e._id} className="group relative">
          <span aria-hidden="true" className="absolute -left-[42px] top-1.5 size-3 border border-arch-steel/60 bg-arch-ink transition-colors duration-500 group-data-[on=1]:bg-arch-cyan group-data-[on=1]:border-arch-cyan" />
          <span aria-hidden="true" className="absolute -left-7 top-[13px] h-px w-6 origin-left scale-x-0 bg-arch-cyan transition-transform duration-700 group-data-[on=1]:scale-x-100" />
          <p className="font-arch-mono text-xs text-arch-steel">{e.start} to {e.end}</p>
          <h3 className="font-arch-display text-xl">{e.role}</h3><p className="text-arch-cyan">{e.company}</p>
          <ul className="list-disc pl-5 mt-3 text-arch-steel text-sm space-y-1">{e.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
        </li>
      ))}
    </ol>
  );
}
