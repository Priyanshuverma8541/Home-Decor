import { aliaAvatar } from "./aliaAvatarBridge";
import { estimateSpeechSeconds } from "./speechPayload";

let context;
let enginePromise;
let engineReady = false;
let generation = 0;
let source;
let cancelPlayer;

function withTimeout(promise, milliseconds) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Voice loading timed out")), milliseconds); }),
  ]).finally(() => clearTimeout(timer));
}

// Call from the voice button's click handler to unlock browser audio.
export function prepareAliaVoice(config = {}) {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    context ||= new Audio();
    if (context.state === "suspended") void context.resume().catch(() => {});
    // Warm the local model after an explicit voice action. Browser speech can
    // answer immediately while the first model download completes.
    if (/^en(?:-|$)/i.test(config.voiceLanguage || "en-IN")) void getEngine().catch(() => {});
  } catch { /* Browser speech remains available. */ }
}

async function getEngine(onProgress) {
  if (!context) prepareAliaVoice();
  if (!context) throw new Error("Web Audio unavailable");
  if (!enginePromise) {
    const base = new URL(import.meta.env.BASE_URL + "alia-avatar/headtts/", window.location.origin).href;
    enginePromise = (async () => {
      const { HeadTTS } = await import(/* @vite-ignore */ base + "modules/headtts.mjs");
      const engine = new HeadTTS({
        audioCtx: context,
        endpoints: ["webgpu", "wasm"],
        dtypeWebgpu: "q8f16",
        dictionaryURL: base + "dictionaries/",
        defaultVoice: "af_bella",
        defaultLanguage: "en-us",
      });
      try { await withTimeout(engine.connect(null, onProgress), 120000); }
      catch (error) { engine.ww?.terminate(); throw error; }
      if (!engine.isConnected) throw new Error("HeadTTS unavailable");
      engineReady = true;
      return engine;
    })().catch((error) => { enginePromise = null; throw error; });
  }
  return enginePromise;
}

export function cancelAliaSpeech() {
  generation++;
  cancelPlayer?.();
  cancelPlayer = null;
  if (source) {
    try { source.onended = null; source.stop(); source.disconnect(); } catch { /* Already ended. */ }
    source = null;
  }
  window.speechSynthesis?.cancel();
  aliaAvatar.stop();
}

function browserSpeech(text, config, callbacks, id) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    callbacks.onEngine?.("unavailable");
    callbacks.onEnd?.();
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = config.voiceLanguage || "en-IN";
  utterance.rate = Number(config.voiceRate) || 0.96;
  utterance.pitch = Number(config.voicePitch) || 1.04;
  const voices = window.speechSynthesis.getVoices();
  const ranked = voices.filter(v =>
    (/^en/i.test(utterance.lang) && /^en/i.test(v.lang)) ||
    v.lang.toLowerCase() === utterance.lang.toLowerCase());
  utterance.voice = ranked.find(v => v.lang.toLowerCase() === utterance.lang.toLowerCase() && /natural|neural|female|zira|heera|priya|samantha/i.test(v.name))
    || ranked.find(v => /natural|neural|samantha/i.test(v.name))
    || ranked.find(v => v.lang.toLowerCase() === utterance.lang.toLowerCase()) || ranked[0] || null;
  utterance.onstart = () => {
    if (id !== generation) return;
    callbacks.onEngine?.("browser");
    callbacks.onStart?.();
    aliaAvatar.speak({ text, estimatedSeconds: estimateSpeechSeconds(text, 2.5 * utterance.rate) });
  };
  const finish = () => {
    if (id !== generation) return;
    aliaAvatar.stop();
    callbacks.onEnd?.();
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  window.speechSynthesis.speak(utterance);
}

// HeadTTS produces the audio and timed Oculus visemes together. English uses
// local inference. Other languages and failed model downloads use browser TTS.
export function speakAlia(text, config = {}, callbacks = {}) {
  cancelAliaSpeech();
  const id = generation;
  const cancel = () => { if (id === generation) cancelAliaSpeech(); };
  if (!config.voiceEnabled || !text) { callbacks.onEnd?.(); return cancel; }
  callbacks.onPreparing?.();
  const neural = /^en(?:-|$)/i.test(config.voiceLanguage || "en-IN");
  if (!neural || (config.fastSpeech && !engineReady)) { browserSpeech(text, config, callbacks, id); return cancel; }
  (async () => {
    try {
      const engine = await withTimeout(getEngine(callbacks.onProgress), config.fastSpeech ? 1200 : 2500);
      if (id !== generation) return;
      engine.setup({ voice: "af_bella", language: "en-us", speed: Number(config.voiceRate) || 0.96, audioEncoding: "wav" });
      const messages = await withTimeout(engine.synthesize({ input: text }), config.fastSpeech ? 1800 : 10000);
      if (id !== generation) return;
      const chunks = [];
      let offset = 0;
      const timing = { visemes: [], vtimes: [], vdurations: [] };
      for (const message of messages) {
        if (message.type !== "audio" || !message.data?.audio) throw new Error("Speech synthesis failed");
        const data = message.data;
        // HeadTTS decodes WAV responses into AudioBuffer before resolving.
        const audio = data.audio instanceof AudioBuffer
          ? data.audio
          : await context.decodeAudioData(data.audio.slice(0));
        chunks.push({ audio, offset });
        for (let i = 0; i < (data.visemes || []).length; i++) {
          timing.visemes.push(data.visemes[i]);
          timing.vtimes.push(data.vtimes[i] + offset * 1000);
          timing.vdurations.push(data.vdurations[i]);
        }
        offset += audio.duration;
      }
      if (id !== generation) return;
      if (!chunks.length || !offset) throw new Error("Empty speech");
      if (context.state !== "running") await context.resume();
      if (id !== generation) return;
      const combined = context.createBuffer(1, Math.ceil(offset * context.sampleRate), context.sampleRate);
      for (const chunk of chunks) {
        const mono = chunk.audio.getChannelData(0);
        combined.getChannelData(0).set(mono, Math.round(chunk.offset * context.sampleRate));
      }
      const playBuffer = () => {
        if (id !== generation) return;
        source = context.createBufferSource();
        source.buffer = combined;
        source.connect(context.destination);
        source.onended = () => {
          if (id !== generation) return;
          source?.disconnect();
          source = null;
          aliaAvatar.stop();
          callbacks.onEnd?.();
        };
        aliaAvatar.speak({ text, estimatedSeconds: offset, ...timing });
        callbacks.onEngine?.("kokoro");
        callbacks.onStart?.();
        source.start();
      };
      const player = aliaAvatar.getAudioPlayer();
      if (player) {
        cancelPlayer = player({ audio: combined, ...timing }, {
          onStart: () => {
            if (id !== generation) return;
            aliaAvatar.speak({ text, estimatedSeconds: offset, ...timing, excludePlayer: player });
            callbacks.onEngine?.("kokoro");
            callbacks.onStart?.();
          },
          onEnd: () => {
            if (id !== generation) return;
            cancelPlayer = null;
            aliaAvatar.stop();
            callbacks.onEnd?.();
          },
          onError: (error) => {
            if (id !== generation) return;
            cancelPlayer = null;
            console.warn("TalkingHead streaming unavailable; using buffered playback", error);
            playBuffer();
          },
        });
        return;
      }
      playBuffer();
    } catch (error) {
      if (id !== generation) return;
      console.warn("ALIA neural voice unavailable, using browser speech", error);
      browserSpeech(text, config, callbacks, id);
    }
  })();
  return cancel;
}
