import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, CameraOff, ChevronDown, CircleAlert, Mic, MicOff, Minimize2, Send, Sparkles, Video, Volume2, X } from "lucide-react";
import { aliaConversation } from "../../alia/aliaClient.js";
import AliaResultActions from "../../alia/AliaResultActions.jsx";
import { useAliaAvatarSync } from "../../alia-avatar/useAliaAvatarSync.js";
import ALIAAvatarStage from "./ALIAAvatarStage.jsx";
import "./ALIAFullScreenLive.css";

const initialMessage = { role: "assistant", text: "Hi, I’m ALIA. I’m here with you. What would you like to explore?" };

export default function ALIAFullScreenLive({ open, onClose, config = {} }) {
  const [state, setState] = useState("idle");
  const [camera, setCamera] = useState(null);
  const [cameraPaused, setCameraPaused] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([initialMessage]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const busyRef = useRef(false);
  const cameraRef = useRef(null);
  const micRef = useRef(false);
  const bottomRef = useRef(null);
  const latestReply = [...messages].reverse().find((item) => item.role === "assistant")?.text || "";
  useAliaAvatarSync(state, latestReply, config.voiceRate, open);

  useEffect(() => { cameraRef.current = camera; }, [camera]);
  useEffect(() => { micRef.current = micActive; }, [micActive]);
  useEffect(() => { if (videoRef.current && camera) videoRef.current.srcObject = camera; }, [camera]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages]);
  useEffect(() => {
    if (open) return;
    micRef.current = false;
    recognitionRef.current?.stop?.();
    recognitionRef.current = null;
    window.speechSynthesis?.cancel();
    cameraRef.current?.getTracks().forEach((track) => track.stop());
    cameraRef.current = null;
    setCamera(null);
    setCameraPaused(false);
    setMicActive(false);
    setState("idle");
  }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = oldOverflow; };
  }, [open, onClose]);
  useEffect(() => () => {
    cameraRef.current?.getTracks().forEach((track) => track.stop());
    recognitionRef.current?.stop?.();
    window.speechSynthesis?.cancel();
  }, []);

  if (!open) return null;
  const name = config.displayName || "ALIA";
  const statusLabel = { idle: "Ready · Face-to-face preview", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking…", interrupted: "Reply interrupted" }[state] || "Ready";

  const stopVoice = () => {
    micRef.current = false;
    setMicActive(false);
    recognitionRef.current?.stop?.();
    recognitionRef.current = null;
    window.speechSynthesis?.cancel();
    setState("idle");
  };

  const speakBoundaryRef = useRef([]);
  const speakStartTimeRef = useRef(null);

  const speak = (text) => {
    if (!config.voiceEnabled || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = config.voiceLanguage || "en-IN";
    utterance.rate = Number(config.voiceRate) || 0.96;
    utterance.pitch = Number(config.voicePitch) || 1.04;
    speakBoundaryRef.current = [];
    speakStartTimeRef.current = performance.now();
    utterance.onboundary = (event) => {
      if (event.name === "word" || event.name === "sentence") {
        speakBoundaryRef.current.push({ charIndex: event.charIndex, t: event.elapsedTime });
      }
    };
    utterance.onstart = () => setState("speaking");
    utterance.onend = () => { if (micRef.current) { setState("listening"); setTimeout(startMic, 260); } else setState("idle"); };
    utterance.onerror = () => setState("idle");
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (raw) => {
    const message = String(raw || "").trim();
    if (!message || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setDraft("");
    setState("thinking");
    const history = messages.slice(-8).map((item) => ({ role: item.role === "assistant" ? "model" : "user", text: item.text }));
    setMessages((items) => [...items, { role: "user", text: message }].slice(-14));
    try {
      const data = await aliaConversation({ message, history, pagePath: "/", mode: "face-to-face-preview", saveConversation: localStorage.getItem("sl_ai_learning_consent") === "true" });
      const reply = data.answer || "I’m here. Could you tell me a little more?";
      setMessages((items) => [...items, { role: "assistant", text: reply, links: data.links || [], proposals: data.proposals || [] }].slice(-14));
      if (micRef.current) speak(reply); else setState("idle");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "I couldn’t reach the Savitri AI service. Please try again.");
      setState("idle");
    } finally { busyRef.current = false; setBusy(false); }
  };

  function startMic() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setError("Speech recognition isn’t available here. You can still type to ALIA."); stopVoice(); return; }
    const recognizer = new Recognition();
    recognizer.lang = config.voiceLanguage || "en-IN";
    recognizer.continuous = false;
    recognizer.interimResults = true;
    recognitionRef.current = recognizer;
    recognizer.onstart = () => { setState("listening"); setMicActive(true); };
    recognizer.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      const text = result?.[0]?.transcript?.trim() || "";
      if (text) setDraft(text);
      if (result?.isFinal && text) { recognizer.stop(); sendMessage(text); }
    };
    recognizer.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") { setError("Allow microphone access in your browser to speak with ALIA."); stopVoice(); }
      else if (!['no-speech', 'aborted'].includes(event.error)) setError("The microphone stopped. Try again or type your message.");
    };
    recognizer.onend = () => { if (micRef.current && !busyRef.current && state !== "speaking") setMicActive(true); };
    try { recognizer.start(); setMicActive(true); setState("listening"); }
    catch { setError("The microphone couldn’t start. Check browser permissions and try again."); stopVoice(); }
  }

  const toggleMic = () => {
    if (micRef.current) { stopVoice(); return; }
    micRef.current = true;
    setMicActive(true);
    setError("");
    startMic();
  };
  const toggleCamera = async () => {
    if (camera) { camera.getTracks().forEach((track) => track.stop()); setCamera(null); setCameraPaused(false); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setError("Camera access requires a secure HTTPS page and a supported browser."); return; }
    try { const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false }); setCamera(stream); setCameraPaused(false); setError(""); }
    catch (cameraError) { setError(cameraError.name === "NotAllowedError" ? "Camera permission was declined. ALIA can still talk by voice or text." : "The camera could not start. Check that another app isn’t using it."); }
  };
  const togglePause = () => {
    if (!camera) return;
    const next = !cameraPaused;
    camera.getVideoTracks().forEach((track) => { track.enabled = !next; });
    setCameraPaused(next);
  };
  const interrupt = () => { window.speechSynthesis?.cancel(); setState("interrupted"); setTimeout(() => setState(micRef.current ? "listening" : "idle"), 450); };
  const endSession = () => { stopVoice(); cameraRef.current?.getTracks().forEach((track) => track.stop()); cameraRef.current = null; setCamera(null); setCameraPaused(false); onClose?.(); };
  const submit = (event) => { event.preventDefault(); sendMessage(draft); };

  return createPortal(<div className="alia-live" role="dialog" aria-modal="true" aria-label={`${name} face-to-face live mode`}>
    <header className="alia-live-top">
      <div className="alia-live-brand"><span className="alia-live-mark"><Sparkles size={17}/></span><span><strong>{name}</strong><small>SAVITRI LIVINGS · LIVE</small></span></div>
      <div className={`alia-live-status is-${state}`}><i/>{statusLabel}</div>
      <button type="button" className="alia-live-icon-btn" onClick={onClose} aria-label="Minimize face-to-face mode" title="Minimize"><Minimize2 size={18}/></button>
      <button type="button" className="alia-live-icon-btn is-close" onClick={endSession} aria-label="End ALIA live session" title="End session"><X size={21}/></button>
    </header>

    <main className="alia-live-layout">
      <section className={`alia-live-stage is-${state}`} aria-label="ALIA portrait expression preview">
        <div className="alia-live-stage-grid" aria-hidden="true" />
        <div className="alia-live-aura" aria-hidden="true" />
        <ALIAAvatarStage state={state} config={config} text={latestReply} voiceRate={config.voiceRate}
          boundaries={speakBoundaryRef.current} speakStartTime={speakStartTimeRef.current}/>
        <div className="alia-live-stage-caption"><b>{name}</b><span>REAL-TIME 3D CHARACTER · {state.toUpperCase()}</span></div>
        <div className="alia-live-wave" aria-hidden="true">{Array.from({ length: 35 }, (_, index) => <i key={index} style={{ "--n": (index * 7 % 13) + 3 }} />)}</div>
        {camera && <div className="alia-live-user-video"><video ref={videoRef} autoPlay playsInline muted className={cameraPaused ? "is-paused" : ""}/>{cameraPaused && <span><Video size={14}/> Camera paused</span>}<small>YOU · {cameraPaused ? "PAUSED" : "CAMERA ON"}</small></div>}
        {!camera && <div className="alia-live-camera-hint"><Camera size={15}/> Camera is off</div>}
        <div className="alia-live-transcript" aria-live="polite">
          {messages.slice(-3).map((item, index) => <article key={`${index}-${item.role}`} className={`is-${item.role}`}><b>{item.role === "assistant" ? name : "YOU"}</b><span>{item.text}</span><AliaResultActions links={item.links} proposals={item.proposals} /></article>)}
          <div ref={bottomRef}/>
        </div>
      </section>

      <aside className="alia-live-side">
        <div className="alia-live-session-card"><span className="alia-live-session-dot"/><span><small>SESSION</small><b>{statusLabel}</b></span><Volume2 size={18}/></div>
        <div className="alia-live-side-copy"><span className="alia-live-eyebrow">FACE-TO-FACE PREVIEW</span><h1>Here with you,<br/><em>in real time.</em></h1><p>Talk by voice or text. Turn on your camera when you choose to share a local preview.</p></div>
        <div className="alia-live-privacy"><CircleAlert size={17}/><p><b>Privacy in this preview</b><br/>Camera video stays in this browser and is not sent to ALIA. Visual understanding and camera-to-AI sharing are on the roadmap.</p></div>
        <div className="alia-live-controls" aria-label="Call controls">
          <button type="button" className={`alia-live-control ${micActive ? "is-on" : ""}`} onClick={toggleMic} aria-label={micActive ? "Turn microphone off" : "Turn microphone on"} title={micActive ? "Turn microphone off" : "Turn microphone on"}>{micActive ? <Mic size={19}/> : <MicOff size={19}/>}<small>{micActive ? "Mic on" : "Mic off"}</small></button>
          <button type="button" className={`alia-live-control ${camera ? "is-on" : ""}`} onClick={toggleCamera} aria-label={camera ? "Turn camera off" : "Turn camera on"} title={camera ? "Turn camera off" : "Turn camera on"}>{camera ? <Video size={19}/> : <CameraOff size={19}/>}<small>{camera ? "Camera on" : "Camera off"}</small></button>
          {camera && <button type="button" className={`alia-live-control ${cameraPaused ? "is-paused" : ""}`} onClick={togglePause} aria-label={cameraPaused ? "Resume camera" : "Pause camera"} title={cameraPaused ? "Resume camera" : "Pause camera"}>{cameraPaused ? <Camera size={19}/> : <ChevronDown size={19}/>}<small>{cameraPaused ? "Resume" : "Pause"}</small></button>}
          {state === "speaking" && <button type="button" className="alia-live-interrupt" onClick={interrupt}>Interrupt ALIA</button>}
          <button type="button" className="alia-live-end" onClick={endSession} aria-label="End live session"><X size={20}/></button>
        </div>
        <form className="alia-live-composer" onSubmit={submit}><input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1800} placeholder="Ask ALIA anything…" aria-label="Message ALIA in live mode"/><button type="submit" disabled={busy || !draft.trim()} aria-label="Send message"><Send size={17}/></button></form>
        {error && <p className="alia-live-error" role="alert">{error}</p>}
        <small className="alia-live-footnote">Voice processing uses your browser’s speech services. This preview does not record the session.</small>
      </aside>
    </main>
  </div>, document.body);
}
