import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Bot, LoaderCircle, Mic, MicOff, Sparkles, Video, Volume2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { livingsAIAPI } from "../../services/api.js";
import { aliaConversation } from "../../alia/aliaClient.js";
import { runAliaVoiceTurn } from "../../alia/aliaVoiceTurn.js";
import AliaResultActions from "../../alia/AliaResultActions.jsx";
import { ALIA_CHARACTER_IDENTITY } from "./aliaIdentity.js";
import { cancelAliaSpeech, prepareAliaVoice, speakAlia } from "../../alia-avatar/aliaSpeech.js";
import { ALIA_PHASE, useAliaEngagement } from "../../alia-avatar/useAliaEngagement.js";
import "./ALIAAgent.css";

const ALIAAvatarStage = lazy(() => import("./ALIAAvatarStage.jsx"));
const DEFAULT_CONFIG = { enabled: true, homepageEnabled: true, displayName: ALIA_CHARACTER_IDENTITY.name, welcomeMessage: "Hi, I’m ALIA. What would you like to explore today?", avatarProfile: ALIA_CHARACTER_IDENTITY.appearance, voiceEnabled: true, voiceLanguage: "en-IN", voiceRate: 0.96, voicePitch: 1.04 };
const starters = ["What can I do on Savitri Livings?", "Help me find something", "Where should I start?"];

function DeferredAvatar(props) {
  const target = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle, timer, observer;
    const schedule = () => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(() => setReady(true), { timeout:1200 });
      else timer = window.setTimeout(() => setReady(true), 150);
    };
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { observer.disconnect(); schedule(); } }, { rootMargin:"100px" });
      observer.observe(target.current);
    } else schedule();
    return () => { observer?.disconnect(); if (idle) window.cancelIdleCallback(idle); if (timer) window.clearTimeout(timer); };
  }, []);
  return <div ref={target} className="alia-avatar-deferred">
    {ready ? <Suspense fallback={<div className="alia-avatar-loading" aria-hidden="true"/>}><ALIAAvatarStage {...props}/></Suspense>
      : <div className="alia-avatar-loading" role="status" aria-label="Loading ALIA avatar"/>}
  </div>;
}

export default function ALIAAgent({ section, settings = {}, sectionStyle = {} }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ready");
  const [error, setError] = useState("");
  const [saveConversation, setSaveConversation] = useState(() => localStorage.getItem("sl_ai_learning_consent") === "true");
  const [requestPending, setRequestPending] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const cameraStream = useRef(null);
  const cameraVideo = useRef(null);
  const cameraRequest = useRef(0);
  const recognitionRef = useRef(null);
  const startRecognitionRef = useRef(null);
  const voiceActiveRef = useRef(false);
  const busyRef = useRef(false);
  const speakingRef = useRef(false);
  const voiceTurnRef = useRef(null);
  const welcomedRef = useRef(false);
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    livingsAIAPI.publicConfig().then(({ data }) => { if (active) setConfig((current) => ({ ...current, ...(data.config || {}) })); }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const list = endRef.current?.parentElement;
    if (list && messages.length) list.scrollTop = list.scrollHeight;
  }, [messages, status]);
  const engagement = useAliaEngagement({ waiting: requestPending, speaking: status === "speaking", preparing: status === "thinking" && !requestPending, voice: false, config });
  const thinkingLabel = engagement.label;
  const stageStatus = engagement.phase === ALIA_PHASE.SPEAKING ? "speaking" : engagement.phase === ALIA_PHASE.THINKING ? "thinking" : status;
  const latestReply = [...messages].reverse().find((item) => item.role === "assistant")?.text || "";
  const speak = useCallback((text) => {
    speakAlia(text, config, {
      onPreparing: () => { speakingRef.current = true; setStatus("thinking"); },
      onStart: () => { speakingRef.current = true; setStatus("speaking"); },
      onEnd: () => {
        speakingRef.current = false;
        if (voiceActiveRef.current) { setStatus("listening"); window.setTimeout(() => startRecognitionRef.current?.(), 240); }
        else setStatus("ready");
      },
    });
  }, [config]);

  const send = async (value, { speakReply = false } = {}) => {
    const message = String(value || "").trim();
    if (!message || busyRef.current) return;
    busyRef.current = true;
    setRequestPending(true);
    setError("");
    setStatus("thinking");
    const history = messages.slice(-8).map((item) => ({ role: item.role === "assistant" ? "model" : "user", text: item.text }));
    setMessages((items) => [...items, { role: "user", text: message }].slice(-14));
    setQuery("");
    try {
      if (speakReply && voiceActiveRef.current) {
        const controller = new AbortController();
        voiceTurnRef.current = controller;
        speakingRef.current = true;
        const replyId = "voice-" + Date.now();
        const data = await runAliaVoiceTurn({ message, history, pagePath:"/", saveConversation }, config, {
          onSpeaking:() => setStatus("speaking"),
          onText:(text) => setMessages(items => items.some(item => item.id === replyId)
            ? items.map(item => item.id === replyId ? { ...item, text } : item)
            : [...items, { id:replyId, role:"assistant", text }].slice(-14))
        }, controller.signal);
        if (controller.signal.aborted) return;
        if (data) setMessages(items => items.map(item => item.id === replyId ? { ...item, references:data.references || [], links:data.links || [], proposals:data.proposals || [] } : item));
        voiceTurnRef.current = null;
        speakingRef.current = false;
        return;
      }
      const data = await aliaConversation({ message, history, pagePath: "/", saveConversation });
      const answer = data.answer || "I couldn’t find an answer just yet. Could you tell me a little more?";
      setMessages((items) => [...items, { role: "assistant", text: answer, references: data.references || [], links: data.links || [], proposals: data.proposals || [] }].slice(-14));
      if (speakReply && voiceActiveRef.current) speak(answer); else setStatus("ready");
    } catch (requestError) {
      voiceTurnRef.current = null; speakingRef.current = false;
      setError(requestError.response?.data?.message || "I can’t reach the Savitri assistant service right now. Please try again in a moment.");
      setStatus("ready");
    } finally {
      busyRef.current = false;
      setRequestPending(false);
      if (voiceActiveRef.current && !speakingRef.current) { setStatus("listening"); window.setTimeout(() => startRecognitionRef.current?.(), 350); }
    }
  };

  const startVoice = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { voiceActiveRef.current = false; setStatus("ready"); setError("Voice input isn’t available in this browser. You can still type to ALIA."); return; }
    const recognition = new Recognition();
    recognition.lang = config.voiceLanguage || "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    recognition.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      const transcript = result?.[0]?.transcript?.trim();
      if (transcript) setQuery(transcript);
      if (result?.isFinal && transcript) { recognition.stop(); send(transcript, { speakReply: true }); }
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") { voiceActiveRef.current = false; setStatus("ready"); setError("Please allow microphone access in your browser to talk with ALIA."); }
      else if (event.error !== "no-speech" && event.error !== "aborted") setError("Voice input stopped. You can try again or type your message.");
    };
    recognition.onend = () => { if (voiceActiveRef.current && !busyRef.current && !speakingRef.current) window.setTimeout(() => startRecognitionRef.current?.(), 350); };
    try { recognition.start(); setStatus("listening"); } catch { voiceActiveRef.current = false; setStatus("ready"); setError("The microphone could not start. Check browser permissions and try again."); }
  };
  startRecognitionRef.current = () => { if (voiceActiveRef.current && !busyRef.current && !speakingRef.current) startVoice(); };

  const toggleVoice = () => {
    if (!config.voiceEnabled) { setError("Voice interaction is turned off by the Savitri administrator."); return; }
    if (voiceActiveRef.current) { voiceActiveRef.current = false; voiceTurnRef.current?.abort(); voiceTurnRef.current = null; recognitionRef.current?.stop(); cancelAliaSpeech(); speakingRef.current = false; setStatus("ready"); setQuery(""); return; }
    prepareAliaVoice(config); voiceActiveRef.current = true; setError("");
    if (!welcomedRef.current) {
      welcomedRef.current = true; speakingRef.current = true; setStatus("speaking");
      speakAlia("Hi, I’m ALIA. What can I help you with today?", { ...config, fastSpeech:true }, {
        onEnd:() => { speakingRef.current = false; if (voiceActiveRef.current) { setStatus("listening"); window.setTimeout(() => startRecognitionRef.current?.(), 300); } }
      });
    } else startVoice();
  };
  const interruptVoice = () => {
    voiceTurnRef.current?.abort(); voiceTurnRef.current = null;
    cancelAliaSpeech(); speakingRef.current = false;
    setStatus("listening");
    window.setTimeout(() => startRecognitionRef.current?.(), 350);
  };
  const submit = (event) => { event.preventDefault(); send(query, { speakReply: voiceActiveRef.current }); };
  useEffect(() => () => { voiceActiveRef.current = false; voiceTurnRef.current?.abort(); recognitionRef.current?.stop(); cancelAliaSpeech(); }, []);
  useEffect(() => {
    if (cameraOn && cameraVideo.current) cameraVideo.current.srcObject = cameraStream.current;
  }, [cameraOn]);
  useEffect(() => () => {
    cameraRequest.current += 1;
    cameraStream.current?.getTracks().forEach((track) => track.stop());
  }, []);
  const toggleCamera = async () => {
    if (cameraOn) {
      cameraRequest.current += 1;
      cameraStream.current?.getTracks().forEach((track) => track.stop());
      cameraStream.current = null; setCameraOn(false); return;
    }
    if (!navigator.mediaDevices?.getUserMedia) { setError("Camera preview is unavailable in this browser."); return; }
    const request = ++cameraRequest.current;
    setCameraBusy(true); setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video:true, audio:false });
      if (request !== cameraRequest.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      cameraStream.current = stream; setCameraOn(true);
    } catch { setError("Camera access was unavailable. You can continue chatting without it."); }
    finally { setCameraBusy(false); }
  };

  if (config.enabled === false || config.homepageEnabled === false) return null;
  const name = config.displayName || "ALIA";
  const configuredTitle = settings.title || section?.title || "";
  const title = /livings\s*ai/i.test(configuredTitle) ? `Meet ${name}` : configuredTitle || `Meet ${name}`;
  const languageNames = { "en-IN": "English (India)", "hi-IN": "Hindi / Hinglish", "en-US": "English (US)" };

  return <section className="alia-home" aria-labelledby="alia-home-title" style={sectionStyle}>
    <div className="alia-home-backdrop" aria-hidden="true" />
    <div className="alia-home-main">
      <div className="alia-home-identity">
        <span className="alia-home-kicker"><Sparkles size={14} /> SAVITRI LIVINGS · YOUR AI COMPANION</span>
        <h2 id="alia-home-title">{title}</h2>
        <p>{settings.description || section?.description || "Ask a question, explore the platform, or simply say hello."}</p>
        <div className={`alia-home-presence is-${status}`}><span className="alia-presence-dot" />{status === "listening" ? "Listening to you" : status === "thinking" ? `${name} is thinking` : status === "speaking" ? `${name} is speaking` : `${name} is here`}</div>
        <div className={`alia-avatar-frame is-${status}`}>
          <div className="alia-avatar-aura" />
          <DeferredAvatar state={stageStatus} config={config} className="alia-avatar-compact-stage" text={latestReply} voiceRate={config.voiceRate} />
          <div className="alia-avatar-label"><b>{name}</b><span>AI ASSISTANT</span></div>
          <div className="alia-voice-wave" aria-hidden="true">{Array.from({ length: 19 }, (_, index) => <i key={index} style={{ "--bar": (index % 5) + 1 }} />)}</div>
        </div>
      </div>
      <div className="alia-conversation">
        <header className="alia-conversation-head"><div><span className="alia-conversation-symbol"><Bot size={18} /></span><div><strong>Talk to {name}</strong><small>Ask anything about Savitri Livings</small></div></div><span className="alia-online"><i /> READY</span></header>
        <div className="alia-self-preview">
          {cameraOn && <video ref={cameraVideo} autoPlay playsInline muted aria-label="Your local camera preview"/>}
          <div><strong>Your camera</strong><small>Optional local preview · video stays on this device</small></div>
          <button type="button" onClick={toggleCamera} disabled={cameraBusy}><Video size={15}/>{cameraBusy ? "Starting…" : cameraOn ? "Turn off" : "Enable"}</button>
        </div>
        <div className="alia-message-list" aria-live="polite">
          {!messages.length ? <div className="alia-welcome"><span className="alia-sparkle">✦</span><h2>{config.welcomeMessage || DEFAULT_CONFIG.welcomeMessage}</h2><p>We can chat about Savitri Livings, find a place to start, or explore what interests you.</p><div>{starters.map((starter) => <button type="button" key={starter} onClick={() => send(starter)}>{starter}<ArrowRight size={13} /></button>)}</div></div> : messages.map((item, index) => <article key={`${index}-${item.role}`} className={`alia-message is-${item.role}`}><span>{item.role === "assistant" ? name : "YOU"}</span><p>{item.text}</p><AliaResultActions links={item.links} proposals={item.proposals} /></article>)}
          {status === "thinking" && <div className="alia-thinking"><LoaderCircle size={14} /> {thinkingLabel}</div>}
          <div ref={endRef} />
        </div>
        {error && <p className="alia-error" role="alert">{error}</p>}
        <form className="alia-composer" onSubmit={submit}>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={status === "listening" ? "I’m listening…" : "Message ALIA…"} aria-label={`Message ${name}`} maxLength={1800} />
          {config.voiceEnabled !== false && <button type="button" className={`alia-mic ${status === "listening" || status === "speaking" ? "is-active" : ""}`} onClick={toggleVoice} aria-label={voiceActiveRef.current ? "Stop voice conversation" : "Start voice conversation"} title={voiceActiveRef.current ? "Stop voice conversation" : "Start voice conversation"}>{voiceActiveRef.current ? <MicOff size={17} /> : <Mic size={17} />}</button>}
          <button type="submit" className="alia-send" aria-label="Send to ALIA" disabled={!query.trim() || status === "thinking"}><ArrowRight size={17} /></button>
        </form>
        <label className="alia-privacy-note" style={{ display:"flex", alignItems:"flex-start", gap:7, cursor:"pointer" }}><input type="checkbox" checked={saveConversation} onChange={(event) => { setSaveConversation(event.target.checked); localStorage.setItem("sl_ai_learning_consent", String(event.target.checked)); }}/>Let Savitri save my questions and ALIA’s answers for up to 90 days to improve its help. Contact details in chat text are removed when possible.</label>
        <div className="alia-conversation-footer"><span><Volume2 size={13} /> Voice language · {languageNames[config.voiceLanguage] || "English (India)"}</span>{status === "speaking" && <button type="button" onClick={interruptVoice}>Interrupt & listen</button>}<button type="button" className="alia-live-launch" onClick={() => window.dispatchEvent(new Event("savitri:open-alia"))}><Video size={14}/> Face-to-face live</button><button type="button" onClick={() => navigate("/livings-ai", { state: { from: "/" } })}>Open full conversation <ArrowRight size={13} /></button></div>
        <small className="alia-privacy-note">Microphone audio is processed by the speech service provided by your browser. Text chat uses Savitri Livings AI.</small>
      </div>
    </div>
  </section>;
}
