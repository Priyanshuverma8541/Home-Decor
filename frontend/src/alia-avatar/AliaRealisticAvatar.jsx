import React, { useEffect, useRef, useState } from "react";
import { ALIA_AVATAR_CONFIG as CFG } from "./aliaAvatarConfig";
import { aliaAvatar } from "./aliaAvatarBridge";
import { loadTalkingHead } from "./loadTalkingHead";
import { enhanceRealism } from "./realismEnhancer";
import { inferMood } from "./emotionMapper";
import { buildGenericVisemes, buildWordTimings, decodeAudio, estimateSpeechSeconds, isMostlyNonLatin, silentBuffer } from "./speechPayload";
import { buildPhonemeVisemeTimeline } from "./phonemeViseme";
import { resolveAliaModel } from "./aliaAssetCache";

function estimatedVisemes(text, ms) {
  if (isMostlyNonLatin(text)) return buildGenericVisemes(ms);
  const { words, wtimes, wdurations } = buildWordTimings(text, ms);
  const ids = { FV: "FF", MBP: "PP", SZ: "SS", CHJ: "CH", KG: "kk", TD: "DD", WQ: "U", L: "nn" };
  const events = buildPhonemeVisemeTimeline(words.map((word, i) => ({
    word, startMs: wtimes[i], endMs: wtimes[i] + wdurations[i],
  })), ms).filter((event) => event.viseme !== "rest");
  return { visemes: events.map((e) => ids[e.viseme] || e.viseme), vtimes: events.map((e) => e.t), vdurations: events.map((e) => e.duration) };
}

export default function AliaRealisticAvatar({
  modelUrl = CFG.modelUrl, className, style, onReady, onError,
  profile = {}, state = "idle", preview = false,
}) {
  const hostRef = useRef(null);
  const headRef = useRef(null);
  const callbacks = useRef({ onReady, onError });
  callbacks.current = { onReady, onError };
  const [status, setStatus] = useState("loading");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    let unregisterPlayer = () => {};
    let head;
    let speechVersion = 0;
    let releaseModel = () => {};
    const player = (payload, callbacks) => {
      let active = true;
      const finish = () => {
        if (!active) return;
        active = false;
        head.streamStop();
        callbacks.onEnd();
      };
      (async () => {
        try {
          const audio = payload.audio;
          await head.audioCtx.resume();
          let samples = audio.getChannelData(0);
          if (audio.sampleRate !== head.audioCtx.sampleRate) {
            const offline = new OfflineAudioContext(1, Math.ceil(audio.duration * head.audioCtx.sampleRate), head.audioCtx.sampleRate);
            const node = offline.createBufferSource();
            node.buffer = audio;
            node.connect(offline.destination);
            node.start();
            samples = (await offline.startRendering()).getChannelData(0);
          }
          if (!active) return;
          await head.streamStart({ waitForAudioChunks: true, lipsyncType: "visemes" },
            () => { if (active) callbacks.onStart(); }, finish);
          if (!active) { head.streamStop(); return; }
          head.streamAudio({ audio: samples, visemes: payload.visemes, vtimes: payload.vtimes, vdurations: payload.vdurations });
          head.streamNotifyEnd();
        } catch (error) {
          if (!active) return;
          active = false;
          head.streamStop();
          callbacks.onError(error);
        }
      })();
      return () => { if (active) { active = false; head.streamStop(); } };
    };
    setStatus("loading");
    setProgress(0);
    async function speak(cmd) {
      if (!head || !cmd.text) return;
      const version = ++speechVersion;
      try {
        await head.audioCtx?.resume?.();
        if (cancelled) return;
        const mood = inferMood(cmd.text).mood;
        head.setMood?.(["neutral", "happy", "sad", "angry", "fear", "disgust", "love"].includes(cmd.mood || mood) ? (cmd.mood || mood) : "neutral");
        const audio = cmd.audio ? await decodeAudio(head.audioCtx, cmd.audio) : null;
        if (cancelled || version !== speechVersion) return;
        const ms = audio ? audio.duration * 1000 : (cmd.estimatedSeconds || estimateSpeechSeconds(cmd.text)) * 1000;
        const timing = cmd.visemes?.length ? { visemes: cmd.visemes, vtimes: cmd.vtimes, vdurations: cmd.vdurations } : estimatedVisemes(cmd.text, ms);
        head.speakAudio({ audio: audio || silentBuffer(head.audioCtx, ms / 1000), ...timing });
      } catch (error) {
        console.warn("ALIA lip sync could not start", error);
      }
    }
    const command = (cmd) => {
      if (cmd.excludePlayer === player) return;
      if (cmd.type === "speak") void speak(cmd);
      else if (cmd.type === "stop") { speechVersion++; head?.stopSpeaking?.(); }
      else if (cmd.type === "mood") head?.setMood?.(cmd.mood);
      else if (cmd.type === "react") head?.speakEmoji?.(cmd.emoji);
    };
    (async () => {
      try {
        const TalkingHead = await loadTalkingHead();
        if (cancelled || !hostRef.current) return;
        head = new TalkingHead(hostRef.current, CFG.talkingHeadOptions);
        headRef.current = head;
        const model = await resolveAliaModel(modelUrl);
        releaseModel = model.release;
        if (cancelled) { releaseModel(); return; }
        await head.showAvatar({ url: model.url, body: CFG.body, avatarMood: "neutral", lipsyncLang: "en" },
          (event) => { if (!cancelled && event?.lengthComputable && event.total) setProgress(Math.round(event.loaded / event.total * 100)); });
        if (cancelled) return;
        head.start();
        enhanceRealism(head, CFG.enhance);
        if (!preview) {
          unregisterPlayer = aliaAvatar.registerAudioPlayer(player);
          unsubscribe = aliaAvatar.subscribe(command);
        }
        setStatus("ready");
        callbacks.current.onReady?.(head);
      } catch (error) {
        if (!cancelled) {
          setStatus("error");
          callbacks.current.onError?.(error);
        }
      }
    })();
    const visibility = () => { if (document.hidden) head?.stop?.(); else head?.start?.(); };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelled = true;
      unsubscribe();
      unregisterPlayer();
      document.removeEventListener("visibilitychange", visibility);
      try { head?.dispose?.(); } catch { /* already disposed */ }
      releaseModel();
      headRef.current = null;
    };
  }, [modelUrl, preview]);

  useEffect(() => {
    if (status === "ready" && headRef.current) enhanceRealism(headRef.current, CFG.enhance, profile);
  }, [profile, status]);

  useEffect(() => {
    const head = headRef.current;
    if (!head || status !== "ready") return;
    if (state === "thinking") {
      const glance = () => {
        const rect = hostRef.current?.getBoundingClientRect();
        if (rect) head.lookAt?.(rect.left + rect.width * 0.59, rect.top + rect.height * 0.43, 1200);
      };
      glance();
      let returnGlance;
      const timer = window.setInterval(() => {
        head.lookAtCamera?.(900);
        returnGlance = window.setTimeout(glance, 1600);
      }, 5000);
      return () => { window.clearInterval(timer); window.clearTimeout(returnGlance); head.lookAtCamera?.(700); };
    }
    if (state === "listening") head.lookAtCamera?.(1200);
    if (!preview) return;
    head.setMood?.(state === "speaking" ? "happy" : "neutral");
    if (state !== "speaking") { head.stopSpeaking?.(); return; }
    const play = () => head.speakAudio({
      audio: silentBuffer(head.audioCtx, 3.5),
      ...estimatedVisemes("Hello, I am ALIA. Welcome to Savitri Livings. How can I help you today?", 3500),
    });
    play();
    const timer = window.setInterval(play, 4100);
    return () => { window.clearInterval(timer); head.stopSpeaking?.(); };
  }, [state, status, preview]);

  return <div className={className} style={{ position: "relative", width: "100%", height: "100%", minHeight: 320, ...style }}
    role="img" aria-label="ALIA animated 3D avatar">
    <div ref={hostRef} style={{ position: "absolute", inset: 0, overflow: "hidden" }} />
    {status !== "ready" && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none", fontSize: 13 }} aria-live="polite">
      {status === "error" ? "3D preview unavailable" : `Loading ALIA${progress ? ` ${progress}%` : "…"}`}
    </div>}
  </div>;
}
