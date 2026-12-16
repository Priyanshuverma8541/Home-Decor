/**
 * speechPayload.js
 * Turns (text + audio duration) into the word/viseme timing data TalkingHead.speakAudio needs.
 * No dependency on ALIA's TTS provider.
 */

import { boundariesToWords, buildPhonemeVisemeTimeline } from './phonemeViseme.js';

export { boundariesToWords, buildPhonemeVisemeTimeline };

export function estimateSpeechSeconds(text = '', wordsPerSecond = 2.5) {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(0.6, words / wordsPerSecond);
}

/** Decode whatever audio form ALIA gives us into an AudioBuffer. */
export async function decodeAudio(ctx, source) {
  if (!source) return null;
  if (typeof AudioBuffer !== 'undefined' && source instanceof AudioBuffer) return source;
  let bytes;
  if (typeof source === 'string') {
    const res = await fetch(source);
    if (!res.ok) throw new Error('audio fetch failed: ' + res.status);
    bytes = await res.arrayBuffer();
  } else if (typeof Blob !== 'undefined' && source instanceof Blob) {
    bytes = await source.arrayBuffer();
  } else if (source instanceof ArrayBuffer) {
    bytes = source.slice(0);
  } else if (ArrayBuffer.isView(source)) {
    bytes = source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
  } else {
    throw new Error('unsupported audio type');
  }
  return await ctx.decodeAudioData(bytes);
}

/** A silent AudioBuffer so the lips can move while ALIA's own voice plays elsewhere. */
export function silentBuffer(ctx, seconds) {
  const rate = ctx.sampleRate || 44100;
  return ctx.createBuffer(1, Math.max(1, Math.floor(rate * seconds)), rate);
}

const LATIN = /[A-Za-z\u00C0-\u024F]/;

/** Distribute words across the audio duration, weighted by length and punctuation pauses. */
export function buildWordTimings(text, durationMs) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return { words: [], wtimes: [], wdurations: [] };
  const weights = words.map((w) => {
    let wt = Math.max(2, w.replace(/[^\p{L}\p{N}]/gu, '').length);
    if (/[,;:]$/.test(w)) wt += 2;
    if (/[.!?\u2026\u0964]$/.test(w)) wt += 4;
    return wt;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let t = 0;
  const wtimes = [];
  const wdurations = [];
  weights.forEach((wt) => {
    const slot = (durationMs * wt) / total;
    wtimes.push(Math.round(t));
    wdurations.push(Math.round(slot * 0.92));
    t += slot;
  });
  return { words, wtimes, wdurations };
}

/** True when the text is mostly non-Latin script (e.g. Devanagari) and the English lip-sync rules can't read it. */
export function isMostlyNonLatin(text = '') {
  const letters = String(text).replace(/[^\p{L}]/gu, '');
  if (!letters) return false;
  let latin = 0;
  for (const ch of letters) if (LATIN.test(ch)) latin++;
  return latin / letters.length < 0.5;
}

const BABBLE = ['aa', 'E', 'I', 'O', 'U', 'DD', 'aa', 'nn', 'E', 'PP', 'aa', 'SS', 'O', 'kk'];

/** Generic mouth movement for scripts the English module can't map. */
export function buildGenericVisemes(durationMs) {
  const step = 130;
  const visemes = [];
  const vtimes = [];
  const vdurations = [];
  let i = 0;
  for (let t = 0; t < durationMs - step; t += step) {
    visemes.push(BABBLE[i++ % BABBLE.length]);
    vtimes.push(t);
    vdurations.push(Math.round(step * 0.9));
  }
  return { visemes, vtimes, vdurations };
}

/** Map a spoken word to a crude viseme target for the procedural avatar's mouth. */
const VOWEL_VISEME = { a: 'aa', e: 'E', i: 'I', o: 'O', u: 'U' };
const CLOSED = ['m', 'b', 'p'];

export function wordToViseme(word) {
  const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 'rest';
  if (CLOSED.includes(w[0]) && w.length <= 4) return 'M';
  for (const ch of w) if (VOWEL_VISEME[ch]) return VOWEL_VISEME[ch];
  return 'rest';
}

/** Turn text + duration into a time-ordered viseme timeline the avatar can play. */
export function buildVisemeTimeline(text, durationMs) {
  const { words, wtimes } = buildWordTimings(text, durationMs);
  return words.map((w, i) => ({
    t: wtimes[i],
    viseme: wordToViseme(w),
    weight: wordToViseme(w) === 'rest' ? 0.45 : 1,
  }));
}

/**
 * Build word timings from REAL speech boundary events (the audio clock is the source of truth).
 * Falls back to the length-based estimator when no boundaries are available.
 * Returns { words, wtimes, wdurations } in ms, suitable for TalkingHead.speakAudio.
 */
export function buildWordTimingsFromBoundaries(text, boundaries) {
  const words = boundariesToWords(text, boundaries || []);
  if (!words.length) {
    const fallback = buildWordTimings(String(text || ''), 1000);
    return fallback;
  }
  const wtimes = [];
  const wdurations = [];
  for (const w of words) {
    wtimes.push(Math.round(w.startMs));
    wdurations.push(Math.max(80, Math.round(w.endMs - w.startMs)));
  }
  return { words: words.map((w) => w.word), wtimes, wdurations };
}

/**
 * Build a per-phoneme viseme timeline from REAL speech boundary events.
 * Each word expands into its constituent visemes distributed across its real time window.
 * Returns { visemes, vtimes, vdurations } plus a words mirror for compatibility.
 */
export function buildPhonemeVisemeTimelineFromBoundaries(text, boundaries) {
  const words = boundariesToWords(text, boundaries || []);
  const events = buildPhonemeVisemeTimeline(words);
  if (!events.length) {
    return { visemes: [], vtimes: [], vdurations: [], words: [] };
  }
  return {
    visemes: events.map((e) => e.viseme),
    vtimes: events.map((e) => e.t),
    vdurations: events.map((e) => e.duration),
    words: words.map((w) => w.word),
    events,
  };
}

