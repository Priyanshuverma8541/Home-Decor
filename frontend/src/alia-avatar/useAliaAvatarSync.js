import { useEffect } from 'react';
import { aliaAvatar } from './aliaAvatarBridge';
import { estimateSpeechSeconds } from './speechPayload';

/** Mirrors existing UI state into the optional avatar renderer; it never affects chat or voice.
 *  `boundaries` are real SpeechSynthesis onboundary events (charIndex + elapsedTime ms).
 *  When provided, lip-sync follows the actual audio clock instead of text estimation.
 */
export function useAliaAvatarSync(state, text = '', voiceRate = 1, active = true,
                                  boundaries = [], startTime = null) {
  useEffect(() => {
    if (!active) {
      aliaAvatar.stop();
      aliaAvatar.setListening(false);
      aliaAvatar.setThinking(false);
      return;
    }
    aliaAvatar.setThinking(state === 'thinking');
    aliaAvatar.setListening(state === 'listening');
    if (state === 'speaking' && text) {
      aliaAvatar.speak({
        text,
        boundaries,
        startTime,
        estimatedSeconds: estimateSpeechSeconds(text, 2.5 * Math.max(0.5, Number(voiceRate) || 1)),
      });
    } else if (state !== 'listening' && state !== 'thinking') {
      aliaAvatar.stop();
    }
  }, [active, state, text, voiceRate, boundaries, startTime]);

  useEffect(() => () => {
    aliaAvatar.stop();
    aliaAvatar.setListening(false);
    aliaAvatar.setThinking(false);
  }, []);
}
