/**
 * phonemeViseme.js
 * Phoneme -> viseme mapping + timeline building driven by ACTUAL speech timestamps.
 *
 * The browser's SpeechSynthesisUtterance fires `onboundary` with { charIndex, elapsedTime }.
 * We convert those into real word start/end times (the audio playback clock is the source of
 * truth), then expand each word into its constituent phonemes/visemes distributed across that
 * real window. This satisfies the spec: never animate one mouth shape per word; never estimate
 * the whole sentence from the text string when real timing is available.
 *
 * Viseme groups implemented (per spec section 4):
 *   rest, AA, E, I, O, U, FV, MBP, WQ, L, TH, TD, SZ, CHJ, KG
 */

// Arpabet-style phoneme -> spec viseme group
const PHONEME_VISEME = {
  // Vowels
  AA: 'aa', AE: 'aa', AH: 'aa', AO: 'O', AW: 'O', AY: 'I',
  EH: 'E', ER: 'aa', EY: 'E', IH: 'I', IY: 'I', OW: 'O', OY: 'O', UH: 'U', UW: 'U',
  // Consonants
  F: 'FV', V: 'FV',
  M: 'MBP', P: 'MBP', B: 'MBP',
  TH: 'TH', DH: 'TH',
  L: 'L', R: 'aa',
  S: 'SZ', Z: 'SZ', SH: 'SZ', ZH: 'SZ',
  CH: 'CHJ', JH: 'CHJ',
  K: 'KG', G: 'KG', NG: 'KG',
  T: 'TD', D: 'TD', N: 'WQ',
  W: 'WQ',
  HH: 'rest',
};

// Typical relative duration weight for each phoneme within a word slot.
// Heavier articulations (closures, stops) hold the mouth shape slightly longer.
const PHONEME_WEIGHT = {
  AA: 6, AE: 5, AH: 5, AO: 5, AW: 5, AY: 5, EH: 5, ER: 5, EY: 5, IH: 4, IY: 4,
  OW: 5, OY: 5, UH: 4, UW: 4,
  F: 4, V: 4, M: 6, P: 5, B: 5, TH: 4, DH: 4, L: 4, R: 4,
  S: 3, Z: 3, SH: 4, ZH: 4, CH: 4, JH: 4, K: 4, G: 4, NG: 4, T: 4, D: 4, N: 4,
  W: 3, HH: 2,
};

// Minimal dictionary for the most common words ALIA speaks (English + Hinglish-friendly).
// Each entry maps a word to an array of Arpabet-style phonemes.
const WORD_PHONEMES = {
  hello: ['HH', 'EH', 'L', 'OW'],
  welcome: ['W', 'EH', 'L', 'K', 'AH', 'M'],
  hi: ['HH', 'AY'],
  hey: ['HH', 'EY'],
  good: ['G', 'UH', 'D'],
  morning: ['M', 'AO', 'R', 'IH', 'N', 'IH', 'NG'],
  evening: ['IY', 'V', 'IH', 'N', 'IH', 'NG'],
  night: ['N', 'AY', 'T'],
  thank: ['TH', 'AE', 'N', 'K'],
  thanks: ['TH', 'AE', 'N', 'K', 'S'],
  you: ['UW'],
  your: ['Y', 'AO', 'R'],
  name: ['N', 'EY', 'M'],
  my: ['M', 'AY'],
  i: ['AY'],
  am: ['AE', 'M'],
  is: ['IH', 'Z'],
  are: ['AA', 'R'],
  was: ['W', 'AH', 'Z'],
  were: ['W', 'ER'],
  be: ['B', 'IY'],
  been: ['B', 'IH', 'N'],
  being: ['B', 'IY', 'IH', 'N', 'G'],
  have: ['H', 'AE', 'V'],
  has: ['H', 'AE', 'Z'],
  had: ['H', 'AE', 'D'],
  do: ['D', 'UW'],
  does: ['D', 'AH', 'Z'],
  did: ['D', 'IH', 'D'],
  can: ['K', 'AE', 'N'],
  could: ['K', 'UH', 'D'],
  would: ['W', 'UH', 'D'],
  should: ['SH', 'UH', 'D'],
  will: ['W', 'IH', 'L'],
  shall: ['SH', 'AE', 'L'],
  may: ['M', 'EY'],
  might: ['M', 'AY', 'T'],
  must: ['M', 'AH', 'S', 'T'],
  want: ['W', 'AH', 'N', 'T'],
  need: ['N', 'IY', 'D'],
  like: ['L', 'AY', 'K'],
  love: ['L', 'AH', 'V'],
  know: ['N', 'OW'],
  think: ['TH', 'IH', 'N', 'K'],
  thought: ['TH', 'AO', 'T'],
  understand: ['AH', 'N', 'D', 'ER', 'S', 'T', 'AE', 'N', 'D'],
  sorry: ['S', 'AA', 'R', 'IY'],
  please: ['P', 'L', 'IY', 'Z'],
  sure: ['SH', 'UH', 'R'],
  okay: ['OW', 'K', 'EY'],
  ok: ['OW', 'K'],
  yes: ['Y', 'EH', 'S'],
  no: ['N', 'OW'],
  today: ['T', 'AH', 'D', 'AY'],
  tomorrow: ['T', 'AH', 'M', 'AO', 'R', 'EY'],
  now: ['N', 'AO'],
  here: ['HH', 'IY', 'R'],
  there: ['DH', 'EH', 'R'],
  where: ['W', 'EH', 'R'],
  what: ['W', 'AH', 'T'],
  when: ['W', 'EH', 'N'],
  why: ['W', 'AY'],
  who: ['H', 'UW'],
  how: ['HH', 'AU'],
  help: ['H', 'EH', 'L', 'P'],
  explore: ['IH', 'K', 'S', 'P', 'L', 'AO', 'R'],
  savitri: ['S', 'AH', 'V', 'IH', 'T', 'R', 'IY'],
  livings: ['L', 'IH', 'V', 'IH', 'NG', 'Z'],
  shopping: ['SH', 'AH', 'P', 'IH', 'N', 'G'],
  order: ['AO', 'R', 'D', 'ER'],
  cart: ['K', 'AA', 'R', 'T'],
  product: ['P', 'R', 'AO', 'D', 'UH', 'K', 'T'],
  home: ['HH', 'OW', 'M'],
  delivery: ['D', 'IH', 'L', 'IY', 'V', 'ER', 'IY'],
  payment: ['P', 'EY', 'M', 'EH', 'N', 'T'],
  address: ['AE', 'D', 'R', 'EH', 'S'],
  contact: ['K', 'AA', 'N', 'T', 'AE', 'K', 'T'],
  support: ['S', 'AH', 'P', 'P', 'ER', 'T'],
  team: ['T', 'IY', 'M'],
  customer: ['K', 'UH', 'S', 'T', 'AH', 'M', 'ER'],
  vendor: ['V', 'EH', 'N', 'D', 'ER'],
  market: ['M', 'AA', 'R', 'K', 'IH', 'T'],
  store: ['S', 'T', 'AO', 'R'],
  shop: ['SH', 'AA', 'P'],
  gift: ['G', 'IH', 'F', 'T'],
  jewellery: ['JH', 'UW', 'EH', 'L', 'R', 'IY'],
  kolkata: ['K', 'AO', 'L', 'K', 'AH', 'T', 'AA'],
  india: ['IH', 'N', 'D', 'IY', 'AH'],
  namaste: ['N', 'AH', 'M', 'AH', 'S', 'T', 'EY'],
};

/**
 * Very small grapheme -> phoneme fallback for words not in the dictionary.
 * Scans left to right, matching the longest known chunk first.
 */
const GROUPS = [
  [/^(sh|ch|th|wh|ph|gh|ng|qu|ck|ss|ll|zz|ff)/i, (m) => {
    const g = m[1].toLowerCase();
    if (g === 'sh') return ['SH'];
    if (g === 'ch') return ['CH'];
    if (g === 'th') return ['TH'];
    if (g === 'wh') return ['W', 'HH'];
    if (g === 'ph') return ['F'];
    if (g === 'gh') return ['G'];
    if (g === 'ng') return ['NG'];
    if (g === 'qu') return ['K', 'W'];
    if (g === 'ck') return ['K'];
    if (g === 'ss') return ['S'];
    if (g === 'll') return ['L'];
    if (g === 'zz') return ['Z'];
    if (g === 'ff') return ['F'];
    return [g.toUpperCase()];
  }],
  [/^(ae|ai|ay|ey|oy|au|aw|oo|ou|ow|ea|ee|ie|ei|oa|oe|ui|ua|ia|io)/i, (m) => {
    const g = m[1].toLowerCase();
    const map = { ae: 'AE', ai: 'AE', ay: 'AY', ey: 'EY', oy: 'OY', au: 'AO', aw: 'AW',
      oo: 'UW', ou: 'AU', ow: 'OW', ea: 'IY', ee: 'IY', ie: 'IY', ei: 'IY', oa: 'OW',
      oe: 'OW', ui: 'UW', ua: 'UW', ia: 'IY', io: 'IY' };
    return [map[g] || 'AH'];
  }],
];
const SINGLE = {
  a: 'AA', b: 'B', c: 'K', d: 'D', e: 'EH', f: 'F', g: 'G', h: 'HH',
  i: 'IH', j: 'JH', k: 'K', l: 'L', m: 'M', n: 'N', o: 'AO', p: 'P',
  q: 'K', r: 'R', s: 'S', t: 'T', u: 'AH', v: 'V', w: 'W', x: 'K',
  y: 'Y', z: 'Z',
};

function wordToPhonemes(word) {
  const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return [];
  if (WORD_PHONEMES[w]) return WORD_PHONEMES[w];
  const phonemes = [];
  let i = 0;
  while (i < w.length) {
    let matched = false;
    for (const [re, fn] of GROUPS) {
      re.lastIndex = i;
      const m = re.exec(w);
      if (m && m.index === i) {
        phonemes.push(...fn(m));
        i += m[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      const ch = w[i];
      phonemes.push(SINGLE[ch] || 'AH');
      i += 1;
    }
  }
  if (!phonemes.length) phonemes.push('AH');
  return phonemes;
}


/**
 * Convert SpeechSynthesis `onboundary` events into real word start/end times.
 * onboundary fires at each word (and sentence) boundary with charIndex + elapsedTime (ms).
 * We infer each word's start as the previous boundary's time and its end as this boundary's time.
 * The audio playback clock is the source of truth.
 */
export function boundariesToWords(text, boundaries) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const b = (boundaries || []).slice().sort((a, bnd) => a.t - bnd.t);
  if (!b.length) return [];

  const charTime = new Map();
  for (const ev of b) charTime.set(ev.charIndex, ev.t);

  const result = [];
  let charCursor = 0;
  for (const word of words) {
    while (charCursor < text.length && /\s/.test(text[charCursor])) charCursor += 1;
    const startChar = charCursor;
    const endChar = startChar + word.length;
    const startMs = charTime.get(startChar) != null ? charTime.get(startChar) : null;
    const endMs = charTime.get(endChar) != null ? charTime.get(endChar) :
      (b[b.length - 1].t || 0);
    result.push({ word, startMs: startMs == null ? 0 : startMs,
      endMs: endMs == null ? 0 : endMs });
    charCursor = endChar;
  }
  const lastT = b[b.length - 1].t;
  for (const w of result) {
    w.startMs = Math.max(0, Math.min(w.startMs, lastT));
    w.endMs = Math.max(w.startMs + 80, Math.min(w.endMs, lastT));
  }
  return result;
}

/**
 * Build a per-phoneme viseme timeline from real word timings.
 *
 * @param {Array<{word:string, startMs:number, endMs:number}>} words - real word timings (audio clock)
 * @param {number} totalMs - total audio duration (fallback clamp)
 * @returns {Array<{t:number, viseme:string, weight:number, phoneme:string, duration:number}>}
 *
 * Each phoneme gets a sub-slice of its word's real time window, weighted by PHONEME_WEIGHT.
 * Adjacent visemes are discrete events; the consumer interpolates between them.
 */
export function buildPhonemeVisemeTimeline(words, totalMs = 0) {
  const events = [];
  let cursor = 0;
  for (const w of words) {
    const phonemes = wordToPhonemes(w.word);
    const slotStart = Math.max(cursor, w.startMs);
    const slotEnd = Math.max(slotStart + 60, w.endMs);
    const slotMs = Math.max(60, slotEnd - slotStart);
    const totalWeight = phonemes.reduce((s, p) => s + (PHONEME_WEIGHT[p] || 3), 0);
    let t = slotStart;
    for (const p of phonemes) {
      const wt = PHONEME_WEIGHT[p] || 3;
      const dur = Math.max(60, Math.round((slotMs * wt) / totalWeight));
      const viseme = PHONEME_VISEME[p] || 'rest';
      events.push({
        t: Math.round(t),
        viseme,
        phoneme: p,
        weight: 1,
        duration: dur,
      });
      t += dur;
    }
    cursor = Math.max(cursor, slotEnd);
  }
  if (events.length) {
    const last = events[events.length - 1];
    events.push({ t: last.t + last.duration, viseme: 'rest', phoneme: null,
      weight: 0.5, duration: 200 });
  }
  return events;
}

/**
 * Map a viseme group key to the procedural face's mouth target keys.
 * Used by ALIAAvatarStage.jsx (the procedural close-up face).
 */
const VISEME_TARGETS = {
  rest: { jaw: 0, open: 0, upperY: 0, lowerY: 0, cornerLift: 0, cheek: 0, width: 1, fullness: 1 },
  aa:   { jaw: 0.14, open: 0.12, upperY: 0.012, lowerY: -0.125, cornerLift: 0, cheek: 0.06, width: 0.92, fullness: 0.88 },
  E:    { jaw: 0.05, open: 0.03, upperY: 0.006, lowerY: -0.02, cornerLift: 0.035, cheek: 0.10, width: 1.16, fullness: 0.82 },
  I:    { jaw: 0.04, open: 0.02, upperY: 0.005, lowerY: -0.015, cornerLift: 0.025, cheek: 0.07, width: 1.09, fullness: 0.88 },
  O:    { jaw: 0.06, open: 0.065, upperY: 0.007, lowerY: -0.06, cornerLift: -0.01, cheek: 0.03, width: 1.0, fullness: 1.08 },
  U:    { jaw: 0.03, open: 0.02, upperY: 0.004, lowerY: -0.025, cornerLift: -0.025, cheek: 0.02, width: 0.88, fullness: 1.12 },
  FV:   { jaw: 0.03, open: 0.02, upperY: 0.012, lowerY: -0.005, cornerLift: 0, cheek: 0, width: 1.0, fullness: 1.0 },
  MBP:  { jaw: 0, open: 0, upperY: 0.008, lowerY: -0.008, cornerLift: 0, cheek: 0, width: 1.04, fullness: 1.06 },
  WQ:   { jaw: 0.04, open: 0.035, upperY: 0.005, lowerY: -0.035, cornerLift: -0.02, cheek: 0.03, width: 0.9, fullness: 1.1 },
  L:    { jaw: 0.05, open: 0.04, upperY: 0.005, lowerY: -0.02, cornerLift: 0, cheek: 0.05, width: 1.0, fullness: 1.0 },
  TH:   { jaw: 0.05, open: 0.045, upperY: 0.004, lowerY: -0.025, cornerLift: 0, cheek: 0.04, width: 1.0, fullness: 1.0 },
  TD:   { jaw: 0.05, open: 0.04, upperY: 0.004, lowerY: -0.02, cornerLift: 0, cheek: 0.04, width: 1.0, fullness: 1.0 },
  SZ:   { jaw: 0.04, open: 0.025, upperY: 0.004, lowerY: -0.015, cornerLift: 0.01, cheek: 0.06, width: 1.05, fullness: 0.9 },
  CHJ:  { jaw: 0.04, open: 0.03, upperY: 0.004, lowerY: -0.02, cornerLift: -0.015, cheek: 0.04, width: 0.95, fullness: 1.06 },
  KG:   { jaw: 0.06, open: 0.05, upperY: 0.004, lowerY: -0.03, cornerLift: 0, cheek: 0.04, width: 1.0, fullness: 1.0 },
  smile: { jaw: 0, open: 0.015, upperY: 0.003, lowerY: -0.025, cornerLift: 0.05, cheek: 0.16, width: 1.18, fullness: 0.94 },
};

export function visemeToTargets(viseme) {
  return VISEME_TARGETS[viseme] || VISEME_TARGETS.rest;
}

export default {
  PHONEME_VISEME,
  wordToPhonemes,
  boundariesToWords,
  buildPhonemeVisemeTimeline,
  visemeToTargets,
};

