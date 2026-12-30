import { ArrowRight, Bot, Sparkles } from "lucide-react";
import { openAlia } from "./ALIALauncher.jsx";
import "./ALIAHomeEntry.css";

const suggestions = [
  "What can I do on Savitri Livings?",
  "Help me find something",
  "Where should I start?",
];

export default function ALIAHomeEntry({ section, settings = {}, sectionStyle = {} }) {
  if (settings.enabled === false || section?.enabled === false) return null;
  const name = settings.displayName || "ALIA";

  return <section className="alia-home-entry" aria-labelledby="alia-home-entry-title" style={sectionStyle}>
    <div className="alia-home-entry-copy">
      <span className="alia-home-entry-kicker"><Sparkles size={14}/> SAVITRI LIVINGS · INTELLIGENCE</span>
      <h2 id="alia-home-entry-title">Meet {name}</h2>
      <p>{settings.description || section?.description || "A helpful guide to Savitri Livings, ready when you need a hand."}</p>
      <button type="button" className="alia-home-entry-open" onClick={() => openAlia()}>
        Start a conversation <ArrowRight size={16}/>
      </button>
    </div>
    <div className="alia-home-entry-card">
      <div className="alia-home-entry-card-head">
        <span className="alia-home-entry-icon"><Bot size={19}/></span>
        <span><strong>{name}</strong><small>Your Savitri Livings assistant</small></span>
        <i aria-label="Available" title="Available"/>
      </div>
      <p className="alia-home-entry-welcome">Hi, I’m {name}. What would you like to explore today?</p>
      <div className="alia-home-entry-suggestions">
        {suggestions.map((prompt) => <button key={prompt} type="button" onClick={() => openAlia(prompt)}>{prompt}<ArrowRight size={13}/></button>)}
      </div>
      <button type="button" className="alia-home-entry-ask" onClick={() => openAlia()}>
        Ask {name} a question <ArrowRight size={16}/>
      </button>
      <small className="alia-home-entry-note">Text and voice chat · 3D avatar loads when you open ALIA</small>
    </div>
  </section>;
}
