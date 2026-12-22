/**
 * aliaFaceController.js
 * Independent facial animation controller for ALIA (spec sections 2, 3, 6, 7).
 *
 * Layered architecture (applied in priority order every frame):
 *   1. Lip-sync controller        (speech synchronisation - highest priority)
 *   2. Eye gaze controller        (independent L/R eyes + convergence)
 *   3. Blink controller           (per-lid, randomised realistic timing)
 *   4. Emotion controller         (full expression set, smooth cross-fades)
 *   5. Head & neck controller     (breathing, nod, sway, tilt; eyes lead gaze)
 *   6. Idle micro-animation       (occasional smile / look at camera)
 *
 * Output is a plain "face state" object. A renderer (e.g. ALIAAvatarStage.jsx Face)
 * applies it to scene nodes. The controller owns all damping/timers so the renderer
 * stays thin. It is framework-agnostic (no React/Three.js dependency).
 */

import {
  boundariesToWords,
  buildPhonemeVisemeTimeline,
  visemeToTargets,
} from './phonemeViseme.js';

const DEFAULTS = {
  intensity: 1,
  performance: 'high',
  blinkCloseMin: 100, blinkCloseMax: 200,
  blinkOpenMin: 150, blinkOpenMax: 250,
  blinkIntervalMin: 2600, blinkIntervalMax: 6000,
  doubleBlinkChance: 0.25,
  thinkingBlinkCloseMax: 320,
  gazeSaccadeMin: 1500, gazeSaccadeMax: 4000,
  gazeRange: 0.14,
  convergenceNear: 0.06,
  headBreathAmp: 0.010, headBreathSpeed: 0.30,
  headSwayAmp: 0.016, headSwaySpeed: 0.36,
  headNodAmp: 0.007, headNodSpeed: 0.28,
  headTiltAmp: 0.018, headTiltSpeed: 0.5,
  headFollowLag: 0.35,
  idleLifeMin: 9000, idleLifeMax: 22000,
};

const EXPRESSIONS = {
  neutral: { browLift: 0, browFurrow: 0, cornerLift: 0, cheek: 0, jaw: 0, squint: 0,
             headTilt: 0, lidDroop: 0, smile: 0.1 },
  happy:   { browLift: 0, browFurrow: 0, cornerLift: 0.02, cheek: 0.08, jaw: 0, squint: 0.05,
             headTilt: 0, lidDroop: 0, smile: 0.5 },
  genuine: { browLift: 0, browFurrow: 0, cornerLift: 0.03, cheek: 0.16, jaw: 0, squint: 0.14,
             headTilt: 0, lidDroop: 0, smile: 0.85 },
  thinking: { browLift: 0.008, browFurrow: 0, cornerLift: -0.006, cheek: 0, jaw: 0, squint: 0,
              headTilt: 0.025, lidDroop: 0, smile: 0 },
  curious:  { browLift: 0.022, browFurrow: 0, cornerLift: 0, cheek: 0.03, jaw: 0, squint: 0,
              headTilt: 0.045, lidDroop: 0, smile: 0.1 },
  surprised: { browLift: 0.055, browFurrow: 0, cornerLift: -0.005, cheek: 0.02, jaw: 0.03,
               squint: -0.025, headTilt: 0, lidDroop: -0.05, smile: 0 },
  concerned: { browLift: 0.014, browFurrow: 0.05, cornerLift: -0.014, cheek: 0.03, jaw: 0,
               squint: 0, headTilt: 0.035, lidDroop: 0.04, smile: 0.2 },
  confused:  { browLift: 0.01, browFurrow: 0.02, cornerLift: -0.008, cheek: 0.02, jaw: 0,
               squint: 0, headTilt: 0.05, lidDroop: 0, smile: 0 },
  explaining: { browLift: 0.006, browFurrow: 0, cornerLift: 0.015, cheek: 0.07, jaw: 0,
                squint: 0.02, headTilt: 0.015, lidDroop: 0, smile: 0.4 },
  apologetic: { browLift: 0.008, browFurrow: 0.02, cornerLift: -0.01, cheek: 0.04, jaw: 0,
                squint: 0.03, headTilt: -0.02, lidDroop: 0.05, smile: 0.25 },
  excited:   { browLift: 0.02, browFurrow: 0, cornerLift: 0.045, cheek: 0.2, jaw: 0, squint: 0.06,
               headTilt: 0.02, lidDroop: 0, smile: 1 },
  listening: { browLift: 0.006, browFurrow: 0, cornerLift: 0, cheek: 0.04, jaw: 0, squint: 0,
               headTilt: 0, lidDroop: 0, smile: 0.2 },
};

const MOOD_TO_EXPRESSION = {
  neutral: 'neutral', happy: 'happy', love: 'genuine', sad: 'concerned',
  angry: 'concerned', fear: 'concerned', grateful: 'genuine',
  thoughtful: 'thinking', surprised: 'surprised', confident: 'happy',
  reassured: 'happy', empathetic: 'concerned', thinking: 'thinking',
  curious: 'curious', confused: 'confused', explaining: 'explaining',
  apologetic: 'apologetic', excited: 'excited', listening: 'listening',
};

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function damp(cur, target, lambda, dt) {
  return cur + (target - cur) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}
function rand(min, max) { return min + Math.random() * (max - min); }

export class ALIAFaceController {
  constructor(opts = {}) {
    this.opts = { ...DEFAULTS, ...opts };
    this._now = performance.now();

    this.eyes = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 }, convergence: 0 };
    this.lids = { left: 0, right: 0 };
    this.brows = {
      left: { lift: 0, furrow: 0, tilt: 0 },
      right: { lift: 0, furrow: 0, tilt: 0 },
    };
    this.mouth = { jaw: 0, open: 0, upperY: 0, lowerY: 0, cornerLift: 0,
                   cheek: 0, width: 1, fullness: 1 };
    this.head = { pos: [0, 0, 0], rot: [0, 0, 0] };
    this.expression = 'neutral';
    this.expressionWeight = 0;

    this._blink = {
      phase: 0, nextBlink: rand(this.opts.blinkIntervalMin, this.opts.blinkIntervalMax),
      lidTarget: 0, lidL: 0, lidR: 0, doublePending: false, doubleTimer: 0,
      phaseStart: null, lidAsym: { l: 1, r: 1 }, closeMs: 0, openMs: 0,
    };
    this._gaze = { target: { x: 0, y: 0 }, cur: { x: 0, y: 0 }, nextSaccade: 0 };
    this._emotion = { current: 'neutral', target: 'neutral', weight: 0,
      start: 0, duration: 700 };
    this._lipSync = { events: [], startTime: null, duration: 0,
      cur: { viseme: 'rest', weight: 0 } };
    this._idle = { nextLife: performance.now() +
      rand(this.opts.idleLifeMin, this.opts.idleLifeMax) };

    this._state = 'idle';
    this._text = '';
    this._headGazeTargetX = 0;
    this._headGazeTargetY = 0;
  }

  setSpeech(text, boundaries, startTime) {
    this._text = String(text || '');
    const words = boundariesToWords(this._text, boundaries || []);
    const start = startTime == null ? performance.now() : startTime;
    const events = buildPhonemeVisemeTimeline(words);
    this._lipSync.events = events;
    this._lipSync.startTime = start;
    this._lipSync.duration = events.length
      ? events[events.length - 1].t + events[events.length - 1].duration
      : 0;
  }

  setState(state) { this._state = state; }
  setExpression(expression) {
    if (EXPRESSIONS[expression]) {
      this._emotion.target = expression;
      this._emotion.start = performance.now();
      this._emotion.duration = 700;
    }
  }
  setMood(mood) {
    this.setExpression(MOOD_TO_EXPRESSION[mood] || 'neutral');
  }
  setGaze(x, y) {
    this._gaze.target.x = clamp(Number(x), -1, 1);
    this._gaze.target.y = clamp(Number(y), -1, 1);
    this._gaze.nextSaccade = 0;
  }
  setAudioClock(t) { this._now = t; }

  _lipSyncLayer(dt, now) {
    const speaking = this._state === 'speaking' && this._lipSync.events.length;
    const evs = this._lipSync.events;
    let weight = 0;
    let cur = { viseme: 'rest', weight: 0 };

    if (speaking && this._lipSync.startTime != null) {
      const elapsed = now - this._lipSync.startTime;
      let active = null;
      for (const e of evs) {
        const end = e.t + e.duration;
        if (elapsed >= e.t && elapsed <= end) { active = e; break; }
        if (elapsed >= e.t) active = e;
      }
      if (active) {
        const inWindow = elapsed >= active.t && elapsed <= active.t + active.duration;
        cur = { viseme: active.viseme, weight: inWindow ? 1 : 0.35 };
      }
      weight = cur.weight;
      const last = evs[evs.length - 1];
      if (elapsed > last.t + last.duration + 300) {
        this._lipSync.events = [];
        this._lipSync.startTime = null;
      }
    }
    this._lipSync.cur = cur;

    const ex = EXPRESSIONS[this.expression] || EXPRESSIONS.neutral;
    const vt = visemeToTargets(cur.viseme);
    const w = clamp(weight, 0, 1);
    const m = this.mouth;
    m.jaw = damp(m.jaw, ex.jaw * 0.6 + vt.jaw * w, 16, dt);
    m.open = damp(m.open, vt.open * w, 16, dt);
    m.upperY = damp(m.upperY, vt.upperY * w, 14, dt);
    m.lowerY = damp(m.lowerY, vt.lowerY * w, 14, dt);
    m.cornerLift = damp(m.cornerLift, ex.cornerLift + vt.cornerLift * w, 10, dt);
    m.cheek = damp(m.cheek, ex.cheek + vt.cheek * w, 10, dt);
    m.width = damp(m.width, 1 + (vt.width - 1) * w, 10, dt);
    m.fullness = damp(m.fullness, 1 + (vt.fullness - 1) * w, 10, dt);
  }

  _eyeGazeLayer(dt) {
    const g = this._gaze;
    const now = performance.now();
    const intensity = this.opts.intensity;

    if (now >= g.nextSaccade && this._state !== 'speaking') {
      g.target = {
        x: (Math.random() - 0.5) * 0.16 * intensity,
        y: (Math.random() - 0.5) * 0.10 * intensity,
      };
      g.nextSaccade = now + rand(this.opts.gazeSaccadeMin, this.opts.gazeSaccadeMax);
    }

    let targetX = g.target.x;
    let targetY = g.target.y;
    if (this._state === 'thinking') {
      targetY -= 0.12;
    } else if (this._state === 'listening') {
      targetX = 0; targetY = 0;
    }

    const range = this.opts.gazeRange * intensity;
    const tx = clamp(targetX, -1, 1) * range;
    const ty = clamp(targetY, -1, 1) * range;
    g.cur.x = damp(g.cur.x, tx, 3, dt);
    g.cur.y = damp(g.cur.y, ty, 3, dt);

    const conv = Math.abs(g.cur.x) * this.opts.convergenceNear;
    this.eyes.convergence = conv;

    const eyeScale = intensity;
    this.eyes.left.x = g.cur.x * 0.10 - conv * 0.5;
    this.eyes.left.y = g.cur.y * 0.08;
    this.eyes.right.x = g.cur.x * 0.10 + conv * 0.5;
    this.eyes.right.y = g.cur.y * 0.08;

    this._headGazeTargetX = g.cur.x;
    this._headGazeTargetY = g.cur.y;
  }

  _blinkLayer(dt) {
    const b = this._blink;
    const now = performance.now();
    const thinking = this._state === 'thinking';
    const speaking = this._state === 'speaking';
    const baseInterval = speaking
      ? this.opts.blinkIntervalMax * 1.6
      : rand(this.opts.blinkIntervalMin, this.opts.blinkIntervalMax);

    if (b.phase === 0 && now >= b.nextBlink) {
      const closeMs = thinking ? rand(this.opts.blinkCloseMin, this.opts.thinkingBlinkCloseMax)
        : rand(this.opts.blinkCloseMin, this.opts.blinkCloseMax);
      b.phase = 1;
      b.phaseStart = now;
      b.closeMs = closeMs;
      b.openMs = rand(this.opts.blinkOpenMin, this.opts.blinkOpenMax);
      b.lidAsym = { l: 0.88 + Math.random() * 0.24, r: 0.88 + Math.random() * 0.24 };
      b.doublePending = Math.random() < this.opts.doubleBlinkChance && !thinking;
      b.nextBlink = now + b.closeMs + b.openMs + rand(700, 1800);
    }

    let target = 0;
    if (b.phase === 1) {
      const p = clamp((now - b.phaseStart) / b.closeMs, 0, 1);
      target = Math.sin(p * Math.PI / 2);
      if (p >= 1) { b.phase = 2; b.phaseStart = now; }
    } else if (b.phase === 2) {
      target = 1;
      if (now - b.phaseStart >= 60) { b.phase = 3; b.phaseStart = now; }
    } else if (b.phase === 3) {
      const p = clamp((now - b.phaseStart) / b.openMs, 0, 1);
      target = 1 - Math.sin(p * Math.PI / 2);
      if (p >= 1) {
        b.phase = 0;
        b.phaseStart = null;
        if (b.doublePending) {
          b.doublePending = false;
          b.phase = 1;
          b.phaseStart = now;
          b.closeMs = rand(this.opts.blinkCloseMin, this.opts.blinkCloseMax);
          b.openMs = rand(this.opts.blinkOpenMin, this.opts.blinkOpenMax);
          b.nextBlink = now + b.closeMs + b.openMs + rand(700, 1800);
        }
      }
    }

    const lidAmount = clamp(target, 0, 1);
    this.lids.left = damp(this.lids.left, lidAmount * b.lidAsym.l, 10, dt);
    this.lids.right = damp(this.lids.right, lidAmount * b.lidAsym.r, 10, dt);
  }

  _emotionLayer(dt) {
    const e = this._emotion;
    const now = performance.now();
    const speaking = this._state === 'speaking';
    if (e.target !== e.current) {
      const elapsed = now - e.start;
      const t = clamp(elapsed / e.duration, 0, 1);
      const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      e.weight = ease;
      if (t >= 1) { e.current = e.target; e.weight = 1; }
    } else {
      e.weight = 1;
    }
    this.expression = e.current;
    this.expressionWeight = e.weight;
    const speakDamp = speaking ? 0.55 : 1.0;
    const w = clamp(e.weight * speakDamp * this.opts.intensity, 0, 1);
    const ex = EXPRESSIONS[e.current] || EXPRESSIONS.neutral;
    const m = this.mouth;
    m.cornerLift = damp(m.cornerLift, ex.cornerLift * w, 8, dt);
    m.cheek = damp(m.cheek, ex.cheek * w, 8, dt);
    this.brows.left.lift = damp(this.brows.left.lift, ex.browLift * w, 6, dt);
    this.brows.right.lift = damp(this.brows.right.lift, ex.browLift * w, 6, dt);
    const furrow = ex.browFurrow * w;
    this.brows.left.furrow = damp(this.brows.left.furrow, furrow, 6, dt);
    this.brows.right.furrow = damp(this.brows.right.furrow, furrow, 6, dt);
    if (e.current === 'confused') {
      this.brows.left.lift = damp(this.brows.left.lift, ex.browLift * w + 0.012, 6, dt);
    }
  }

  _headNeckLayer(dt) {
    const now = performance.now();
    const t = now * 0.001;
    const intensity = this.opts.intensity;
    const ex = EXPRESSIONS[this.expression] || EXPRESSIONS.neutral;
    const h = this.head;

    const breath = Math.sin(t * this.opts.headBreathSpeed) * this.opts.headBreathAmp * intensity;
    h.pos[1] = damp(h.pos[1], breath, 3.2, dt);

    const sway = Math.sin(t * this.opts.headSwaySpeed + 1) * this.opts.headSwayAmp * intensity;

    const nodBase = (this._state === 'listening' || this._state === 'speaking') ? 1 : 0.3;
    const nod = Math.sin(t * this.opts.headNodSpeed + 0.7) * this.opts.headNodAmp * intensity * nodBase;

    const targetX = (this._headGazeTargetX || 0) * 0.25 * intensity;
    const targetY = (this._headGazeTargetY || 0) * 0.15 * intensity;
    h.rot[2] = damp(h.rot[2], ex.headTilt + targetX * 0.5, 3, dt);
    h.rot[0] = damp(h.rot[0], nod - targetY, 2.8, dt);
    h.rot[1] = damp(h.rot[1], sway + targetX, 3, dt);
    h.pos[0] = damp(h.pos[0], targetX * 0.12, 3, dt);
  }

  _idleLayer(dt) {
    const now = performance.now();
    const id = this._idle;
    if (this._state !== 'idle' && this._state !== 'listening') return;
    if (now < id.nextLife) return;
    const intensity = this.opts.intensity;
    if (Math.random() < 0.5 * intensity) {
      this.setGaze(0, 0);
    } else {
      this.setExpression('happy');
      setTimeout(() => { this.setExpression('neutral'); }, 2200);
    }
    id.nextLife = now + rand(this.opts.idleLifeMin, this.opts.idleLifeMax);
  }

  update() {
    const now = performance.now();
    const dt = Math.min(Math.max(0, now - this._now), 60) / 1000;
    this._now = now;

    this._lipSyncLayer(dt, now);
    this._eyeGazeLayer(dt);
    this._blinkLayer(dt);
    this._emotionLayer(dt);
    this._headNeckLayer(dt);
    this._idleLayer(dt);

    return this.state();
  }

  state() {
    return {
      eyes: { left: { ...this.eyes.left }, right: { ...this.eyes.right }, convergence: this.eyes.convergence },
      lids: { ...this.lids },
      brows: { left: { ...this.brows.left }, right: { ...this.brows.right } },
      mouth: { ...this.mouth },
      head: { pos: [...this.head.pos], rot: [...this.head.rot] },
      expression: this.expression,
      expressionWeight: this.expressionWeight,
      speaking: this._state === 'speaking',
    };
  }
}

export default ALIAFaceController;

