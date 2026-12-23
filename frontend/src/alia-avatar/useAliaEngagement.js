import { useEffect, useReducer } from "react";
import { speakAlia } from "./aliaSpeech";

export const ALIA_PHASE = Object.freeze({ IDLE: "IDLE", THINKING: "THINKING", SPEAKING: "SPEAKING" });
const fillers = [
  "Let me think for a moment…", "One moment while I put that together…",
  "I’m working on your answer…", "Let me consider that…",
  "I’m organizing the details…", "Just a second…",
  "I’m preparing a clear response…", "Let me work through that…",
  "I’m bringing the pieces together…", "A moment longer…",
  "I’m shaping the response…", "Let me finish that thought…",
];
const hindiFillers = [
  "एक पल सोचने दीजिए…", "जवाब तैयार कर रही हूँ…", "बस एक क्षण…", "मैं इस पर विचार कर रही हूँ…",
  "मैं जानकारी व्यवस्थित कर रही हूँ…", "थोड़ा सा इंतज़ार कीजिए…", "मैं जवाब स्पष्ट कर रही हूँ…", "मैं इसे समझ रही हूँ…",
  "मैं बातों को जोड़ रही हूँ…", "बस एक पल और…", "मैं जवाब बना रही हूँ…", "मुझे ज़रा सोचने दीजिए…",
];
const initial = { phase: ALIA_PHASE.IDLE, index: 0, fillerSpeaking: false };
function transition(state, event) {
  switch (event.type) {
    case "SYNC": {
      const phase = event.speaking ? ALIA_PHASE.SPEAKING : event.waiting || event.preparing ? ALIA_PHASE.THINKING : ALIA_PHASE.IDLE;
      return phase === state.phase ? state : { ...initial, phase };
    }
    case "NEXT": return state.phase === ALIA_PHASE.THINKING ? { ...state, index: event.index } : state;
    case "FILLER_START": return state.phase === ALIA_PHASE.THINKING ? { ...state, fillerSpeaking: true } : state;
    case "FILLER_END": return { ...state, fillerSpeaking: false };
    default: return state;
  }
}

// Filler audio is opt-in with the active voice conversation. Text chat only
// cycles the status message. No filler is added to the conversation history.
export function useAliaEngagement({ waiting = false, speaking = false, preparing = false, voice = false, config }) {
  const [state, dispatch] = useReducer(transition, initial);
  const phrases = /^hi(?:-|$)/i.test(config?.voiceLanguage || "") ? hindiFillers : fillers;
  useEffect(() => { dispatch({ type: "SYNC", waiting, speaking, preparing }); }, [waiting, speaking, preparing]);
  useEffect(() => {
    if (!waiting || speaking) return;
    let cancel;
    let last = -1;
    let next = Math.floor(Math.random() * fillers.length);
    const tick = () => {
      if (next === last) next = (next + 1) % fillers.length;
      const phrase = phrases[next];
      last = next;
      next = (next + 1 + Math.floor(Math.random() * (fillers.length - 1))) % fillers.length;
      dispatch({ type: "NEXT", index: last });
      if (voice && config?.voiceEnabled) {
        cancel?.();
        cancel = speakAlia(phrase.replace(/…$/, "."), config, {
          onStart: () => dispatch({ type: "FILLER_START" }),
          onEnd: () => dispatch({ type: "FILLER_END" }),
        });
      }
    };
    const first = window.setTimeout(() => {
      tick();
      interval = window.setInterval(tick, 11000);
    }, 4000);
    let interval;
    return () => { window.clearTimeout(first); window.clearInterval(interval); cancel?.(); };
  }, [waiting, speaking, voice, config, phrases]);
  const fillerSpeaking = waiting && state.fillerSpeaking;
  const phase = speaking || fillerSpeaking ? ALIA_PHASE.SPEAKING : waiting || preparing ? ALIA_PHASE.THINKING : ALIA_PHASE.IDLE;
  return { phase, label: phrases[state.index], fillerSpeaking };
}
