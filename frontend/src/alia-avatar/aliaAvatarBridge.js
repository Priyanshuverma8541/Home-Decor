/**
 * aliaAvatarBridge.js
 * The ONLY contact point between ALIA's existing code and the realistic avatar.
 * Existing code calls these functions (or dispatches a window "alia:avatar" event).
 * Nothing here touches ALIA's AI, chat, or backend.
 */

const listeners = new Set();
const audioPlayers = new Set();
const pending = [];           // commands sent before the avatar finished loading
const MAX_PENDING = 8;

function emit(cmd) {
  if (listeners.size === 0) {
    if (['thinking', 'listening', 'mood'].includes(cmd.type)) {
      for (let i = pending.length - 1; i >= 0; i--) if (pending[i].type === cmd.type) pending.splice(i, 1);
    }
    if (cmd.type === 'speak' || cmd.type === 'stop') {
      for (let i = pending.length - 1; i >= 0; i--) if (pending[i].type === 'speak' || pending[i].type === 'stop') pending.splice(i, 1);
    }
    pending.push(cmd);
    if (pending.length > MAX_PENDING) pending.shift();
    return;
  }
  listeners.forEach((fn) => {
    try { fn(cmd); } catch (e) { console.error('[alia-avatar] listener error', e); }
  });
}

export const aliaAvatar = {
  registerAudioPlayer(player) {
    audioPlayers.add(player);
    return () => audioPlayers.delete(player);
  },
  getAudioPlayer() { return [...audioPlayers].at(-1); },
  /** Used by <AliaRealisticAvatar/>. Replays queued commands. Returns an unsubscribe fn. */
  subscribe(fn) {
    listeners.add(fn);
    while (pending.length) fn(pending.shift());
    return () => listeners.delete(fn);
  },

  /**
   * Make ALIA speak with lip-sync.
   * @param {object} p
   * @param {string} p.text                 The reply text (required, used for lip-sync + emotion)
   * @param {ArrayBuffer|Blob|string|AudioBuffer} [p.audio]  ALIA's voice audio if you have it (URL, Blob, bytes).
   *        With audio  -> frame-accurate lip-sync.
   *        Without     -> "silent driver" mode: lips are driven by estimated timing while your
   *                       existing voice (e.g. speechSynthesis) plays on its own.
   * @param {number} [p.estimatedSeconds]   Override estimated duration in silent-driver mode.
   * @param {string} [p.mood]               Force a mood: neutral|happy|sad|angry|fear|disgust|love
   * @param {number} [p.delayMs]            Delay lip movement to align with your own audio start.
   * @param {Array<{charIndex:number, t:number}>} [p.boundaries]
   *        Real SpeechSynthesis `onboundary` events (charIndex + elapsedTime ms). When provided,
   *        lip-sync is driven by the actual audio clock instead of text estimation.
   * @param {number} [p.startTime]          performance.now() base for the boundary timings.
   */
  speak(p) { emit({ type: 'speak', ...p }); },

  /** Stop speaking immediately (user interrupted, new reply, etc). */
  stop() { emit({ type: 'stop' }); },

  /** User is talking to ALIA -> she looks at the camera and "listens". */
  setListening(on) { emit({ type: 'listening', on: !!on }); },

  /** ALIA is waiting for the AI answer -> thinking glance. */
  setThinking(on) { emit({ type: 'thinking', on: !!on }); },

  /** Set the resting mood directly. */
  setMood(mood) { emit({ type: 'mood', mood }); },

  /** Show a one-off reaction (emoji such as 😊 😮 😢). */
  react(emoji) { emit({ type: 'react', emoji }); },

  /** Drive a viseme mouth shape on the procedural avatar (weight 0..1). */
  setViseme(viseme, weight = 1) { emit({ type: 'viseme', viseme, weight: Math.max(0, Math.min(1, weight)) }); },

  /** Set a named facial expression on the procedural avatar. */
  setExpression(expression) { emit({ type: 'expression', expression }); },

  /** Suggest a gaze target in normalized screen space (-1..1, -1..1). */
  setGaze(x, y) { emit({ type: 'gaze', x: Number(x), y: Number(y) }); },
};

// Optional: any non-React code can drive the avatar via window events.
//   window.dispatchEvent(new CustomEvent('alia:avatar', { detail: { type:'speak', text:'Hello!' } }))
if (typeof window !== 'undefined' && !window.__aliaAvatarBridgeBound) {
  window.__aliaAvatarBridgeBound = true;
  window.addEventListener('alia:avatar', (e) => e?.detail && emit(e.detail));
  window.aliaAvatar = aliaAvatar; // handy for console testing
}

export default aliaAvatar;
