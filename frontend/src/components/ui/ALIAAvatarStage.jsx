import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ALIA_CHARACTER_IDENTITY, getAliaExpression } from "./aliaIdentity.js";
import AliaAvatarSwitch from "../../alia-avatar/AliaAvatarSwitch.jsx";
import "./ALIAAvatarStage.css";

const defaults = { skinColor: "#d7a982", eyeColor: "#725039", hairColor: "#8c412a", hoodieColor: "#31383b", headphoneColor: "#34383c", motionIntensity: 0.55, faceWidth: 1, jawWidth: 0.96, chinLength: 1, eyeScale: 1, eyeSpacing: 1, noseWidth: 1, noseLength: 1, lipWidth: 1, lipFullness: 0.9, cheekFullness: 0.35, hairVolume: 1 };
const smooth = (a, b, t) => a + (b - a) * THREE.MathUtils.smoothstep(t, 0, 1);

function makeSkinMaterial(color) {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  let seed = 7391;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    seed = (seed * 16807) % 2147483647;
    const grain = (seed % 255) / 255;
    const cheeks = Math.max(0, 1 - Math.abs(y / size - 0.57) * 5) * Math.max(0, 1 - Math.abs(x / size - 0.5) * 2.4);
    const shade = 248 + Math.floor(grain * 7);
    const at = i * 4;
    data[at] = Math.min(255, shade + cheeks * 2);
    data[at + 1] = Math.min(255, shade - cheeks * 2);
    data[at + 2] = shade - cheeks * 3;
    data[at + 3] = 255;
  }
  const skinTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  skinTexture.colorSpace = THREE.SRGBColorSpace;
  skinTexture.wrapS = skinTexture.wrapT = THREE.RepeatWrapping;
  skinTexture.repeat.set(2, 2);
  skinTexture.generateMipmaps = true;
  skinTexture.minFilter = THREE.LinearMipmapLinearFilter;
  skinTexture.magFilter = THREE.LinearFilter;
  skinTexture.needsUpdate = true;
  const pores = new THREE.DataTexture(data.slice(), size, size, THREE.RGBAFormat);
  pores.wrapS = pores.wrapT = THREE.RepeatWrapping;
  pores.repeat.set(4, 4);
  pores.generateMipmaps = true;
  pores.minFilter = THREE.LinearMipmapLinearFilter;
  pores.magFilter = THREE.LinearFilter;
  pores.needsUpdate = true;
  return new THREE.MeshPhysicalMaterial({ color, map: skinTexture, roughness: 0.72, metalness: 0, sheen: 0.1, sheenColor: "#efbda5", sheenRoughness: 0.86, clearcoat: 0.025, clearcoatRoughness: 0.82, bumpMap: pores, bumpScale: 0.0018 });
}

function createHeadGeometry(profile = defaults) {
  const rings = [
    [-0.94, 0.12, 0.19], [-0.82, 0.27, 0.29], [-0.63, 0.40, 0.38], [-0.38, 0.51, 0.43],
    [-0.08, 0.61, 0.45], [0.20, 0.59, 0.44], [0.48, 0.54, 0.43], [0.70, 0.46, 0.39], [0.88, 0.31, 0.30], [0.96, 0.05, 0.08],
  ];
  const positions = [], uvs = [], indices = [];
  const vertical = 72, around = 80;
  for (let iy = 0; iy <= vertical; iy++) {
    const v = iy / vertical, p = v * (rings.length - 1), i = Math.min(Math.floor(p), rings.length - 2), f = p - i;
    const baseY = -0.94 + 1.9 * v;
    const chinBlend = THREE.MathUtils.clamp((-baseY - 0.2) / 0.72, 0, 1);
    const y = baseY * (1 + (profile.chinLength - 1) * chinBlend);
    const jawBlend = THREE.MathUtils.clamp((-baseY + 0.08) / 0.72, 0, 1);
    const width = smooth(rings[i][1], rings[i + 1][1], f) * profile.faceWidth * (1 + (profile.jawWidth - 1) * jawBlend);
    const depth = smooth(rings[i][2], rings[i + 1][2], f);
    for (let ix = 0; ix <= around; ix++) {
      const a = (ix / around) * Math.PI * 2;
      positions.push(Math.cos(a) * width, y, Math.sin(a) * depth);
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

function curve(points, radius, material, parent, tubularSegments = 32) {
  const path = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const geometry = new THREE.TubeGeometry(path, tubularSegments, radius, 8, false);
  const strand = new THREE.Mesh(geometry, material); parent.add(strand); return strand;
}

function makeTube(points, radius, segments = 24) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))), segments, radius, 8, false);
}

function Eye({ x, skin, iris, eyeRef, scale = 1 }) {
  const lids = useMemo(() => ({
    upper: makeTube([[-0.13, 0, 0.032], [-0.09, 0.052, 0.035], [-0.025, 0.067, 0.036], [0.055, 0.06, 0.035], [0.13, 0.006, 0.032]], 0.008),
    lower: makeTube([[-0.13, 0, 0.03], [-0.075, -0.037, 0.034], [0.015, -0.048, 0.034], [0.09, -0.032, 0.033], [0.13, 0.006, 0.032]], 0.005),
    crease: makeTube([[-0.14, 0.076, 0.002], [-0.095, 0.105, 0.01], [-0.02, 0.113, 0.012], [0.07, 0.098, 0.008], [0.14, 0.04, 0.002]], 0.0035),
  }), []);
  const irisLines = useMemo(() => Array.from({ length: 18 }, (_, index) => {
    const angle = (index / 18) * Math.PI * 2;
    const inner = 0.025 + (index % 3) * 0.002;
    const outer = 0.041 + (index % 2) * 0.002;
    const points = [inner, (inner + outer) / 2, outer].map((radius, step) => [Math.cos(angle + step * 0.025) * radius, Math.sin(angle + step * 0.025) * radius, 0.057 - step * 0.001]);
    return makeTube(points, 0.0009, 8);
  }), []);
  return <group ref={eyeRef} position={[x, 0.27, 0.42]} scale={[scale, scale, scale]}>
    <mesh position={[0, 0, -0.018]} scale={[0.143, 0.079, 0.024]}><sphereGeometry args={[1, 40, 28]}/><meshPhysicalMaterial color="#a57d6c" roughness={0.92} transparent opacity={0.34} depthWrite={false}/></mesh>
    <mesh scale={[0.132, 0.068, 0.042]}><sphereGeometry args={[1, 48, 32]}/><meshPhysicalMaterial color="#f0eae2" roughness={0.25} clearcoat={0.18}/></mesh>
    <mesh position={[0.006, -0.003, 0.037]} scale={[0.049, 0.052, 0.018]}><sphereGeometry args={[1, 48, 32]}/><meshPhysicalMaterial color={iris} roughness={0.24} clearcoat={0.42}/></mesh>
    <mesh position={[0.006, -0.003, 0.052]}><torusGeometry args={[0.047, 0.003, 8, 48]}/><meshBasicMaterial color="#38251e"/></mesh>
    {irisLines.map((geometry, index) => <mesh key={`iris-ray-${index}`} geometry={geometry}><meshBasicMaterial color={index % 2 ? "#c48e57" : "#8d6848"} transparent opacity={0.55}/></mesh>)}
    <mesh position={[0.006, -0.003, 0.052]} scale={[0.021, 0.032, 0.009]}><sphereGeometry args={[1, 32, 24]}/><meshStandardMaterial color="#100d0b" roughness={0.18}/></mesh>
    <mesh position={[-0.006, 0.013, 0.063]} scale={[0.009, 0.009, 0.005]}><sphereGeometry args={[1, 16, 14]}/><meshBasicMaterial color="#fff8ed"/></mesh>
    <mesh position={[0.025, -0.02, 0.06]} scale={[0.004, 0.004, 0.003]}><sphereGeometry args={[1, 12, 10]}/><meshBasicMaterial color="#fff8ed"/></mesh>
    <mesh geometry={lids.upper}><meshStandardMaterial color="#704a3c" roughness={0.82}/></mesh>
    <mesh geometry={lids.lower}><meshStandardMaterial color="#b88770" roughness={0.84}/></mesh>
    <mesh geometry={lids.crease}><meshStandardMaterial color="#9e7162" roughness={0.92} transparent opacity={0.34}/></mesh>
    <mesh position={[-0.045, 0.076, 0.006]} rotation={[0, 0, -0.035]} scale={[0.15, 0.05, 0.032]}><sphereGeometry args={[1, 28, 20]}/><primitive object={skin} attach="material"/></mesh>
  </group>;
}

function Face({ state, profile, skin }) {
  const head = useRef(), leftEye = useRef(), rightEye = useRef(), mouthOpen = useRef(), teeth = useRef(), upperLip = useRef(), lowerLip = useRef(), browL = useRef(), browR = useRef(), cornerL = useRef(), cornerR = useRef(), hairMotion = useRef();
  const expression = getAliaExpression(state);
  const headGeometry = useMemo(() => createHeadGeometry(profile), [profile.faceWidth, profile.jawWidth, profile.chinLength]);
  const noseGeometry = useMemo(() => new THREE.LatheGeometry([
    new THREE.Vector2(0.022, -0.205), new THREE.Vector2(0.052, -0.192), new THREE.Vector2(0.076, -0.166),
    new THREE.Vector2(0.066, -0.137), new THREE.Vector2(0.048, -0.082), new THREE.Vector2(0.041, 0.01),
    new THREE.Vector2(0.032, 0.115), new THREE.Vector2(0.021, 0.19),
  ], 40), []);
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
  const hairColor = profile.hairColor || defaults.hairColor;
  const iris = profile.eyeColor || defaults.eyeColor;
  const hairMaterials = useMemo(() => ["#5d3028", hairColor, "#b5653d", "#bd8051", "#75402c"].map((color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.48, metalness: 0.01, sheen: 0.28, sheenColor: "#e7ad71" })), [hairColor]);
  const hairGeometry = useMemo(() => {
    const details = new THREE.Group();
    details.position.y = -1.64;
    const volume = Number(profile.hairVolume ?? defaults.hairVolume);
    details.scale.set(volume, 1, volume);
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
      curve([[x0, 2.94 - strand * 0.015, -0.07], [x1, 2.85 - strand * 0.035, 0.16], [x2, 2.68 - strand * 0.045, 0.29], [x3, 2.43 - strand * 0.08, 0.19], [side * (0.43 + strand * 0.11), 2.18 - strand * 0.12, 0.08]], 0.012 + (n % 3) * 0.002, hairMaterials[(n + 2) % hairMaterials.length], details, 24);
    }
    for (let side of [-1, 1]) for (let n = 0; n < 15; n++) {
      const offset = n / 14;
      const x0 = side * (0.1 + offset * 0.37), x1 = side * (0.28 + offset * 0.33), x2 = side * (0.32 + offset * 0.28);
      const points = [[x0, 2.67 - offset * 0.07, 0.05], [x0 * 1.25, 2.42 - offset * 0.14, 0.22], [x1, 2.17 - offset * 0.13, 0.31], [x2, 1.83 - offset * 0.13, 0.25], [side * (0.45 + offset * 0.12), 1.45 - offset * 0.23, 0.12], [side * (0.35 + offset * 0.24), 1.1 - offset * 0.28, -0.01]];
      curve(points, 0.022 + (n % 3) * 0.004, hairMaterials[(n + (side > 0 ? 1 : 0)) % hairMaterials.length], details, 28);
    }
    for (let n = 0; n < 10; n++) {
      const x = -0.41 + n * 0.091;
      const side = x < 0 ? -1 : 1;
      curve([[x, 2.68, 0.08], [x + side * 0.035, 2.51, 0.28], [x + side * 0.09, 2.36, 0.39], [x + side * 0.17, 2.29, 0.35]], 0.012 + (n % 2) * 0.002, hairMaterials[(n + 2) % hairMaterials.length], details, 20);
    }
    return details;
  }, [hairMaterials, profile.hairVolume]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const thinking = expression === "thinking";
    const listen = expression === "listening";
    const intensity = THREE.MathUtils.clamp(Number(profile.motionIntensity ?? defaults.motionIntensity), 0, 1);
    if (head.current) {
      const targetTilt = listen ? -0.055 : thinking ? 0.025 : expression === "concerned" ? -0.025 : 0;
      head.current.rotation.z = THREE.MathUtils.damp(head.current.rotation.z, targetTilt + Math.sin(t * 0.55) * 0.017 * intensity, 4, delta);
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, (thinking ? 0.075 : 0) + Math.sin(t * 0.37) * 0.02 * intensity, 4, delta);
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, Math.sin(t * 0.29 + 0.7) * 0.009 * intensity, 3.5, delta);
      head.current.position.y = THREE.MathUtils.damp(head.current.position.y, 1.64 + Math.sin(t * 0.82) * 0.016 * intensity, 4, delta);
    }
    // A relaxed blink cadence with occasional paired blinks and small gaze shifts.
    const blinkCycle = (t + 1.7) % 4.15;
    const blink = Math.max(0, 1 - Math.abs(blinkCycle - 4.04) / 0.105, 1 - Math.abs(blinkCycle - 3.84) / 0.075);
    const gaze = Math.sin(t * 0.43) * 0.014 + Math.sin(t * 0.17 + 1.2) * 0.007;
    const momentarySmile = expression === "neutral" && (t % 13.5) < 1.8;
    const eyeScale = Number(profile.eyeScale ?? defaults.eyeScale), eyeSpacing = Number(profile.eyeSpacing ?? defaults.eyeSpacing);
    for (const [eye, baseX] of [[leftEye.current, -0.225], [rightEye.current, 0.225]]) if (eye) { eye.scale.y = eyeScale * (1 - blink * 0.92); eye.position.x = baseX * eyeSpacing + gaze; }
    if (browL.current && browR.current) {
      const curious = expression === "excited" || expression === "curious";
      const concerned = expression === "concerned";
      const lift = curious ? 0.035 : expression === "thinking" ? 0.012 : concerned ? 0.018 : 0;
      const browTilt = curious ? 0.13 : concerned ? -0.1 : expression === "thinking" ? 0.055 : 0.06 * Math.sin(t * 0.7) * intensity;
      browL.current.position.y = THREE.MathUtils.damp(browL.current.position.y, 0.395 + lift + Math.sin(t * 0.8) * 0.003 * intensity, 5, delta);
      browR.current.position.y = THREE.MathUtils.damp(browR.current.position.y, 0.395 + lift, 5, delta);
      browL.current.rotation.z = THREE.MathUtils.damp(browL.current.rotation.z, browTilt, 5, delta);
      browR.current.rotation.z = THREE.MathUtils.damp(browR.current.rotation.z, -browTilt, 5, delta);
    }
    const smile = expression === "smile" || expression === "excited" || momentarySmile;
    if (cornerL.current && cornerR.current) {
      const smileLift = expression === "excited" ? 0.035 : momentarySmile ? 0.012 : smile ? 0.026 : 0;
      cornerL.current.position.y = THREE.MathUtils.damp(cornerL.current.position.y, -0.385 + smileLift, 6, delta);
      cornerR.current.position.y = THREE.MathUtils.damp(cornerR.current.position.y, -0.385 + smileLift, 6, delta);
    }
    const syllable = (Math.sin(t * 6.1) + Math.sin(t * 9.7 + 0.8) * 0.45 + Math.sin(t * 3.3 + 1.7) * 0.3) / 1.75;
    const opening = state === "speaking" ? 0.012 + (0.5 + 0.5 * syllable) * 0.09 : 0.009;
    if (mouthOpen.current) mouthOpen.current.scale.y = THREE.MathUtils.damp(mouthOpen.current.scale.y, opening, 17, delta);
    if (teeth.current) teeth.current.scale.y = THREE.MathUtils.damp(teeth.current.scale.y, state === "speaking" ? 0.004 + opening * 0.2 : 0.001, 15, delta);
    if (upperLip.current) upperLip.current.position.y = THREE.MathUtils.damp(upperLip.current.position.y, state === "speaking" ? 0.006 : 0, 12, delta);
    if (lowerLip.current) lowerLip.current.position.y = THREE.MathUtils.damp(lowerLip.current.position.y, state === "speaking" ? -opening * 0.34 : 0, 12, delta);
    if (hairMotion.current) {
      hairMotion.current.rotation.z = THREE.MathUtils.damp(hairMotion.current.rotation.z, Math.sin(t * 0.8) * 0.019 * intensity + (listen ? -0.008 : 0), 2.8, delta);
      hairMotion.current.rotation.y = THREE.MathUtils.damp(hairMotion.current.rotation.y, Math.sin(t * 0.53 + 0.7) * 0.025 * intensity, 2.2, delta);
    }
  });

  return <group ref={head} position={[0, 1.64, 0]}>
    <mesh geometry={headGeometry} position={[0, 0, 0]}><primitive object={skin} attach="material"/></mesh>
    <Eye x={-0.225 * Number(profile.eyeSpacing ?? defaults.eyeSpacing)} skin={skin} iris={iris} eyeRef={leftEye} scale={Number(profile.eyeScale ?? defaults.eyeScale)}/><Eye x={0.225 * Number(profile.eyeSpacing ?? defaults.eyeSpacing)} skin={skin} iris={iris} eyeRef={rightEye} scale={Number(profile.eyeScale ?? defaults.eyeScale)}/>
    <mesh ref={browL} position={[-0.23 * Number(profile.eyeSpacing ?? defaults.eyeSpacing), 0.39, 0.448]} rotation={[0, 0, 0.06]} scale={[0.17 * Number(profile.eyeScale ?? defaults.eyeScale), 0.029, 0.022]}><sphereGeometry args={[1, 40, 24]}/><meshStandardMaterial color="#594037" roughness={0.92}/></mesh>
    <mesh ref={browR} position={[0.23 * Number(profile.eyeSpacing ?? defaults.eyeSpacing), 0.39, 0.448]} rotation={[0, 0, -0.06]} scale={[0.17 * Number(profile.eyeScale ?? defaults.eyeScale), 0.029, 0.022]}><sphereGeometry args={[1, 40, 24]}/><meshStandardMaterial color="#594037" roughness={0.92}/></mesh>
    {[-1, 1].map((side) => <mesh key={`cheek-${side}`} position={[side * 0.305, -0.055, 0.423]} scale={[0.1 + Number(profile.cheekFullness ?? defaults.cheekFullness) * 0.13, 0.06 + Number(profile.cheekFullness ?? defaults.cheekFullness) * 0.06, 0.015 + Number(profile.cheekFullness ?? defaults.cheekFullness) * 0.025]}><sphereGeometry args={[1, 40, 28]}/><meshPhysicalMaterial color="#c78373" roughness={0.9} transparent opacity={0.035 + Number(profile.cheekFullness ?? defaults.cheekFullness) * 0.18} depthWrite={false}/></mesh>)}
    <mesh geometry={noseGeometry} position={[0, 0.015, 0.428]} scale={[Number(profile.noseWidth ?? defaults.noseWidth), Number(profile.noseLength ?? defaults.noseLength), 1]}><primitive object={skin} attach="material"/></mesh>
    <mesh position={[0, -0.145, 0.484]} scale={[0.052 * Number(profile.noseWidth ?? defaults.noseWidth), 0.042, 0.032]}><sphereGeometry args={[1, 32, 24]}/><primitive object={skin} attach="material"/></mesh>
    {[-1, 1].map((side) => <mesh key={side} position={[side * 0.057, -0.164, 0.493]} rotation={[0, 0, side * -0.18]} scale={[0.022, 0.008, 0.006]}><sphereGeometry args={[1, 20, 14]}/><meshStandardMaterial color="#8e5b4e" roughness={0.86}/></mesh>)}
    <mesh ref={mouthOpen} position={[0, -0.392, 0.52]} scale={[0.13 * Number(profile.lipWidth ?? defaults.lipWidth), 0.009, 0.012]}><sphereGeometry args={[1, 32, 20]}/><meshStandardMaterial color="#401c20" roughness={0.8}/></mesh>
    <mesh ref={teeth} position={[0, -0.381, 0.533]} scale={[0.086 * Number(profile.lipWidth ?? defaults.lipWidth), 0.001, 0.003]}><sphereGeometry args={[1, 28, 16]}/><meshStandardMaterial color="#f5e6d6" roughness={0.42}/></mesh>
    <mesh ref={upperLip} geometry={upperLipGeometry} position={[0, 0, 0.51]} scale={[Number(profile.lipWidth ?? defaults.lipWidth), Number(profile.lipFullness ?? defaults.lipFullness), 1]}><meshPhysicalMaterial color="#99554e" roughness={0.47} clearcoat={0.12}/></mesh>
    <mesh ref={lowerLip} geometry={lowerLipGeometry} position={[0, 0, 0.51]} scale={[Number(profile.lipWidth ?? defaults.lipWidth), Number(profile.lipFullness ?? defaults.lipFullness), 1]}><meshPhysicalMaterial color="#a7635b" roughness={0.47} clearcoat={0.14}/></mesh>
    <mesh ref={cornerL} position={[-0.153, -0.374, 0.487]} scale={[0.012, 0.009, 0.007]}><sphereGeometry args={[1, 16, 12]}/><meshPhysicalMaterial color="#99554e" roughness={0.5}/></mesh>
    <mesh ref={cornerR} position={[0.153, -0.374, 0.487]} scale={[0.012, 0.009, 0.007]}><sphereGeometry args={[1, 16, 12]}/><meshPhysicalMaterial color="#99554e" roughness={0.5}/></mesh>
    {[-1, 1].map((side) => <group key={`ear-${side}`} position={[side * 0.575, 0.01, 0]}><mesh scale={[0.13, 0.23, 0.105]}><sphereGeometry args={[1, 24, 18]}/><primitive object={skin} attach="material"/></mesh><mesh position={[0, 0, 0.09]} scale={[0.05, 0.105, 0.018]}><sphereGeometry args={[1, 20, 14]}/><meshStandardMaterial color="#a66e58" roughness={0.78}/></mesh></group>)}
    <primitive ref={hairMotion} object={hairGeometry}/>
  </group>;
}

function Character({ state, profile }) {
  const skin = useMemo(() => makeSkinMaterial(profile.skinColor || defaults.skinColor), [profile.skinColor]);
  const body = useRef();
  const headphone = profile.headphoneColor || defaults.headphoneColor;
  const frame = useMemo(() => new THREE.MeshPhysicalMaterial({ color: headphone, metalness: 0.78, roughness: 0.28, clearcoat: 0.45 }), [headphone]);
  const cushion = useMemo(() => new THREE.MeshStandardMaterial({ color: "#151719", roughness: 0.88 }), []);
  const drawstringMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ddcfbd", roughness: 0.9 }), []);
  const cable = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.71, 1.66, 0.14], [-0.73, 1.32, 0.22], [-0.68, 0.92, 0.28], [-0.61, 0.38, 0.27], [-0.56, 0.06, 0.2]].map((p) => new THREE.Vector3(...p))), 40, 0.012, 8, false), []);
  const drawstring = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.16, 1.02, 0.2], [-0.2, 0.76, 0.34], [-0.18, 0.43, 0.39], [-0.15, 0.3, 0.4]].map((p) => new THREE.Vector3(...p))), 24, 0.018, 8, false), []);
  useFrame(({ clock }, delta) => { if (body.current) body.current.position.y = THREE.MathUtils.damp(body.current.position.y, 0.22 + Math.sin(clock.elapsedTime * 0.82) * 0.009 * Number(profile.motionIntensity ?? defaults.motionIntensity), 3, delta); });
  const band = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.57, 2.45, -0.06], [-0.48, 2.77, -0.04], [0, 2.91, -0.02], [0.48, 2.77, -0.04], [0.57, 2.45, -0.06]].map((p) => new THREE.Vector3(...p))), 48, 0.075, 14, false), []);
  return <>
    <mesh ref={body} position={[0, 0.22, -0.17]} scale={[0.98, 0.74, 0.45]}><sphereGeometry args={[1, 48, 32]}/><meshStandardMaterial color={profile.hoodieColor || defaults.hoodieColor} roughness={0.84}/></mesh>
    <mesh position={[0, 0.7, 0.18]} scale={[0.42, 0.33, 0.18]}><sphereGeometry args={[1, 32, 24]}/><meshStandardMaterial color="#e8dccb" roughness={0.91}/></mesh>
    <mesh geometry={drawstring} material={drawstringMaterial}/>
    <mesh geometry={drawstring} position={[0.32, 0, -0.02]} material={drawstringMaterial}/>
    <mesh position={[0, 0.72, -0.02]} scale={[0.24, 0.44, 0.25]}><cylinderGeometry args={[0.2, 0.25, 0.85, 32]}/><primitive object={skin} attach="material"/></mesh>
    <Face state={state} profile={profile} skin={skin}/>
    <mesh geometry={band} material={cushion}/>
    {[-1, 1].map((side) => <group key={side} position={[side * 0.66, 1.75, 0.0]}>
      <mesh scale={[0.14, 0.26, 0.18]}><sphereGeometry args={[1, 32, 24]}/><primitive object={cushion} attach="material"/></mesh>
      <mesh position={[side * 0.018, 0, 0.09]} scale={[0.14, 0.25, 0.055]}><sphereGeometry args={[1, 32, 24]}/><primitive object={frame} attach="material"/></mesh>
      <mesh position={[side * 0.025, 0, 0.13]} scale={[0.105, 0.19, 0.025]}><sphereGeometry args={[1, 28, 20]}/><meshStandardMaterial color="#202326" roughness={0.35} metalness={0.48}/></mesh>
    </group>)}
    <mesh geometry={cable}><meshStandardMaterial color="#0c1012" roughness={0.62}/></mesh>
    <mesh position={[0, 1.42, 0.1]} rotation={[0, 0, -0.12]}><torusGeometry args={[0.12, 0.006, 8, 36]}/><meshStandardMaterial color="#cdb580" metalness={0.75} roughness={0.3}/></mesh>
  </>;
}

function Scene({ state, config }) {
  const profile = { ...defaults, ...(config.avatarProfile || {}) };
  return <>
    <color attach="background" args={["#302725"]}/>
    <fog attach="fog" args={["#302725", 6.5, 12]}/>
    <hemisphereLight args={["#fff0e3", "#4a3832", 1.35]}/>
    <directionalLight position={[-2.6, 3.6, 4]} intensity={2.5} color="#fff0e3"/>
    <pointLight position={[0.2, 1.4, 3]} intensity={4.5} color="#ffd6c0" distance={6}/>
    <pointLight position={[1.8, 2.8, -2]} intensity={5} color="#d98770" distance={7}/>
    <pointLight position={[-2.4, 1.7, 1.7]} intensity={2.2} color="#d7c2ac" distance={5}/>
    <Character state={state} profile={profile}/>
  </>;
}

function CameraTarget() {
  const { camera } = useThree();
  useEffect(() => { camera.lookAt(0, 1.5, 0); camera.updateProjectionMatrix(); }, [camera]);
  return null;
}

function ProceduralALIAAvatarStage({ state = "idle", config = {}, className = "", compact = false }) {
  return <>
    <Canvas fallback={<div className="alia-webgl-fallback">3D avatar rendering is unavailable in this browser.</div>} dpr={[1, 1.5]} camera={{ position: [0, 1.78, compact ? 4.65 : 4.25], fov: compact ? 30 : 34 }} gl={{ antialias: true, alpha: false, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
      <CameraTarget/>
      <Scene state={state} config={config}/>
    </Canvas>
  </>;
}

export default function ALIAAvatarStage({ state = "idle", config = {}, className = "", compact = false }) {
  const name = config.displayName || ALIA_CHARACTER_IDENTITY.name;
  const classes = `alia-avatar-stage ${compact ? "is-compact" : ""} is-${state} ${className}`.trim();
  return <div className={classes} role="img" aria-label={`${name}, animated 3D avatar, ${getAliaExpression(state)} expression`}>
    <AliaAvatarSwitch
      state={state}
      config={config}
      compact={compact}
      className="alia-realistic-avatar"
      fallback={<ProceduralALIAAvatarStage state={state} config={config} compact={compact}/>}
    />
    <span className="alia-avatar-state" aria-hidden="true">{state === "idle" ? "ALIA" : String(state).replaceAll("_", " ")}</span>
  </div>;
}
