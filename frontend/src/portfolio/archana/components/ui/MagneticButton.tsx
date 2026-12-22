import { ButtonHTMLAttributes, MouseEvent, useRef } from "react";
import gsap from "gsap";
import { reduced } from "../../lib/motion";

export default function MagneticButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useRef<HTMLButtonElement>(null);
  const move = (e: MouseEvent) => {
    if (reduced || !ref.current) return; const r = ref.current.getBoundingClientRect();
    gsap.to(ref.current, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.25, duration: 0.3 });
  };
  const leave = () => { gsap.to(ref.current, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1,0.5)" }); };
  return <button ref={ref} onMouseMove={move} onMouseLeave={leave} {...props} />;
}
