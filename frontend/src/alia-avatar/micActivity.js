/**
 * micActivity.js
 * OPTIONAL. If ALIA's existing voice input exposes a MediaStream (getUserMedia),
 * pass it here and the avatar automatically switches to "listening" while the user talks.
 * If ALIA uses the browser SpeechRecognition (no stream), call aliaAvatar.setListening(true/false)
 * from its onspeechstart / onspeechend / onresult handlers instead.
 * Returns a cleanup function.
 */
import { aliaAvatar } from './aliaAvatarBridge';

export function watchMicActivity(stream, { threshold = 0.04, hangMs = 700, bus = aliaAvatar } = {}) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const src = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  src.connect(analyser);
  const buf = new Uint8Array(analyser.fftSize);
  let speaking = false;
  let last = 0;
  let raf = 0;

  const tick = () => {
    analyser.getByteTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
    const rms = Math.sqrt(sum / buf.length);
    const now = performance.now();
    if (rms > threshold) {
      last = now;
      if (!speaking) { speaking = true; bus.setListening(true); }
    } else if (speaking && now - last > hangMs) {
      speaking = false; bus.setListening(false);
    }
    raf = requestAnimationFrame(tick);
  };
  tick();

  return () => {
    cancelAnimationFrame(raf);
    try { src.disconnect(); ctx.close(); } catch (_) {}
  };
}
