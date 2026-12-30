import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUp, Camera, CameraOff, Expand, Mic, MicOff, Minimize2, Sparkles, Square, Volume2, X } from "lucide-react";
import { aliaConversation } from "../../alia/aliaClient.js";
import { runAliaVoiceTurn } from "../../alia/aliaVoiceTurn.js";
import AliaResultActions from "../../alia/AliaResultActions.jsx";
import { cancelAliaSpeech, prepareAliaVoice, speakAlia } from "../../alia-avatar/aliaSpeech.js";
import ALIAAvatarStage from "./ALIAAvatarStage.jsx";
import "./ALIAFullScreenLive.css";

const greeting = "Hi, I’m ALIA, your Savitri Livings assistant. What can I help you with today?";

export default function ALIAFullScreenLive({ open, onClose, config = {}, initialMessage = "", initialVoice = false, initialSubmit = false }) {
  const name = config.displayName || "ALIA";
  const [messages, setMessages] = useState([{ role:"assistant", text:config.welcomeMessage || greeting }]);
  const [draft, setDraft] = useState("");
  const [phase, setPhase] = useState("idle");
  const [expanded, setExpanded] = useState(false);
  const [mic, setMic] = useState(false);
  const [camera, setCamera] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const micRef = useRef(false), busyRef = useRef(false), openRef = useRef(open);
  const recognition = useRef(null), stream = useRef(null), video = useRef(null);
  const timer = useRef(null), session = useRef(0), list = useRef(null), input = useRef(null), dialog = useRef(null);
  const startRef = useRef(null);
  const turn = useRef(null);
  const welcomed = useRef(false);
  const submittedInitialMessage = useRef("");

  const stopMic = () => {
    micRef.current = false; setMic(false);
    clearTimeout(timer.current);
    const current = recognition.current;
    recognition.current = null;
    if (current) { current.onend = null; current.abort(); }
  };
  const stopCamera = () => {
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null; setCamera(null);
  };
  useEffect(() => {
    openRef.current = open;
    if (open) {
      setExpanded(false);
      if (initialMessage) setDraft(initialMessage);
      else input.current?.focus();
      return;
    }
    session.current++;
    turn.current?.abort(); turn.current = null;
    stopMic(); stopCamera(); cancelAliaSpeech();
    busyRef.current = false; setBusy(false); setPhase("idle"); setExpanded(false); setError("");
  }, [open, initialMessage]);
  useEffect(() => () => {
    openRef.current = false; session.current++;
    turn.current?.abort(); turn.current = null;
    clearTimeout(timer.current);
    if (recognition.current) { recognition.current.onend = null; recognition.current.abort(); }
    stream.current?.getTracks().forEach(track => track.stop());
    cancelAliaSpeech();
  }, []);
  useEffect(() => { if (video.current) video.current.srcObject = camera; }, [camera, expanded]);
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [messages, phase, open]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const key = event => {
      if (event.key === "Escape") onClose?.();
      if (event.key !== "Tab" || !expanded) return;
      const elements = [...(dialog.current?.querySelectorAll("button:not(:disabled), input:not(:disabled), a[href]") || [])];
      if (!elements.length) return;
      if (event.shiftKey && document.activeElement === elements[0]) { event.preventDefault(); elements.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === elements.at(-1)) { event.preventDefault(); elements[0].focus(); }
    };
    const overflow = document.body.style.overflow;
    if (expanded) document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = overflow; if (!openRef.current) previous?.focus?.(); };
  }, [open, expanded, onClose]);

  function resumeListening() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => startRef.current?.(), 300);
  }
  function startListening() {
    if (!openRef.current || !micRef.current || busyRef.current || recognition.current) return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { stopMic(); setPhase("idle"); setError("Voice input is unavailable in this browser. You can still type."); return; }
    const r = new Recognition();
    r.lang = config.voiceLanguage || "en-IN"; r.continuous = false; r.interimResults = true;
    recognition.current = r;
    r.onstart = () => setPhase("listening");
    r.onresult = event => {
      const result = event.results[event.results.length - 1];
      const text = result?.[0]?.transcript?.trim();
      if (text) setDraft(text);
      if (result?.isFinal && text) {
        r.onend = null; recognition.current = null; r.stop();
        void send(text);
      }
    };
    r.onerror = event => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        stopMic(); setPhase("idle"); setError("Allow microphone access in your browser to talk to ALIA.");
      } else if (!["no-speech", "aborted"].includes(event.error)) {
        stopMic(); setPhase("idle"); setError("Voice input stopped. Try the microphone again or type.");
      }
    };
    r.onend = () => {
      if (recognition.current === r) recognition.current = null;
      if (micRef.current && !busyRef.current) resumeListening();
    };
    try { r.start(); } catch { recognition.current = null; stopMic(); setPhase("idle"); setError("The microphone could not start."); }
  }
  startRef.current = startListening;

  async function send(raw) {
    const message = String(raw || "").trim();
    if (!message || busyRef.current) return;
    // A typed message may be sent while recognition is still listening.
    // Stop capture before playing the reply so it cannot hear ALIA herself.
    if (recognition.current) {
      const current = recognition.current;
      recognition.current = null;
      current.onend = null;
      current.abort();
    }
    cancelAliaSpeech();
    const id = session.current;
    busyRef.current = true; setBusy(true); setError(""); setDraft(""); setPhase("thinking");
    const history = messages.slice(-8).map(item => ({ role:item.role === "assistant" ? "model" : "user", text:item.text }));
    setMessages(items => [...items, { role:"user", text:message }].slice(-40));
    try {
      if (micRef.current) {
        const controller = new AbortController();
        turn.current = controller;
        const replyId = "voice-" + id + "-" + Date.now();
        const data = await runAliaVoiceTurn({ message, history, pagePath:window.location.pathname,
          mode:"face-to-face", saveConversation:localStorage.getItem("sl_ai_learning_consent") === "true" }, config, {
          onSpeaking:() => setPhase("speaking"),
          onText:(text) => setMessages(items => {
            const existing = items.find(item => item.id === replyId);
            return existing ? items.map(item => item.id === replyId ? { ...item, text } : item)
              : [...items, { id:replyId, role:"assistant", text }].slice(-40);
          })
        }, controller.signal);
        if (controller.signal.aborted || id !== session.current) return;
        if (data) setMessages(items => items.map(item => item.id === replyId ? { ...item, links:data.links, proposals:data.proposals } : item));
        turn.current = null;
        setPhase(micRef.current ? "listening" : "idle");
        if (micRef.current) resumeListening();
        return;
      }
      const data = await aliaConversation({ message, history, pagePath:window.location.pathname, mode:"face-to-face", saveConversation:localStorage.getItem("sl_ai_learning_consent") === "true" });
      if (id !== session.current || !openRef.current) return;
      const answer = data.answer || "Could you tell me a little more?";
      setMessages(items => [...items, { role:"assistant", text:answer, links:data.links, proposals:data.proposals }].slice(-40));
      if (micRef.current) {
        speakAlia(answer, config, {
          onPreparing:() => setPhase("thinking"),
          onStart:() => setPhase("speaking"),
          onEnd:() => { if (micRef.current) { setPhase("listening"); resumeListening(); } else setPhase("idle"); }
        });
      } else setPhase("idle");
    } catch (e) {
      if (id !== session.current) return;
      setError(e.response?.data?.message || "I couldn’t reach the assistant service. Please try again.");
      setPhase("idle");
      if (micRef.current) resumeListening();
    } finally {
      if (id === session.current) { busyRef.current = false; setBusy(false); }
    }
  }
  function toggleMic() {
    if (micRef.current) { turn.current?.abort(); turn.current = null; stopMic(); cancelAliaSpeech(); setPhase("idle"); return; }
    if (config.voiceEnabled === false) { setError("Voice is currently disabled by the administrator."); return; }
    prepareAliaVoice(config); micRef.current = true; setMic(true); setExpanded(true); setError("");
    if (!busyRef.current && !welcomed.current) {
      welcomed.current = true;
      speakAlia("Hi, I’m ALIA. What can I help you with today?", { ...config, voiceEnabled:true, fastSpeech:true }, {
        onStart:() => setPhase("speaking"),
        onEnd:() => { if (micRef.current) { setPhase("listening"); resumeListening(); } }
      });
    } else if (!busyRef.current) startListening();
  }
  useEffect(() => {
    if (!open) { submittedInitialMessage.current = ""; return; }
    const message = String(initialMessage || "").trim();
    if (!message) return;
    setDraft(message);
    if (!initialSubmit || submittedInitialMessage.current === message) return;
    const timerId = window.setTimeout(() => {
      submittedInitialMessage.current = message;
      void send(message);
    }, 80);
    return () => window.clearTimeout(timerId);
  }, [open, initialMessage, initialSubmit]);
  const initialVoiceStarted = useRef(false);
  useEffect(() => {
    if (!open) { initialVoiceStarted.current = false; return; }
    if (!initialVoice || initialVoiceStarted.current) return;
    initialVoiceStarted.current = true;
    const timerId = window.setTimeout(() => toggleMic(), 160);
    return () => window.clearTimeout(timerId);
  }, [open, initialVoice]);
  function interrupt() {
    turn.current?.abort(); turn.current = null;
    cancelAliaSpeech();
    setPhase(micRef.current ? "listening" : "idle");
    if (micRef.current) resumeListening();
  }
  async function toggleCamera() {
    if (stream.current) { stopCamera(); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setError("Camera preview is unavailable in this browser."); return; }
    const id = session.current;
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:"user" }, audio:false });
      if (id !== session.current || !openRef.current) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media; setCamera(media); setExpanded(true); setError("");
    } catch { setError("Camera access was unavailable. You can continue by voice or text."); }
  }

  if (!open) return null;
  const labels = { idle:"Ready to help", listening:"Listening to you", thinking:"Preparing your answer", speaking:"Speaking", };
  return createPortal(<div className={"alia-dock-overlay" + (expanded ? " is-expanded" : "")} onMouseDown={event => { if (event.target === event.currentTarget) onClose?.(); }}>
    <div ref={dialog} className={"alia-dock" + (expanded ? " is-expanded" : "")} role="dialog" aria-label={name + " assistant"} aria-modal={expanded ? "true" : undefined}>
      <section className={"alia-dock-portrait" + (!expanded ? " is-mini" : "")} aria-label="Live ALIA avatar">
        <ALIAAvatarStage state={phase} config={config} text={[...messages].reverse().find(m => m.role === "assistant")?.text || ""} voiceRate={config.voiceRate}/>
        <div className="alia-dock-portrait-label"><span className={"alia-dock-dot is-" + phase}/>{name} · {labels[phase]}</div>
        {camera && <video className="alia-dock-camera" ref={video} autoPlay playsInline muted aria-label="Your local camera preview"/>}
      </section>
      <section className="alia-dock-panel">
        <header className="alia-dock-header"><div className="alia-dock-brand"><span><Sparkles size={19}/></span><div><strong>{name}</strong><small>Savitri Livings assistant</small></div></div>
          <button type="button" onClick={() => setExpanded(v => !v)} aria-label={expanded ? "Collapse avatar" : "Expand avatar"} title={expanded ? "Collapse avatar" : "Expand avatar"}>{expanded ? <Minimize2 size={18}/> : <Expand size={18}/>}</button>
          <button type="button" onClick={onClose} aria-label="Close ALIA"><X size={20}/></button>
        </header>
        <div className="alia-dock-status" role="status"><span className={"alia-dock-dot is-" + phase}/>{labels[phase]}</div>
        <div className="alia-dock-messages" ref={list} aria-live="polite">
          {messages.map((item, index) => <article key={index} className={"is-" + item.role}>
            <small>{item.role === "assistant" ? name : "You"}</small><p>{item.text}</p>
            <AliaResultActions links={item.links} proposals={item.proposals}/>
          </article>)}
          {busy && <div className="alia-dock-typing" aria-label="ALIA is thinking"><i/><i/><i/></div>}
        </div>
        {error && <p className="alia-dock-error" role="alert">{error}</p>}
        <div className="alia-dock-actions">
          <button type="button" className={mic ? "is-on" : ""} onClick={toggleMic}>{mic ? <MicOff size={16}/> : <Mic size={16}/>} {mic ? "Stop voice" : "Talk to ALIA"}</button>
          {expanded && <button type="button" onClick={toggleCamera}>{camera ? <CameraOff size={16}/> : <Camera size={16}/>} {camera ? "Camera off" : "Camera on"}</button>}
          {phase === "speaking" && <button type="button" onClick={interrupt}><Square size={14}/> Stop reply</button>}
        </div>
        <form className="alia-dock-compose" onSubmit={event => { event.preventDefault(); void send(draft); }}>
          <input ref={input} value={draft} onChange={event => setDraft(event.target.value)} maxLength={1800} placeholder="Ask ALIA a question…" aria-label="Message ALIA"/>
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Send message"><ArrowUp size={19}/></button>
        </form>
        <p className="alia-dock-disclaimer"><Volume2 size={13}/> ALIA is AI and can make mistakes. Voice input uses your browser’s speech service. Camera preview stays on this device.</p>
      </section>
    </div>
  </div>, document.body);
}
