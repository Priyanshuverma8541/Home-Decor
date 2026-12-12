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
  { mood: 'grateful', emoji: '🙏', re: /\b(grateful|gratitude|blessed|thankful|krupa|kripa|nhanduru)\b/i },
  { mood: 'thoughtful', emoji: '🤔', re: /\b(think|thinking|consider|perhaps|maybe|probably|soch)\\b/i },
  { mood: 'surprised', emoji: '😮', re: /\b(wow|omg|oh my|gosh|shock|astonish|aren't you|really\?)\b|[😮😲]/i },
  { mood: 'confident', emoji: '👍', re: /\b(confident|sure|certain|absolutely|definitely|certainly)\b/i },
  { mood: 'reassured', emoji: '🫶', re: /\b(don't worry|don't be worried|it's okay|it is okay|alright|fine|relax|bekar|theek hai)\b/i },
  { mood: 'empathetic', emoji: '🤗', re: /\b(understand|feel for you|here for you|care|support|dalil|samjhe)\\b/i },
];

export function inferMood(text = '') {
  const t = String(text);
  for (const r of RULES) {
    if (r.re.test(t)) return { mood: r.mood, emoji: r.emoji };
  }
  if (/\?\s*$/.test(t.trim())) return { mood: 'thoughtful', emoji: '🤔' };
  return { mood: 'neutral', emoji: null };
}

export function moodToExpression(mood) {
  const map = {
    neutral: 'neutral', happy: 'smile', love: 'grateful', sad: 'empathetic',
    angry: 'concerned', fear: 'concerned', grateful: 'grateful',
    thoughtful: 'thoughtful', surprised: 'surprised', confident: 'confident',
    reassured: 'reassured', empathetic: 'empathetic',
  };
  return map[mood] || 'neutral';
}

export default inferMood;
