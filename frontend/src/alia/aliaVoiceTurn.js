import { cancelAliaSpeech, speakAlia } from "../alia-avatar/aliaSpeech.js";
import { aliaConversation } from "./aliaClient.js";
import { cleanChatReply } from "./cleanChatReply.js";
import { createSentenceBuffer, needsAliaTools, streamAliaReply } from "./aliaVoiceStream.js";

// One turn owns the audio queue. Cancellation stops both network and playback.
export async function runAliaVoiceTurn(payload, config, callbacks, signal) {
  const queue = [];
  let playing = false, finished = false, started = false, cancelled = false, text = "";
  let resolveDrain;
  const drained = new Promise(resolve => { resolveDrain = resolve; });
  const cancel = () => { cancelled = true; queue.length = 0; cancelAliaSpeech(); resolveDrain(); };
  signal.addEventListener("abort", cancel, { once:true });
  const pump = () => {
    if (cancelled || playing) return;
    if (!queue.length) { if (finished) resolveDrain(); return; }
    playing = true;
    const sentence = queue.shift();
    speakAlia(sentence, { ...config, voiceEnabled:true, fastSpeech:true }, {
      onStart:() => {
        if (cancelled) return;
        started = true; callbacks.onSpeaking?.(); callbacks.onText?.(cleanChatReply(text));
      },
      onEnd:() => {
        if (cancelled) return;
        if (!started) { started = true; callbacks.onText?.(cleanChatReply(text)); }
        playing = false; pump();
      }
    });
  };
  const sentences = createSentenceBuffer(sentence => { queue.push(sentence); pump(); });
  const delta = part => {
    if (cancelled) return;
    text += part;
    if (started) callbacks.onText?.(cleanChatReply(text));
    sentences.push(part);
  };
  try {
    if (signal.aborted) { cancel(); return null; }
    let result;
    const greeting = /^(?:(?:yeah|yes)[,\s]+)?(?:(?:hi|hey|hello|hiya)(?:\s+(?:alia|aliya))?|(?:namaste|namaskar))[!,.?\s]*$/i.test(payload.message.trim());
    if (greeting && !payload.agentKey) {
      const hindi = /namaste|namaskar/i.test(payload.message) || /^hi(?:-|$)/i.test(config.voiceLanguage || "");
      result = { answer:hindi ? "Namaste! Main ALIA hoon. Aaj main aapki kaise madad kar sakti hoon?" : "Hi! I’m ALIA. What can I help you with today?" };
      delta(result.answer);
    } else if (needsAliaTools(payload.message) || payload.agentKey) {
      result = await aliaConversation(payload);
      if (cancelled) return null;
      delta(result.answer || "");
    } else result = await streamAliaReply(payload, delta, signal);
    if (cancelled) return null;
    sentences.finish(); finished = true; pump();
    await drained;
    if (cancelled) return null;
    callbacks.onText?.(result.answer || cleanChatReply(text));
    return result;
  } catch (error) {
    if (cancelled || signal.aborted) return null;
    cancel();
    throw error;
  } finally { signal.removeEventListener("abort", cancel); }
}
