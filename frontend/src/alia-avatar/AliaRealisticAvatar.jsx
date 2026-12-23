import React, { useEffect, useRef, useState } from 'react';
import { ALIA_AVATAR_CONFIG as CFG } from './aliaAvatarConfig';
import { aliaAvatar } from './aliaAvatarBridge';
import { inferMood } from './emotionMapper';
import { loadTalkingHead } from './loadTalkingHead';
import { enhanceRealism } from './realismEnhancer';
import {
  buildGenericVisemes,
  buildWordTimings,
  decodeAudio,
  estimateSpeechSeconds,
  isMostlyNonLatin,
  silentBuffer,
} from './speechPayload';

/**
 * <AliaRealisticAvatar />
 * Renders the 3D face and performs, in real time:
 *  - natural blinking, eye saccades, eye contact, idle head motion (TalkingHead built-ins)
 *  - lip-sync from audio (accurate) or estimated timing (silent-driver mode)
 *  - mood/emotion from reply text, one-off emoji reactions
 *  - listening state (looks at camera) and thinking state (glances away)
 *  - subtle idle "life" (occasional smile / look at camera) while nothing is happening
 * It listens to aliaAvatarBridge only. It never calls ALIA's AI or backend.
 */
export default function AliaRealisticAvatar({
  modelUrl = CFG.modelUrl,
  className,
  style,
  onReady,
  onError,
  renderOptions = {},
}) {
  const hostRef = useRef(null);
  const headRef = useRef(null);
  const busyRef = useRef({ speaking: false, listening: false, thinking: false });
  const timers = useRef({ listen: null, think: null, idle: null, speakEnd: null, delayedSpeak: null });
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (headRef.current) enhanceRealism(headRef.current, { ...CFG.enhance, ...renderOptions });
  }, [renderOptions]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    const t = timers.current;

    const clearAll = () => Object.keys(t).forEach((k) => { clearTimeout(t[k]); clearInterval(t[k]); t[k] = null; });

    async function handleSpeak(cmd) {
      const head = headRef.current;
      if (!head || !cmd.text) return;
      try { await head.audioCtx?.resume?.(); } catch (_) {}
      const run = async () => {
        const { mood, emoji } = cmd.mood ? { mood: cmd.mood, emoji: null } : inferMood(cmd.text);
        head.setMood?.(mood);

        let buffer = null;
        if (cmd.useKokoro && !cmd.audio) {
          try {
            const { synthesizeKokoro } = await import('./kokoroTts');
            const generated = await synthesizeKokoro(cmd.text, { voice: cmd.voice || 'af_heart', speed: cmd.speed || 1 });
            cmd = { ...cmd, audio: generated.audio };
          } catch (error) {
            console.warn('[alia-avatar] browser Kokoro unavailable; using silent lip-sync driver', error);
          }
        }
        if (cmd.audio) {
          try { buffer = await decodeAudio(head.audioCtx, cmd.audio); }
          catch (e) { console.warn('[alia-avatar] audio decode failed, using silent driver', e); }
        }
        const silent = !buffer;
        if (silent) {
          const secs = cmd.estimatedSeconds || estimateSpeechSeconds(cmd.text, CFG.fallbackWordsPerSecond);
          buffer = silentBuffer(head.audioCtx, secs);
        }
        const ms = buffer.duration * 1000;
        const payload = { audio: buffer };
        if (isMostlyNonLatin(cmd.text)) Object.assign(payload, buildGenericVisemes(ms));
        else Object.assign(payload, buildWordTimings(cmd.text, ms));

        busyRef.current.speaking = true;
        clearTimeout(t.speakEnd);
        t.speakEnd = setTimeout(() => { busyRef.current.speaking = false; }, ms + 400);

        head.speakAudio(payload, { lipsyncLang: CFG.lipsyncLang });
        if (emoji) head.speakEmoji?.(emoji);
      };
      if (cmd.delayMs > 0) {
        clearTimeout(t.delayedSpeak);
        t.delayedSpeak = setTimeout(run, cmd.delayMs);
      } else run();
    }

    function handleCommand(cmd) {
      const head = headRef.current;
      if (!head) return;
      switch (cmd.type) {
        case 'speak': handleSpeak(cmd); break;
        case 'stop':
          head.stopSpeaking?.();
          busyRef.current.speaking = false;
          break;
        case 'listening':
          busyRef.current.listening = cmd.on;
          clearInterval(t.listen);
          if (cmd.on) {
            head.stopSpeaking?.();
            head.setMood?.('neutral');
            head.lookAtCamera?.(2500);
            t.listen = setInterval(() => head.lookAtCamera?.(2500), 2200);
          }
          break;
        case 'thinking':
          busyRef.current.thinking = cmd.on;
          clearInterval(t.think);
          if (cmd.on) {
            const glance = () => head.lookAt?.(window.innerWidth * 0.3, window.innerHeight * 0.18, 1400);
            glance();
            t.think = setInterval(glance, 2600);
          }
          break;
        case 'mood': head.setMood?.(cmd.mood); break;
        case 'react': head.speakEmoji?.(cmd.emoji); break;
        default: break;
      }
    }

    function scheduleIdleLife() {
      if (!CFG.idleLife.enabled) return;
      const { minMs, maxMs } = CFG.idleLife;
      const next = minMs + Math.random() * (maxMs - minMs);
      t.idle = setTimeout(() => {
        const b = busyRef.current;
        const head = headRef.current;
        if (head && !b.speaking && !b.listening && !b.thinking) {
          if (Math.random() < 0.5) head.lookAtCamera?.(1800);
          else head.speakEmoji?.('🙂');
        }
        scheduleIdleLife();
      }, next);
    }

    (async () => {
      try {
        const TalkingHead = await loadTalkingHead();
        if (cancelled || !hostRef.current) return;
        const head = new TalkingHead(hostRef.current, CFG.talkingHeadOptions);
        headRef.current = head;

        await head.showAvatar(
          { url: modelUrl, body: CFG.body, avatarMood: 'neutral', lipsyncLang: CFG.lipsyncLang },
          (ev) => { if (ev?.lengthComputable && ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100)); }
        );
        if (cancelled) { head.stop?.(); return; }

        head.start?.();
        enhanceRealism(head, { ...CFG.enhance, ...renderOptions });
        setStatus('ready');
        onReady?.(head);

        unsubscribe = aliaAvatar.subscribe(handleCommand);
        scheduleIdleLife();
      } catch (e) {
        console.error('[alia-avatar] failed to start', e);
        if (!cancelled) { setStatus('error'); onError?.(e); }
      }
    })();

    const onVisibility = () => {
      const head = headRef.current;
      if (!head) return;
      if (document.hidden) head.stop?.(); else head.start?.();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      unsubscribe();
      clearAll();
      try { headRef.current?.stopSpeaking?.(); headRef.current?.stop?.(); headRef.current?.dispose?.(); } catch (_) {}
      headRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelUrl]);

  return (
    <div
      className={className}
      style={{ position: 'relative', width: '100%', height: '100%', minHeight: 320, ...style }}
      role="img"
      aria-label="ALIA, your assistant"
    >
      <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />
      {status === 'loading' && (
        <div style={overlayStyle} aria-live="polite">
          Loading ALIA{progress ? ` ${progress}%` : '…'}
        </div>
      )}
      {status === 'error' && <div style={overlayStyle} aria-live="assertive">ALIA’s realistic model could not load. Returning to the 3D fallback…</div>}
    </div>
  );
}

const overlayStyle = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  padding: 16,
  font: '14px/1.4 system-ui, sans-serif',
  color: 'inherit',
  opacity: 0.8,
  pointerEvents: 'none',
};
