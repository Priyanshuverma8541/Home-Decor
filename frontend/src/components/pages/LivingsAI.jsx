import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUp, BookOpen, Bot, Camera, ChevronRight, CircleHelp, ExternalLink, Mic, MicOff, Sparkles, Trash2, Video, Volume2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { livingsAIAPI } from "../../services/api.js";
import { aliaConversation } from "../../alia/aliaClient.js";
import { runAliaVoiceTurn } from "../../alia/aliaVoiceTurn.js";
import AliaResultActions from "../../alia/AliaResultActions.jsx";
import api from "../../services/api.js";
import { cancelAliaSpeech, prepareAliaVoice, speakAlia } from "../../alia-avatar/aliaSpeech.js";
import { ALIA_PHASE, useAliaEngagement } from "../../alia-avatar/useAliaEngagement.js";
import { ALIA_CHARACTER_IDENTITY } from "../ui/aliaIdentity.js";
import "./LivingsAI.css";
import "./LivingsAIAvatar.css";

const ALIAAvatarStage = lazy(() => import("../ui/ALIAAvatarStage.jsx"));

const suggestions = [
  "What can I do on Savitri Livings?",
  "Help me understand this page",
  "Where can I find my orders?",
  "What tools are available for developers?",
];
const transportSuggestions = [
  "Which buses go from Dum Dum to New Town?",
  "How can I travel from Howrah Station to Esplanade?",
  "Can I find a bus from Kalyani to Kolkata?",
  "I need to travel from Hatisala. What nearby stop should I use?",
];
const careerSuggestions = [
  "Find software development internships in Kolkata",
  "Which Kolkata startups are listed in Career Growth?",
  "Help me prepare a pitch for a Salesforce developer role",
  "How can I connect a published SaviNexa job to Career Growth?",
];

function pageName(path) {
  const routes = [
    [/^\/$/, "Savitri Livings home"], [/^\/shop/, "Shop"], [/^\/product/, "Product details"],
    [/^\/cart/, "Cart"], [/^\/account/, "My Account"], [/^\/marketplace/, "Marketplace"],
    [/^\/ecosystem/, "Ecosystem"], [/^\/growth-livings/, "Growth Livings"], [/^\/development/, "Development"], [/^\/transport/, "Kolkata Transport"],
    [/^\/tools\/developer-zone\/checklist/, "SFMC Checklist Editor"], [/^\/tools\/developer-zone/, "Developer Zone"],
    [/^\/partner-with-us/, "Partner with Us"], [/^\/faqs/, "FAQs"], [/^\/contact/, "Contact"],
  ];
  return routes.find(([pattern]) => pattern.test(path || "/"))?.[1] || "Savitri Livings platform";
}

function ReferenceList({ references = [] }) {
  if (!references.length) return null;
  return <div className="livings-ai-sources"><span><BookOpen size={13}/>Sources</span>{references.map((source) => (
    source.sourceUrl?.startsWith("/")
      ? <Link key={source.id} to={source.sourceUrl}>{source.sourceLabel || source.title}<ChevronRight size={12}/></Link>
      : source.sourceUrl?.startsWith("https://")
        ? <a key={source.id} href={source.sourceUrl} target="_blank" rel="noreferrer">{source.sourceLabel || source.title}<ExternalLink size={12}/></a>
        : <span key={source.id}>{source.sourceLabel || source.title}</span>
  ))}</div>;
}

export default function LivingsAI() {
  const location = useLocation();
  const { user } = useAuth();
  const fromPath = location.state?.from || new URLSearchParams(location.search).get("from") || "/";
  const currentPage = useMemo(() => pageName(fromPath), [fromPath]);
  const transportMode = fromPath.startsWith("/transport") || new URLSearchParams(location.search).get("topic") === "transport";
  const careerMode = fromPath.startsWith("/career-growth") || new URLSearchParams(location.search).get("topic") === "career";
  const [messages, setMessages] = useState([]);
  const [agents, setAgents] = useState([]);
  const [agentKey, setAgentKey] = useState("");
  useEffect(() => {
    let active = true;
    api.get("/api/alia/agents").then(({ data }) => { if (active) setAgents(data.agents || []); }).catch(() => {});
    return () => { active = false; };
  }, [user?._id]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [saveConversation, setSaveConversation] = useState(() => localStorage.getItem("sl_ai_learning_consent") === "true");
  const [profile, setProfile] = useState(() => { try { return JSON.parse(localStorage.getItem("sl_livingsai_profile") || "{}"); } catch { return {}; } });
  const [contactForm, setContactForm] = useState(() => ({ fullName: "", email: "", phone: "", city: "", interests: "", contactConsent: false }));
  const [contactStatus, setContactStatus] = useState("");
  const [memoryStatus, setMemoryStatus] = useState("");
  async function clearAliaMemory() {
    if (!window.confirm("Forget all preferences ALIA has saved for this account?")) return;
    try { await api.delete("/api/alia/memory"); setMemoryStatus("Saved ALIA preferences removed."); }
    catch { setMemoryStatus("Could not remove preferences. Please try again."); }
  }
  const [error, setError] = useState("");
  const [assistantConfig, setAssistantConfig] = useState({ displayName: "ALIA", voiceEnabled: true, voiceLanguage: "en-IN", voiceRate: 0.96, voicePitch: 1.04, avatarProfile: ALIA_CHARACTER_IDENTITY.appearance });
  const [voiceState, setVoiceState] = useState("idle");
  const [voiceProgress, setVoiceProgress] = useState(null);
  const [voiceEngine, setVoiceEngine] = useState("");
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const sendingRef = useRef(false);
  const recognitionRef = useRef(null);
  const startMicRef = useRef(null);
  const voiceActiveRef = useRef(false);
  const speechOutputRef = useRef(false);
  const voiceTurnRef = useRef(null);
  const welcomedRef = useRef(false);
  const audience = user?.role === "admin" ? "Savitri Livings team" : user?.role === "vendor" ? "Partner" : user ? "Customer" : "Guest";

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, sending]);

  const engagement = useAliaEngagement({ waiting: sending, speaking: voiceState === "speaking", preparing: voiceState === "preparing", voice: false, config: assistantConfig });
  const thinkingLabel = engagement.label;

  useEffect(() => { let active = true; livingsAIAPI.publicConfig().then(({ data }) => { if (active && data.config) setAssistantConfig((current) => ({ ...current, ...data.config })); }).catch(() => {}); return () => { active = false; }; }, []);
  useEffect(() => () => { voiceActiveRef.current = false; voiceTurnRef.current?.abort(); recognitionRef.current?.stop?.(); cancelAliaSpeech(); }, []);

  const speak = (text) => {
    speakAlia(text, assistantConfig, {
      onPreparing: () => { speechOutputRef.current = true; setVoiceProgress(null); setVoiceEngine(""); setVoiceState("preparing"); },
      onEngine: setVoiceEngine,
      onProgress: (event) => { if (event.lengthComputable && event.total) setVoiceProgress(Math.round(event.loaded / event.total * 100)); },
      onStart: () => { speechOutputRef.current = true; setVoiceState("speaking"); },
      onEnd: () => {
        speechOutputRef.current = false;
        if (voiceActiveRef.current) { setVoiceState("listening"); window.setTimeout(() => startMicRef.current?.(), 300); }
        else setVoiceState("idle");
      },
    });
  };

  function startMic() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { voiceActiveRef.current = false; setVoiceState("idle"); setError("Voice input is not available in this browser. You can still type to ALIA."); return; }
    const recognizer = new Recognition();
    recognizer.lang = assistantConfig.voiceLanguage || "en-IN"; recognizer.continuous = false; recognizer.interimResults = true;
    recognitionRef.current = recognizer;
    recognizer.onresult = (event) => { const result = event.results[event.results.length - 1]; const text = result?.[0]?.transcript?.trim(); if (text) setInput(text); if (result?.isFinal && text) { recognizer.stop(); send(undefined, text, { speakReply: true }); } };
    recognizer.onerror = (event) => { if (["not-allowed", "service-not-allowed"].includes(event.error)) { voiceActiveRef.current = false; setVoiceState("idle"); setError("Allow microphone access in your browser to speak with ALIA."); } else if (!['no-speech', 'aborted'].includes(event.error)) setError("The microphone stopped. Try again or type your message."); };
    recognizer.onend = () => { if (voiceActiveRef.current && !sendingRef.current && !speechOutputRef.current) window.setTimeout(() => startMicRef.current?.(), 300); };
    try { recognizer.start(); setVoiceState("listening"); setError(""); } catch { voiceActiveRef.current = false; setVoiceState("idle"); setError("The microphone could not start. Check browser permissions and try again."); }
  }
  startMicRef.current = startMic;
  const toggleVoice = () => {
    if (voiceActiveRef.current) {
      voiceActiveRef.current = false; voiceTurnRef.current?.abort(); voiceTurnRef.current = null;
      speechOutputRef.current = false; recognitionRef.current?.stop?.(); recognitionRef.current = null;
      cancelAliaSpeech(); setVoiceState("idle"); return;
    }
    prepareAliaVoice(assistantConfig); voiceActiveRef.current = true;
    if (!welcomedRef.current) {
      welcomedRef.current = true; speechOutputRef.current = true; setVoiceState("speaking");
      speakAlia("Hi, I’m ALIA. What can I help you with today?", { ...assistantConfig, voiceEnabled:true, fastSpeech:true }, {
        onEnd:() => { speechOutputRef.current = false; if (voiceActiveRef.current) { setVoiceState("listening"); window.setTimeout(() => startMicRef.current?.(), 300); } }
      });
    } else startMic();
  };
  const interruptVoice = () => {
    voiceTurnRef.current?.abort(); voiceTurnRef.current = null;
    cancelAliaSpeech(); speechOutputRef.current = false; setVoiceState("listening");
    window.setTimeout(() => startMicRef.current?.(), 350);
  };

  const send = async (event, suggestedText, options = {}) => {
    event?.preventDefault?.();
    const prompt = (suggestedText ?? input).trim();
    if (!prompt || sendingRef.current) return;
    sendingRef.current = true;
    const history = messages.slice(-6).map((item) => ({ role: item.role === "assistant" ? "model" : "user", text: item.text }));
    setInput(""); setError(""); setSending(true);
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", text: prompt }]);
    try {
      if ((options.speakReply ?? voiceActiveRef.current) && voiceActiveRef.current) {
        const controller = new AbortController();
        voiceTurnRef.current = controller;
        speechOutputRef.current = true;
        const replyId = crypto.randomUUID();
        const data = await runAliaVoiceTurn({ message:prompt, history, pagePath:fromPath, saveConversation,
          personalization:profile, ...(agentKey ? { agentKey } : {}) }, assistantConfig, {
          onSpeaking:() => setVoiceState("speaking"),
          onText:(text) => setMessages(items => items.some(item => item.id === replyId)
            ? items.map(item => item.id === replyId ? { ...item, text } : item)
            : [...items, { id:replyId, role:"assistant", text }])
        }, controller.signal);
        if (controller.signal.aborted) return;
        if (data) setMessages(items => items.map(item => item.id === replyId ? { ...item, references:data.references || [], links:data.links || [], proposals:data.proposals || [] } : item));
        voiceTurnRef.current = null; speechOutputRef.current = false;
        return;
      }
      const data = await aliaConversation({ message: prompt, history, pagePath: fromPath, saveConversation, personalization: profile, ...(agentKey ? { agentKey } : {}) });
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: data.answer, references: data.references || [], links: data.links || [], proposals: data.proposals || [] }]);
      if (options.speakReply ?? voiceActiveRef.current) speak(data.answer || "I’m here. What would you like to explore?");
    } catch (requestError) {
      voiceTurnRef.current = null; speechOutputRef.current = false;
      setError(requestError.response?.data?.message || "LivingsAI could not connect. Please try again.");
    } finally { sendingRef.current = false; setSending(false); if (voiceActiveRef.current && !speechOutputRef.current) { setVoiceState("listening"); window.setTimeout(() => startMicRef.current?.(), 300); } }
  };

  const saveContact = async (event) => {
    event.preventDefault(); setContactStatus("");
    try {
      const interests = (contactForm.interests || "").split(",").map((item) => item.trim()).filter(Boolean).slice(0, 8);
      await livingsAIAPI.contact({ ...contactForm, interests });
      const savedProfile = { name: contactForm.fullName.trim().split(/\s+/)[0], city: contactForm.city.trim(), interests };
      setProfile(savedProfile); localStorage.setItem("sl_livingsai_profile", JSON.stringify(savedProfile));
      setContactStatus("Thanks. Your contact request was sent to the Savitri Livings team.");
    } catch (requestError) { setContactStatus(requestError.response?.data?.message || "We could not save your request. Please try again."); }
  };
  const changeLearningConsent = async (event) => {
    const enabled = event.target.checked;
    if (!enabled) {
      const learningId = localStorage.getItem("sl_ai_learning_id");
      if (learningId) {
        try { await livingsAIAPI.forgetLearning(learningId); }
        catch { setError("Saved questions could not be deleted. Please try again before turning off learning."); return; }
      }
      localStorage.removeItem("sl_ai_learning_id");
    }
    setSaveConversation(enabled); localStorage.setItem("sl_ai_learning_consent", String(enabled));
  };

  const avatarState = engagement.phase === ALIA_PHASE.SPEAKING ? "speaking" : engagement.phase === ALIA_PHASE.THINKING ? "thinking" : voiceState;
  const latestReply = [...messages].reverse().find((item) => item.role === "assistant")?.text || "";
  return <main className="livings-ai-page">
    <div className="livings-ai-shell">
      <header className="livings-ai-heading">
        <div className="livings-ai-orb"><Sparkles size={27}/></div>
        <div><span className="livings-ai-eyebrow">SAVITRI LIVINGS · AI GUIDE</span><h1>LivingsAI</h1><p>One helpful guide for the Savitri Livings platform.</p></div>
        <div className="livings-ai-audience"><span className="livings-ai-live-dot"/>ALIA · {audience}</div>
      </header>

      <section className="livings-ai-workspace" aria-label="LivingsAI conversation">
        <aside className="livings-ai-character">
          <div className="livings-ai-character-heading"><span className="livings-ai-live-dot"/><span>{avatarState === "listening" ? "Listening to you" : avatarState === "thinking" ? "Thinking" : avatarState === "speaking" ? "Speaking" : "Here with you"}</span></div>
          <div className="livings-ai-character-stage"><Suspense fallback={<div className="livings-ai-character-loading"/>}><ALIAAvatarStage state={avatarState} config={assistantConfig} text={latestReply} voiceRate={assistantConfig.voiceRate}/></Suspense></div>
          <div className="livings-ai-character-name"><b>{assistantConfig.displayName || "ALIA"}</b><span>REAL-TIME 3D ASSISTANT</span></div>
          <div className="livings-ai-context"><div><CircleHelp size={16}/><span>Page context</span></div><b>{currentPage}</b><small>ALIA uses this page name to tailor her guidance. She does not receive your private page records.</small></div>
          {agents.length > 0 && <label style={{ display: "grid", gap: 6, marginBottom: 12 }}>Choose an agent
            <select value={agentKey} onChange={e => setAgentKey(e.target.value)}>
              <option value="">ALIA · General</option>
              {agents.map(agent => <option key={agent.key} value={agent.key}>{agent.name}</option>)}
            </select>
          </label>}
          <div className="livings-ai-character-actions">
            {assistantConfig.voiceEnabled !== false && <button type="button" className={voiceActiveRef.current ? "is-active" : ""} onClick={toggleVoice}><Mic size={16}/>{voiceActiveRef.current ? "Stop voice" : "Talk by voice"}</button>}
            {voiceState === "speaking" && voiceActiveRef.current && <button type="button" onClick={interruptVoice}>Interrupt & listen</button>}
            <button type="button" className="is-live" onClick={() => window.dispatchEvent(new Event("savitri:open-alia"))}><Video size={16}/>Face-to-face</button>
            {assistantConfig.voiceEnabled !== false && !voiceActiveRef.current && <button type="button" onClick={() => {
              if (voiceState === "speaking" || voiceState === "preparing") { cancelAliaSpeech(); speechOutputRef.current = false; setVoiceState("idle"); }
              else { prepareAliaVoice(); speak("Hello, I am ALIA. How can I help you explore Savitri Livings today?"); }
            }}><Volume2 size={16}/>{voiceState === "preparing" ? `Cancel loading${voiceProgress == null ? "…" : ` (${voiceProgress}%)`}` : voiceState === "speaking" ? "Stop sample" : "Play voice sample"}</button>}
          </div>
          {voiceEngine && <small role="status">{voiceEngine === "kokoro" ? "Kokoro voice active" : voiceEngine === "browser" ? "Browser speech fallback active" : "Speech unavailable in this browser"}</small>}
          {user && <div><button type="button" onClick={clearAliaMemory}>Forget saved ALIA preferences</button>{memoryStatus && <p role="status">{memoryStatus}</p>}</div>}
        </aside>
        <div className="livings-ai-conversation" aria-live="polite">
          {!messages.length ? <div className="livings-ai-welcome"><div className="livings-ai-welcome-icon"><Bot size={24}/></div><h2>{transportMode ? "Ask about getting around Kolkata" : careerMode ? "Explore Kolkata careers with LivingsAI" : "What would you like to know?"}</h2><p>{transportMode ? "Ask for bus routes between stops. LivingsAI checks the supplied route data and tells you when details need verification." : careerMode ? "Search the company directory, discover published roles, or prepare a role-specific pitch grounded in your own skills." : "Ask about Savitri Livings, find a feature, or get help understanding the page you came from."}</p><div className="livings-ai-suggestions">{(transportMode ? transportSuggestions : careerMode ? careerSuggestions : suggestions).map((suggestion) => <button key={suggestion} type="button" onClick={(event) => send(event, suggestion)} disabled={sending}>{suggestion}<ArrowUp size={14}/></button>)}</div></div> : <div className="livings-ai-message-list">{messages.map((message) => <article key={message.id} className={`livings-ai-message is-${message.role}`}><div className="livings-ai-avatar">{message.role === "assistant" ? <Sparkles size={15}/> : user?.fullName?.[0] || "Y"}</div><div className="livings-ai-message-body"><span className="livings-ai-message-name">{message.role === "assistant" ? "LivingsAI" : user?.fullName || "You"}</span><p>{message.text}</p><ReferenceList references={message.references}/><AliaResultActions links={message.links} proposals={message.proposals} /></div></article>)}{sending && <article className="livings-ai-message is-assistant"><div className="livings-ai-avatar"><Sparkles size={15}/></div><div className="livings-ai-message-body"><span className="livings-ai-message-name">LivingsAI</span><div role="status" className="livings-ai-typing"><i/><i/><i/> <span>{thinkingLabel}</span></div></div></article>}<div ref={endRef}/></div>}
        </div>
        <div className="livings-ai-composer-area">
          {error && <p className="livings-ai-error" role="alert">{error}</p>}
          <form className="livings-ai-composer" onSubmit={send}><textarea ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} placeholder="Ask ALIA anything about Savitri Livings…" aria-label="Message ALIA" maxLength={1800} rows={2}/><button type="submit" aria-label="Send message to ALIA" disabled={!input.trim() || sending}><ArrowUp size={18}/></button></form>
          <div className="livings-ai-composer-meta"><span>Enter to send · Shift + Enter for a new line</span><button type="button" onClick={() => { setMessages([]); setError(""); setInput(""); inputRef.current?.focus(); }} disabled={!messages.length || sending}><Trash2 size={13}/>New conversation</button></div>
          <label style={{ display: "flex", alignItems: "start", gap: 7, marginTop: 9, color: "#806d5c", fontSize: 11, lineHeight: 1.45 }}><input type="checkbox" checked={saveConversation} onChange={changeLearningConsent}/>Allow Savitri Livings to save my questions and AI replies for up to 90 days to improve its answers. Contact details in chat text are removed when possible.</label>
          <details style={{ marginTop: 9, color: "#806d5c", fontSize: 12 }}><summary style={{ cursor: "pointer" }}>Personalize help or ask the team to contact me (optional)</summary>
            <form onSubmit={saveContact} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 7, marginTop: 9 }}>
              <input maxLength={100} aria-label="Your name" placeholder="Name" value={contactForm.fullName} onChange={(event) => setContactForm({ ...contactForm, fullName: event.target.value })} style={{ padding: 8, border: "1px solid #e7dbce", borderRadius: 7 }}/>
              <input type="email" maxLength={160} aria-label="Your email" placeholder="Email" value={contactForm.email} onChange={(event) => setContactForm({ ...contactForm, email: event.target.value })} style={{ padding: 8, border: "1px solid #e7dbce", borderRadius: 7 }}/>
              <input type="tel" maxLength={32} aria-label="Your phone" placeholder="Phone" value={contactForm.phone} onChange={(event) => setContactForm({ ...contactForm, phone: event.target.value })} style={{ padding: 8, border: "1px solid #e7dbce", borderRadius: 7 }}/>
              <input maxLength={80} aria-label="Your city" placeholder="City (optional)" value={contactForm.city} onChange={(event) => setContactForm({ ...contactForm, city: event.target.value })} style={{ padding: 8, border: "1px solid #e7dbce", borderRadius: 7 }}/>
              <input maxLength={300} aria-label="Your interests" placeholder="Interests, comma-separated" value={contactForm.interests} onChange={(event) => setContactForm({ ...contactForm, interests: event.target.value })} style={{ gridColumn: "1 / -1", padding: 8, border: "1px solid #e7dbce", borderRadius: 7 }}/>
              <label style={{ gridColumn: "1 / -1", display: "flex", alignItems: "start", gap: 7, lineHeight: 1.45 }}><input type="checkbox" required checked={contactForm.contactConsent} onChange={(event) => setContactForm({ ...contactForm, contactConsent: event.target.checked })}/>I agree Savitri Livings may store these contact details and contact me about this request. This does not subscribe me to marketing.</label>
              <button type="submit" style={{ border: 0, borderRadius: 8, padding: "8px 10px", color: "white", background: "#315443", cursor: "pointer" }}>Save details & personalize</button>
              {contactStatus && <span role="status" style={{ gridColumn: "1 / -1" }}>{contactStatus}</span>}
            </form>
          </details>
        </div>
      </section>
    </div>
  </main>;
}

