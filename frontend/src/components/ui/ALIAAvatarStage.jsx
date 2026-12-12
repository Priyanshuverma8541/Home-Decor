import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useCallback } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  ALIA_CHARACTER_IDENTITY,
  getAliaExpression,
  ALIA_EXPRESSIONS,
  isPositiveExpression,
} from "./aliaIdentity.js";
import AliaAvatarSwitch from "../../alia-avatar/AliaAvatarSwitch.jsx";
import { buildVisemeTimeline, estimateSpeechSeconds } from "../../alia-avatar/speechPayload.js";
import "./ALIAAvatarStage.css";

const DEFAULTS = {
  skinColor: "#d7a982",
  eyeColor: "#725039",
  hairColor: "#8c412a",
  hoodieColor: "#31383b",
  headphoneColor: "#34383c",
  motionIntensity: 0.6,
  faceWidth: 1,
  jawWidth: 0.96,
  chinLength: 1,
  eyeScale: 1,
  eyeSpacing: 1,
  noseWidth: 1,
  noseLength: 1,
  lipWidth: 1,
  lipFullness: 0.92,
  cheekFullness: 0.4,
  hairVolume: 1,
};

const damp = (value, target, lambda, delta) =>
  value + (target - value) * (1 - Math.exp(-lambda * Math.max(0, delta)));

/* ---------- procedural textures (no external assets) ---------- */
function makeCanvasTexture(draw, w = 512, h = 512) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function pseed(x, y) {
  return Math.sin(x * 12.9898 + y * 78.233 + 4.1) * 43758.5453;
}

const poreTexture = makeCanvasTexture((ctx, w, h) => {
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = ((pseed(x * 0.04, y * 0.04) % 1) + 1) % 1;
      const g = 196 + Math.floor(n * 34);
      const i = (y * w + x) * 4;
      img.data[i] = g;
      img.data[i + 1] = g - 14;
      img.data[i + 2] = g - 22;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}, 512, 512);
poreTexture.wrapS = poreTexture.wrapT = THREE.RepeatWrapping;
poreTexture.repeat.set(6, 6);

const blushTexture = makeCanvasTexture((ctx, w, h) => {
  const r = ctx.createRadialGradient(w * 0.44, h * 0.52, 0, w * 0.44, h * 0.52, w * 0.62);
  r.addColorStop(0, "rgba(202, 116, 106, 0)");
  r.addColorStop(0.5, "rgba(198, 108, 98, 0.42)");
  r.addColorStop(1, "rgba(198, 108, 98, 0)");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, w, h);
}, 512, 512);

const irisTexture = makeCanvasTexture((ctx, w, h) => {
  const cx = w / 2, cy = h / 2, r = w / 2;
  for (let ring = 0; ring < 8; ring++) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * (1 - ring / 9), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(50, 34, 26, ${0.1 + (ring % 2) * 0.07})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.93, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(16, 10, 8, 0.55)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.985, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(28, 18, 14, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
}, 512, 512);

const scleraTexture = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#fdfaf2";
  ctx.fillRect(0, 0, w, h);
  for (let v = 0; v < 12; v++) {
    ctx.beginPath();
    const x = Math.random() * w, y = Math.random() * h;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (Math.random() * 60 - 30), y + (Math.random() * 30 - 15), x + (Math.random() * 35), y + (Math.random() * 50));
    ctx.strokeStyle = "rgba(120, 78, 68, 0.09)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}, 512, 256);

function makeSkinMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    map: poreTexture,
    roughnessMap: poreTexture,
    roughness: 0.66,
    metalness: 0,
    sheen: 0.2,
    sheenColor: "#f6d0b0",
    sheenRoughness: 0.6,
    clearcoat: 0.09,
    clearcoatRoughness: 0.4,
  });
}

function makeEyeMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    map: irisTexture,
    roughness: 0.26,
    metalness: 0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.15,
  });
}

/* ---------- viseme targets (mouth shape weights) ---------- */
const VISEMES = {
  rest: { jaw: 0, open: 0, upperY: 0, lowerY: 0, cornerLift: 0, cheek: 0, width: 1, fullness: 1 },
  M: { jaw: 0, open: 0, upperY: 0.006, lowerY: -0.004, cornerLift: 0, cheek: 0, width: 1.03, fullness: 1.06 },
  aa: { jaw: 0.12, open: 0.10, upperY: 0.01, lowerY: -0.115, cornerLift: 0, cheek: 0.05, width: 0.94, fullness: 0.9 },
  E: { jaw: 0.05, open: 0.03, upperY: 0.005, lowerY: -0.02, cornerLift: 0.035, cheek: 0.1, width: 1.14, fullness: 0.84 },
  I: { jaw: 0.04, open: 0.02, upperY: 0.004, lowerY: -0.015, cornerLift: 0.025, cheek: 0.07, width: 1.08, fullness: 0.9 },
  O: { jaw: 0.06, open: 0.06, upperY: 0.007, lowerY: -0.055, cornerLift: -0.01, cheek: 0.03, width: 1, fullness: 1.08 },
  U: { jaw: 0.03, open: 0.02, upperY: 0.004, lowerY: -0.025, cornerLift: -0.025, cheek: 0.02, width: 0.9, fullness: 1.12 },
  smile: { jaw: 0, open: 0.015, upperY: 0.003, lowerY: -0.025, cornerLift: 0.05, cheek: 0.16, width: 1.18, fullness: 0.94 },
};

function expressionTargets(expression) {
  const b = {
    browLift: 0, browFurrow: 0, cornerLift: 0, cheek: 0, jaw: 0, squint: 0,
    headTilt: 0, smile: 0, lidDroop: 0,
  };
  switch (expression) {
    case "smile": b.cornerLift = 0.03; b.cheek = 0.12; b.smile = 0.9; break;
    case "excited": b.cornerLift = 0.045; b.cheek = 0.2; b.smile = 1; b.browLift = 0.015; break;
    case "grateful": b.cornerLift = 0.022; b.cheek = 0.09; b.smile = 0.7; b.browLift = 0.01; break;
    case "reassured": b.cornerLift = 0.018; b.cheek = 0.07; b.smile = 0.55; break;
    case "confident": b.cornerLift = 0.025; b.cheek = 0.1; b.smile = 0.8; break;
    case "concerned": b.browFurrow = 0.05; b.cornerLift = -0.014; b.cheek = 0.03; b.headTilt = 0.035; break;
    case "empathetic": b.browLift = 0.014; b.cornerLift = 0.014; b.cheek = 0.06; b.smile = 0.45; break;
    case "surprised": b.browLift = 0.05; b.jaw = 0.03; b.squint = -0.025; break;
    case "thoughtful": b.browLift = 0.01; b.cornerLift = -0.006; b.headTilt = 0.025; break;
    case "listening": b.browLift = 0.006; b.smile = 0.2; break;
    case "neutral": b.smile = 0.15; break;
    default: break;
  }
  return b;
}

function Eye({ x, skin, irisColor, eyeRef, upperLidRef, irisRef, pupilRef, scale = 1 }) {
  return (
    <group ref={eyeRef} position={[x, 0.262, 0.435]} scale={[scale, scale, scale]}>
      <mesh position={[0, 0, -0.018]} scale={[0.152, 0.088, 0.022]}>
        <sphereGeometry args={[1, 44, 32]} />
        <meshPhysicalMaterial color="#4a3730" roughness={0.9} transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh scale={[0.142, 0.08, 0.044]}>
        <sphereGeometry args={[1, 50, 38]} />
        <meshPhysicalMaterial color="#fdf7ec" map={scleraTexture} roughness={0.38} clearcoat={0.12} />
      </mesh>
      <mesh ref={irisRef} position={[0.006, -0.002, 0.037]} scale={[0.051, 0.054, 0.018]}>
        <sphereGeometry args={[1, 50, 38]} />
        <meshPhysicalMaterial color={irisColor} map={irisTexture} roughness={0.26} clearcoat={0.55} clearcoatRoughness={0.15} />
      </mesh>
      <mesh ref={pupilRef} position={[0.006, -0.002, 0.052]} scale={[0.023, 0.023, 0.011]}>
        <sphereGeometry args={[1, 36, 28]} />
        <meshStandardMaterial color="#0c0a09" roughness={0.15} />
      </mesh>
      <mesh position={[0, 0, 0.048]} scale={[0.148, 0.084, 0.02]}>
        <sphereGeometry args={[1, 50, 36]} />
        <meshPhysicalMaterial color="#eef4f8" roughness={0.07} transparent opacity={0.92} clearcoat={1} clearcoatRoughness={0.1} envMapIntensity={1.6} depthWrite={false} />
      </mesh>
      <mesh ref={upperLidRef} position={[0, 0.013, 0.056]} scale={[0.15, 0.04, 0.042]}>
        <sphereGeometry args={[1, 40, 30]} />
        <meshStandardMaterial color={skin} roughness={0.88} />
      </mesh>
      <mesh position={[0, -0.014, 0.053]} scale={[0.13, 0.026, 0.038]}>
        <sphereGeometry args={[1, 36, 24]} />
        <meshStandardMaterial color="#b88770" roughness={0.9} />
      </mesh>
      <mesh position={[-0.058, -0.008, 0.05]} scale={[0.01, 0.009, 0.006]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#e8a085" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Brow({ x, side, ref, scale = 1 }) {
  return (
    <mesh
      ref={ref}
      position={[x, 0.4, 0.455]}
      rotation={[0, 0, side * 0.06]}
      scale={[0.17 * scale, 0.03, 0.022]}
    >
      <sphereGeometry args={[1, 40, 24]} />
      <meshStandardMaterial color="#594037" roughness={0.92} />
    </mesh>
  );
}

function createHeadGeometry(profile = DEFAULTS) {
  const rings = [
    [-0.94, 0.14, 0.22], [-0.82, 0.29, 0.32], [-0.63, 0.42, 0.4], [-0.38, 0.53, 0.45],
    [-0.08, 0.62, 0.47], [0.20, 0.6, 0.46], [0.48, 0.55, 0.44], [0.70, 0.47, 0.4], [0.88, 0.32, 0.32], [0.96, 0.06, 0.1],
  ];
  const positions = [], uvs = [], indices = [];
  const vertical = 100, around = 130;
  for (let iy = 0; iy <= vertical; iy++) {
    const v = iy / vertical, p = v * (rings.length - 1), i = Math.min(Math.floor(p), rings.length - 2), f = p - i;
    const baseY = -0.94 + 1.9 * v;
    const chinBlend = THREE.MathUtils.clamp((-baseY - 0.2) / 0.72, 0, 1);
    const y = baseY * (1 + (profile.chinLength - 1) * chinBlend);
    const jawBlend = THREE.MathUtils.clamp((-baseY + 0.08) / 0.72, 0, 1);
    const width = THREE.MathUtils.lerp(rings[i][1], rings[i + 1][1], f) * profile.faceWidth * (1 + (profile.jawWidth - 1) * jawBlend);
    const depth = THREE.MathUtils.lerp(rings[i][2], rings[i + 1][2], f);
    const asym = (iy % 2 === 0 ? 1 : -1) * 0.0012 * (1 - v);
    for (let ix = 0; ix <= around; ix++) {
      const a = (ix / around) * Math.PI * 2;
      positions.push(Math.cos(a) * width + asym, y, Math.sin(a) * depth);
      uvs.push(ix / around, v);
    }
  }
  for (let iy = 0; iy < vertical; iy++) for (let ix = 0; ix < around; ix++) {
    const a = iy * (around + 1) + ix, b = a + around + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

function Face({ state, profile, text, voiceRate = 1, skin, irisColor }) {
  const expression = getAliaExpression(state);
  const ex = expressionTargets(expression);
  const isSpeaking = state === "speaking";

  const headRef = useRef();
  const eyeLRef = useRef(), eyeRRef = useRef();
  const lidLRef = useRef(), lidRRef = useRef();
  const irisLRef = useRef(), irisRRef = useRef();
  const pupilLRef = useRef(), pupilRRef = useRef();
  const browLRef = useRef(), browRRef = useRef();
  const mouthRef = useRef(), teethRef = useRef(), upperLipRef = useRef(), lowerLipRef = useRef();
  const cornerLRef = useRef(), cornerRRef = useRef();
  const cheekLRef = useRef(), cheekRRef = useRef();
  const hairRef = useRef();

  const intensity = useMemo(() => THREE.MathUtils.clamp(Number(profile.motionIntensity ?? DEFAULTS.motionIntensity), 0, 1), [profile.motionIntensity]);
  const eyeScale = Number(profile.eyeScale ?? DEFAULTS.eyeScale);
  const eyeSpacing = Number(profile.eyeSpacing ?? DEFAULTS.eyeSpacing);
  const baseX = 0.225 * eyeSpacing;

  /* ---------- viseme lip-sync timeline (syncs with ALIA's speech) ---------- */
  const visemeEventsRef = useRef([]);
  const speakStartRef = useRef(null);
  const prevStateRef = useRef(state);
  const mouthTargetRef = useRef({ viseme: "rest", weight: 0 });
  const mouthCurRef = useRef({ jaw: 0, open: 0, upperY: 0, lowerY: 0, cornerLift: 0, cheek: 0, width: 1, fullness: 1 });

  useEffect(() => {
    const started = isSpeaking && prevStateRef.current !== "speaking";
    prevStateRef.current = state;
    if (started && text) {
      const durationMs = estimateSpeechSeconds(text, 2.5 * Math.max(0.5, voiceRate)) * 1000;
      visemeEventsRef.current = buildVisemeTimeline(text, durationMs);
      speakStartRef.current = performance.now();
    }
    if (!isSpeaking) {
      speakStartRef.current = null;
      visemeEventsRef.current = [];
      mouthTargetRef.current = { viseme: "rest", weight: 0 };
    }
  }, [state, text, voiceRate, isSpeaking]);

  /* ---------- idle life: blinks and gaze saccades ---------- */
  const blinkRef = useRef(0);
  const saccadeRef = useRef(0);
  const saccadeTargetRef = useRef({ x: 0, y: 0, __next: 2200 });
  const saccadeCurRef = useRef({ x: 0, y: 0 });

  const upperLipGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.16, -0.365);
    shape.bezierCurveTo(-0.12, -0.35, -0.085, -0.315, -0.04, -0.337);
    shape.bezierCurveTo(-0.02, -0.345, -0.012, -0.349, 0, -0.343);
    shape.bezierCurveTo(0.02, -0.349, 0.03, -0.345, 0.045, -0.337);
    shape.bezierCurveTo(0.09, -0.315, 0.12, -0.35, 0.16, -0.365);
    shape.bezierCurveTo(0.12, -0.394, 0.055, -0.401, 0, -0.395);
    shape.bezierCurveTo(-0.065, -0.401, -0.12, -0.394, -0.16, -0.365);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.004, bevelThickness: 0.004, curveSegments: 20 });
  }, []);
  const lowerLipGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.155, -0.382);
    shape.bezierCurveTo(-0.12, -0.414, -0.07, -0.46, 0, -0.463);
    shape.bezierCurveTo(0.07, -0.46, 0.12, -0.414, 0.155, -0.382);
    shape.bezierCurveTo(0.11, -0.399, 0.05, -0.402, 0, -0.4);
    shape.bezierCurveTo(-0.055, -0.402, -0.11, -0.399, -0.155, -0.382);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.004, bevelThickness: 0.004, curveSegments: 20 });
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const now = performance.now();
    const speaking = isSpeaking && !!text;

    /* ---- viseme target from timeline ---- */
    let target = { ...VISEMES.rest };
    if (speaking && visemeEventsRef.current.length && speakStartRef.current) {
      const elapsed = now - speakStartRef.current;
      const events = visemeEventsRef.current;
      let active = null;
      for (const e of events) {
        const end = e.t + (e.duration || 260);
        if (elapsed >= e.t && elapsed <= end) { active = e; break; }
        if (elapsed >= e.t) active = e;
      }
      if (active) {
        const inWindow = elapsed >= active.t && elapsed <= active.t + (active.duration || 260);
        target = { ...VISEMES[active.viseme] || VISEMES.rest, weight: active.weight * (inWindow ? 1 : 0.35) };
      }
      if (elapsed > events[events.length - 1].t + (events[events.length - 1].duration || 260) + 300) {
        speakStartRef.current = null;
        visemeEventsRef.current = [];
      }
    }

    /* ---- blend mouth toward target + expression modifiers ---- */
    const mt = mouthTargetRef.current;
    const mc = mouthCurRef.current;
    const blend = (k, v) => (mc[k] = damp(mc[k], v, 14, delta));
    const w = Math.max(0, Math.min(1, mt.weight));
    blend("jaw", (target.jaw * w) + ex.jaw * 0.6);
    blend("open", target.open * w);
    blend("upperY", target.upperY * w);
    blend("lowerY", target.lowerY * w);
    blend("cornerLift", (target.cornerLift * w) + ex.cornerLift);
    blend("cheek", (target.cheek * w) + ex.cheek);
    blend("width", 1 + (target.width - 1) * w);
    blend("fullness", 1 + (target.fullness - 1) * w);

    /* ---- head: breathing + idle sway + expression tilt ---- */
    const breath = Math.sin(t * 0.3) * 0.012 * intensity;
    const sway = Math.sin(t * 0.37 + 1) * 0.018 * intensity + (expression === "thinking" ? 0.05 : 0);
    const nod = Math.sin(t * 0.29 + 0.7) * 0.008 * intensity;
    if (headRef.current) {
      headRef.current.position.y = damp(headRef.current.position.y, 1.64 + breath, 3.2, delta);
      headRef.current.rotation.z = damp(headRef.current.rotation.z, ex.headTilt + Math.sin(t * 0.55) * 0.016 * intensity, 3, delta);
      headRef.current.rotation.y = damp(headRef.current.rotation.y, sway, 3, delta);
      headRef.current.rotation.x = damp(headRef.current.rotation.x, nod, 2.8, delta);
    }

    /* ---- blinks (occasional self-triggered blinks) ---- */
    let blink = blinkRef.current;
    if (Math.random() < 0.0018) blinkRef.current = 1;
    if (blink > 0) {
      blink = damp(blink, 0, 9, delta);
      const phase = Math.sin((1 - blink) * Math.PI);
      blinkRef.current = blink;
      blink = phase;
    }
    const squint = Math.max(0, ex.squint, isPositiveExpression(expression) ? 0.18 : 0);
    const lidAmount = Math.min(1, blink + squint * 0.5);
    if (lidLRef.current) lidLRef.current.rotation.x = damp(lidLRef.current.rotation.x ?? 0, lidAmount * 0.52, 10, delta);
    if (lidRRef.current) lidRRef.current.rotation.x = damp(lidRRef.current.rotation.x ?? 0, lidAmount * 0.52, 10, delta);

    /* ---- gaze saccades ---- */
    if (now - saccadeRef.current > saccadeTargetRef.current.__next) {
      saccadeTargetRef.current = { x: (Math.random() - 0.5) * 0.12, y: (Math.random() - 0.5) * 0.08, __next: 1800 + Math.random() * 3000 };
      saccadeRef.current = now;
    }
    saccadeCurRef.current.x = damp(saccadeCurRef.current.x, saccadeTargetRef.current.x, 2.2, delta);
    saccadeCurRef.current.y = damp(saccadeCurRef.current.y, saccadeTargetRef.current.y, 2.2, delta);
    const gx = saccadeCurRef.current.x;
    const gy = saccadeCurRef.current.y;
    const eyeGazeRange = 0.026;
    for (const [eye, iris, pupil] of [[eyeLRef, irisLRef, pupilLRef], [eyeRRef, irisRRef, pupilRRef]]) {
      if (!eye || !iris || !pupil) continue;
      eye.current.rotation.y = damp(eye.current.rotation.y ?? 0, gx * 0.12, 3, delta);
      eye.current.rotation.x = damp(eye.current.rotation.x ?? 0, -gy * 0.1, 3, delta);
      const offX = gx * eyeGazeRange;
      const offY = gy * eyeGazeRange;
      iris.current.position.x = damp(iris.current.position.x, 0.006 + offX, 5, delta);
      iris.current.position.y = damp(iris.current.position.y, -0.002 + offY, 5, delta);
      pupil.current.position.x = damp(pupil.current.position.x, 0.006 + offX, 5, delta);
      pupil.current.position.y = damp(pupil.current.position.y, -0.002 + offY, 5, delta);
    }

    /* ---- brows ---- */
    const browLift = ex.browLift + (expression === "thinking" ? 0.006 : 0);
    const browFurrow = ex.browFurrow;
    const browTilt = (expression === "concerned" ? -0.12 : expression === "excited" ? 0.14 : 0.06 * Math.sin(t * 0.7) * intensity);
    if (browLRef.current) {
      browLRef.current.position.y = damp(browLRef.current.position.y, 0.395 + browLift + Math.sin(t * 0.8) * 0.003 * intensity, 5, delta);
      browLRef.current.rotation.z = damp(browLRef.current.rotation.z, browTilt - browFurrow * 0.5, 5, delta);
    }
    if (browRRef.current) {
      browRRef.current.position.y = damp(browRRef.current.position.y, 0.395 + browLift, 5, delta);
      browRRef.current.rotation.z = damp(browRRef.current.rotation.z, -browTilt - browFurrow * 0.5, 5, delta);
    }

    /* ---- mouth + cheeks ---- */
    const smile = ex.smile;
    if (mouthRef.current) mouthRef.current.scale.y = damp(mouthRef.current.scale.y, 0.009 + mc.open + ex.jaw * 0.5, 16, delta);
    if (teethRef.current) teethRef.current.scale.y = damp(teethRef.current.scale.y, speaking ? 0.004 + mc.open * 0.25 : 0.001, 15, delta);
    if (upperLipRef.current) {
      upperLipRef.current.position.y = damp(upperLipRef.current.position.y, mc.upperY, 12, delta);
      upperLipRef.current.scale.x = damp(upperLipRef.current.scale.x, mc.width * profile.lipWidth, 10, delta);
      upperLipRef.current.scale.y = damp(upperLipRef.current.scale.y, mc.fullness * profile.lipFullness, 10, delta);
    }
    if (lowerLipRef.current) {
      lowerLipRef.current.position.y = damp(lowerLipRef.current.position.y, mc.lowerY, 12, delta);
      lowerLipRef.current.scale.x = damp(lowerLipRef.current.scale.x, mc.width * profile.lipWidth, 10, delta);
      lowerLipRef.current.scale.y = damp(lowerLipRef.current.scale.y, mc.fullness * profile.lipFullness, 10, delta);
    }
    const cornerLift = mc.cornerLift + smile * 0.028;
    if (cornerLRef.current) cornerLRef.current.position.y = damp(cornerLRef.current.position.y, -0.385 + cornerLift, 7, delta);
    if (cornerRRef.current) cornerRRef.current.position.y = damp(cornerRRef.current.position.y, -0.385 + cornerLift, 7, delta);
    const cheekOpacity = 0.03 + mc.cheek * 0.22 + smile * 0.15;
    for (const c of [cheekLRef, cheekRRef]) {
      if (c.current) c.current.material.opacity = damp(c.current.material.opacity ?? 0.03, cheekOpacity, 6, delta);
      if (c.current) c.current.scale.z = damp(c.current.scale.z ?? 0.015, 0.015 + mc.cheek * 0.03, 6, delta);
    }

    /* ---- hair secondary motion ---- */
    if (hairRef.current) {
      hairRef.current.rotation.z = damp(hairRef.current.rotation.z, Math.sin(t * 0.8) * 0.018 * intensity + (expression === "listening" ? -0.008 : 0), 2.8, delta);
      hairRef.current.rotation.y = damp(hairRef.current.rotation.y, Math.sin(t * 0.53 + 0.7) * 0.025 * intensity, 2.2, delta);
    }
  });

  return (
    <group ref={headRef} position={[0, 1.64, 0]}>
      <mesh geometry={useMemo(() => createHeadGeometry(profile), [profile.faceWidth, profile.jawWidth, profile.chinLength])} position={[0, 0, 0]}>
        <primitive object={skin} attach="material" />
      </mesh>
      <Eye x={-baseX} skin={profile.skinColor ?? DEFAULTS.skinColor} irisColor={irisColor} eyeRef={eyeLRef} upperLidRef={lidLRef} irisRef={irisLRef} pupilRef={pupilLRef} scale={eyeScale} />
      <Eye x={baseX} skin={profile.skinColor ?? DEFAULTS.skinColor} irisColor={irisColor} eyeRef={eyeRRef} upperLidRef={lidRRef} irisRef={irisRRef} pupilRef={pupilRRef} scale={eyeScale} />
      <Brow x={-baseX} side={-1} ref={browLRef} scale={eyeScale} />
      <Brow x={baseX} side={1} ref={browRRef} scale={eyeScale} />
      {[-1, 1].map((side) => (
        <mesh key={`cheek-${side}`} ref={side === -1 ? cheekLRef : cheekRRef} position={[side * 0.305, -0.055, 0.423]} scale={[0.1 + Number(profile.cheekFullness ?? DEFAULTS.cheekFullness) * 0.13, 0.06 + Number(profile.cheekFullness ?? DEFAULTS.cheekFullness) * 0.06, 0.015]}>
          <sphereGeometry args={[1, 40, 28]} />
          <meshPhysicalMaterial color="#c78373" roughness={0.9} transparent opacity={0.03} depthWrite={false} />
        </mesh>
      ))}
      <mesh geometry={useMemo(() => new THREE.LatheGeometry([
        new THREE.Vector2(0.022, -0.205), new THREE.Vector2(0.052, -0.192), new THREE.Vector2(0.076, -0.166),
        new THREE.Vector2(0.066, -0.137), new THREE.Vector2(0.048, -0.082), new THREE.Vector2(0.041, 0.01),
        new THREE.Vector2(0.032, 0.115), new THREE.Vector2(0.021, 0.19),
      ], 48), [])} position={[0, 0.015, 0.428]} scale={[Number(profile.noseWidth ?? DEFAULTS.noseWidth), Number(profile.noseLength ?? DEFAULTS.noseLength), 1]}>
        <primitive object={skin} attach="material" />
      </mesh>
      <mesh position={[0, -0.145, 0.484]} scale={[0.052 * Number(profile.noseWidth ?? DEFAULTS.noseWidth), 0.042, 0.032]}>
        <sphereGeometry args={[1, 32, 24]} />
        <primitive object={skin} attach="material" />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.057, -0.164, 0.493]} rotation={[0, 0, side * -0.18]} scale={[0.022, 0.008, 0.006]}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color="#8e5b4e" roughness={0.86} />
        </mesh>
      ))}
      <mesh ref={mouthRef} position={[0, -0.392, 0.52]} scale={[0.13 * Number(profile.lipWidth ?? DEFAULTS.lipWidth), 0.009, 0.012]}>
        <sphereGeometry args={[1, 32, 20]} />
        <meshStandardMaterial color="#401c20" roughness={0.8} />
      </mesh>
      <mesh ref={teethRef} position={[0, -0.381, 0.533]} scale={[0.086 * Number(profile.lipWidth ?? DEFAULTS.lipWidth), 0.001, 0.003]}>
        <sphereGeometry args={[1, 28, 16]} />
        <meshStandardMaterial color="#f5e6d6" roughness={0.42} />
      </mesh>
      <mesh ref={upperLipRef} geometry={upperLipGeometry} position={[0, 0, 0.51]} scale={[Number(profile.lipWidth ?? DEFAULTS.lipWidth), Number(profile.lipFullness ?? DEFAULTS.lipFullness), 1]}>
        <meshPhysicalMaterial color="#99554e" roughness={0.47} clearcoat={0.12} />
      </mesh>
      <mesh ref={lowerLipRef} geometry={lowerLipGeometry} position={[0, 0, 0.51]} scale={[Number(profile.lipWidth ?? DEFAULTS.lipWidth), Number(profile.lipFullness ?? DEFAULTS.lipFullness), 1]}>
        <meshPhysicalMaterial color="#a7635b" roughness={0.47} clearcoat={0.14} />
      </mesh>
      <mesh ref={cornerLRef} position={[-0.153, -0.374, 0.487]} scale={[0.012, 0.009, 0.007]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshPhysicalMaterial color="#99554e" roughness={0.5} />
      </mesh>
      <mesh ref={cornerRRef} position={[0.153, -0.374, 0.487]} scale={[0.012, 0.009, 0.007]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshPhysicalMaterial color="#99554e" roughness={0.5} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={`ear-${side}`} position={[side * 0.575, 0.01, 0]}>
          <mesh scale={[0.13, 0.23, 0.105]}>
            <sphereGeometry args={[1, 24, 18]} />
            <primitive object={skin} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0.09]} scale={[0.05, 0.105, 0.018]}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshStandardMaterial color="#a66e58" roughness={0.78} />
          </mesh>
        </group>
      ))}
      <primitive ref={hairRef} object={useMemo(() => {
        const details = new THREE.Group();
        details.position.y = -1.64;
        const volume = Number(profile.hairVolume ?? DEFAULTS.hairVolume);
        details.scale.set(volume, 1, volume);
        const hairMaterials = ["#5d3028", profile.hairColor ?? DEFAULTS.hairColor, "#b5653d", "#bd8051", "#75402c"].map((color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.48, metalness: 0.01, sheen: 0.28, sheenColor: "#e7ad71" }));
        const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, 1.58), hairMaterials[0]);
        cap.position.set(0, 2.36, -0.1); cap.scale.set(0.6, 0.62, 0.48); details.add(cap);
        for (const side of [-1, 1]) for (let lock = 0; lock < 4; lock++) {
          const mass = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), hairMaterials[(lock + (side > 0 ? 1 : 0)) % hairMaterials.length]);
          mass.position.set(side * (0.39 + lock * 0.018), 1.88 - lock * 0.18, -0.08 - lock * 0.025);
          mass.rotation.z = side * (0.12 + lock * 0.025);
          mass.scale.set(0.2 - lock * 0.012, 0.56 - lock * 0.045, 0.24);
          details.add(mass);
        }
        for (const side of [-1, 1]) for (let n = 0; n < 17; n++) {
          const strand = n / 16;
          const x0 = side * (0.012 + strand * 0.15), x1 = side * (0.1 + strand * 0.28), x2 = side * (0.28 + strand * 0.28), x3 = side * (0.46 + strand * 0.12);
          const points = [[x0, 2.94 - strand * 0.015, -0.07], [x1, 2.85 - strand * 0.035, 0.16], [x2, 2.68 - strand * 0.045, 0.29], [x3, 2.43 - strand * 0.08, 0.19], [side * (0.43 + strand * 0.11), 2.18 - strand * 0.12, 0.08]];
          const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
          const geometry = new THREE.TubeGeometry(path, 28, 0.012 + (n % 3) * 0.002, 8, false);
          const strandMesh = new THREE.Mesh(geometry, hairMaterials[(n + 2) % hairMaterials.length]);
          details.add(strandMesh);
        }
        return details;
      }, [profile.hairColor, profile.hairVolume])} />
    </group>
  );
}

function intensityProp(profile) {
  return THREE.MathUtils.clamp(Number(profile.motionIntensity ?? DEFAULTS.motionIntensity), 0, 1);
}

function Character({ state, profile, text, voiceRate }) {
  const skin = useMemo(() => makeSkinMaterial(profile.skinColor || DEFAULTS.skinColor), [profile.skinColor]);
  const irisColor = profile.eyeColor || DEFAULTS.eyeColor;
  const body = useRef();
  const headphoneColor = profile.headphoneColor || DEFAULTS.headphoneColor;
  const frame = useMemo(() => new THREE.MeshPhysicalMaterial({ color: headphoneColor, metalness: 0.78, roughness: 0.28, clearcoat: 0.45 }), [headphoneColor]);
  const cushion = useMemo(() => new THREE.MeshStandardMaterial({ color: "#151719", roughness: 0.88 }), []);
  const drawstringMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ddcfbd", roughness: 0.9 }), []);
  const cable = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.71, 1.66, 0.14], [-0.73, 1.32, 0.22], [-0.68, 0.92, 0.28], [-0.61, 0.38, 0.27], [-0.56, 0.06, 0.2]].map((p) => new THREE.Vector3(...p))), 40, 0.012, 8, false), []);
  const drawstring = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.16, 1.02, 0.2], [-0.2, 0.76, 0.34], [-0.18, 0.43, 0.39], [-0.15, 0.3, 0.4]].map((p) => new THREE.Vector3(...p))), 24, 0.018, 8, false), []);
  useFrame(({ clock }, delta) => {
    if (body.current) {
      const breath = Math.sin(clock.elapsedTime * 0.3) * 0.006 * intensityProp(profile);
      body.current.position.y = damp(body.current.position.y, 0.22 + breath, 3, delta);
      body.current.scale.setScalar(damp(body.current.scale.x ?? 1, 1 + Math.sin(clock.elapsedTime * 0.3) * 0.004 * intensityProp(profile), 2, delta));
    }
  });
  const band = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.57, 2.45, -0.06], [-0.48, 2.77, -0.04], [0, 2.91, -0.02], [0.48, 2.77, -0.04], [0.57, 2.45, -0.06]].map((p) => new THREE.Vector3(...p))), 48, 0.075, 14, false), []);
  const hoodieColor = profile.hoodieColor || DEFAULTS.hoodieColor;
  return (
    <>
      <mesh ref={body} position={[0, 0.22, -0.17]} scale={[0.98, 0.74, 0.45]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshStandardMaterial color={hoodieColor} roughness={0.84} />
      </mesh>
      <mesh position={[0, 0.7, 0.18]} scale={[0.42, 0.33, 0.18]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color="#e8dccb" roughness={0.91} />
      </mesh>
      <mesh geometry={drawstring} material={drawstringMaterial} />
      <mesh geometry={drawstring} position={[0.32, 0, -0.02]} material={drawstringMaterial} />
      <mesh position={[0, 0.72, -0.02]} scale={[0.24, 0.44, 0.25]}>
        <cylinderGeometry args={[0.2, 0.25, 0.85, 32]} />
        <primitive object={skin} attach="material" />
      </mesh>
      <Face state={state} profile={profile} text={text} voiceRate={voiceRate} skin={skin} irisColor={irisColor} />
      <mesh geometry={band} material={cushion} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.66, 1.75, 0.0]}>
          <mesh scale={[0.14, 0.26, 0.18]}>
            <sphereGeometry args={[1, 32, 24]} />
            <primitive object={cushion} attach="material" />
          </mesh>
          <mesh position={[side * 0.018, 0, 0.09]} scale={[0.14, 0.25, 0.055]}>
            <sphereGeometry args={[1, 32, 24]} />
            <primitive object={frame} attach="material" />
          </mesh>
          <mesh position={[side * 0.025, 0, 0.13]} scale={[0.105, 0.19, 0.025]}>
            <sphereGeometry args={[1, 28, 20]} />
            <meshStandardMaterial color="#202326" roughness={0.35} metalness={0.48} />
          </mesh>
        </group>
      ))}
      <mesh geometry={cable}><meshStandardMaterial color="#0c1012" roughness={0.62} /></mesh>
      <mesh position={[0, 1.42, 0.1]} rotation={[0, 0, -0.12]}><torusGeometry args={[0.12, 0.006, 8, 36]} /><meshStandardMaterial color="#cdb580" metalness={0.75} roughness={0.3} attach="material" /></mesh>
    </>
  );
}

function Scene({ state, config, text, voiceRate }) {
  const profile = { ...DEFAULTS, ...(config.avatarProfile || {}) };
  return (
    <>
      <color attach="background" args={["#2b2422"]} />
      <fog attach="fog" args={["#2b2422", 7, 13]} />
      <ambientLight intensity={0.55} color="#fdf6ec" />
      <hemisphereLight args={["#fff0e3", "#4a3832", 0.9]} />
      <directionalLight position={[-2.6, 4, 4.5]} intensity={2.2} color="#fff0e3" castShadow />
      <pointLight position={[0.2, 1.6, 3.2]} intensity={5} color="#ffd6c0" distance={7} decay={1.5} />
      <pointLight position={[1.9, 3, -2.2]} intensity={4.5} color="#d98770" distance={8} decay={1.5} />
      <pointLight position={[-2.4, 1.9, 1.9]} intensity={2} color="#d7c2ac" distance={6} decay={1.5} />
      <Character state={state} profile={profile} text={text} voiceRate={voiceRate} />
    </>
  );
}

function CameraTarget() {
  const { camera } = useThree();
  useEffect(() => {
    camera.lookAt(0, 1.55, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function ProceduralALIAAvatarStage({ state = "idle", config = {}, className = "", compact = false, text = "", voiceRate = 1 }) {
  return (
    <Canvas
      fallback={<div className="alia-webgl-fallback">3D avatar rendering is unavailable in this browser.</div>}
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.8, compact ? 4.7 : 4.35], fov: compact ? 30 : 34 }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05, shadowMapEnabled: true, shadowMapType: THREE.PCFSoftShadowMap }}
      shadows
    >
      <CameraTarget />
      <Scene state={state} config={config} text={text} voiceRate={voiceRate} />
    </Canvas>
  );
}

export default function ALIAAvatarStage({ state = "idle", config = {}, className = "", compact = false, text = "", voiceRate = 1 }) {
  const name = config.displayName || ALIA_CHARACTER_IDENTITY.name;
  const expression = getAliaExpression(state);
  const classes = `alia-avatar-stage ${compact ? "is-compact" : ""} is-${state} ${className}`.trim();
  return (
    <div className={classes} role="img" aria-label={`${name}, ALIA's real-time 3D digital-human avatar, ${expression} expression`}>
      <AliaAvatarSwitch
        state={state}
        config={config}
        compact={compact}
        className="alia-realistic-avatar"
        fallback={<ProceduralALIAAvatarStage state={state} config={config} compact={compact} text={text} voiceRate={voiceRate} />}
      />
      <span className="alia-avatar-state" aria-hidden="true">{state === "idle" ? "ALIA" : String(state).replaceAll("_", " ")}</span>
    </div>
  );
}
