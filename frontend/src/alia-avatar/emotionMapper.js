/**
 * emotionMapper.js
 * inferMood(text) -> { mood, emoji }
 * Lightweight keyword/punctuation heuristic (English + common Hinglish words).
 * Replace with a real sentiment model later if you want; the return shape stays the same.
 * Valid TalkingHead moods: neutral, happy, angry, sad, fear, disgust, love, sleep
 */

const RULES = [
  { mood: 'love',  emoji: '😍', re: /\b(love|adore|beautiful|gorgeous|lovely|pyaar|pyar)\b|❤|♥/i },
  { mood: 'happy', emoji: '😊', re: /\b(great|awesome|wonderful|congrat|happy|glad|welcome|thanks|thank you|perfect|nice|yay|shukriya|dhanyavad|badhai|mubarak|zabardast)\b|[😊😄😁🎉]|!{1,}/i },
  { mood: 'sad',   emoji: '😢', re: /\b(sorry|unfortunately|sad|regret|apolog|cannot|can't|unable|failed|afsos|maaf|dukh)\b|[😢😞]/i },
  { mood: 'angry', emoji: '😠', re: /\b(angry|furious|unacceptable|terrible|gussa)\b/i },
  { mood: 'fear',  emoji: '😟', re: /\b(warning|danger|careful|risk|urgent|alert|khatra)\b/i },
];

export function inferMood(text = '') {
  const t = String(text);
  for (const r of RULES) {
    if (r.re.test(t)) return { mood: r.mood, emoji: r.emoji };
  }
  if (/\?\s*$/.test(t.trim())) return { mood: 'neutral', emoji: '🤔' };
  return { mood: 'neutral', emoji: null };
}

export default inferMood;
