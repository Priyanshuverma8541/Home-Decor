import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import "./SavitriLoadingEngine.css";

const DEFAULT_STAGES = [
  "Discovering your world...",
  "Preparing your experience...",
  "Connecting possibilities...",
  "Almost ready...",
];

const PARTICLES = Array.from({ length: 18 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 53 + 7) % 100}%`,
  delay: `${(index % 9) * -0.62}s`,
  duration: `${5.4 + (index % 5) * 1.15}s`,
  size: `${2 + (index % 3)}px`,
}));

export default function SavitriLoadingEngine({
  variant = "cinematic",
  messages = DEFAULT_STAGES,
  context = "your Savitri Livings experience",
  label = "Savitri Intelligence · Experience engine",
}) {
  const stages = Array.isArray(messages) && messages.length ? messages : DEFAULT_STAGES;
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (stages.length < 2) return undefined;
    const timer = window.setInterval(() => setStage((current) => (current + 1) % stages.length), 1900);
    return () => window.clearInterval(timer);
  }, [stages.length]);

  return <section className={`sl-loading sl-loading-${variant}`} role="status" aria-live="polite" aria-label={`Loading ${context}`}>
    <div className="sl-loading-stage" aria-hidden="true">
      <div className="sl-loading-particles">{PARTICLES.map((particle, index) => <i key={index} style={{ "--particle-left": particle.left, "--particle-top": particle.top, "--particle-delay": particle.delay, "--particle-duration": particle.duration, "--particle-size": particle.size }}/>)}</div>
      <div className="sl-loading-door sl-loading-door-left"/>
      <div className="sl-loading-door sl-loading-door-right"/>
      <div className="sl-loading-halo sl-loading-halo-one"/>
      <div className="sl-loading-halo sl-loading-halo-two"/>
      <div className="sl-loading-brand">
        <div className="sl-loading-logo"><img src="/brand/savitri-mark-120.webp" alt=""/><Sparkles className="sl-loading-spark" size={18}/></div>
        <span>SAVITRI <i>LIVINGS</i></span>
      </div>
      <div className="sl-loading-floor-light"/>
    </div>
    <div className="sl-loading-copy">
      <span className="sl-loading-label"><i/> {label}</span>
      <p key={stage} className="sl-loading-message">{stages[stage]}</p>
      <div className="sl-loading-rail" aria-hidden="true"><i/></div>
    </div>
  </section>;
}
