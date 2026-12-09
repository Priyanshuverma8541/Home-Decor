#!/usr/bin/env node
// Usage: node frontend/scripts/check-glb-morphs.mjs path/to/alia.glb
// Dependency-free: reads the GLB JSON chunk and lists missing blendshapes.
import fs from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('Usage: node check-glb-morphs.mjs <file.glb>'); process.exit(1); }

const buf = fs.readFileSync(file);
if (buf.readUInt32LE(0) !== 0x46546c67) { console.error('Not a binary .glb file'); process.exit(1); }
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));

const found = new Set();
(json.meshes || []).forEach((m) => {
  (m.extras?.targetNames || []).forEach((n) => found.add(n));
  (m.primitives || []).forEach((p) => (p.extras?.targetNames || []).forEach((n) => found.add(n)));
});

const ARKIT = ['browDownLeft','browDownRight','browInnerUp','browOuterUpLeft','browOuterUpRight','cheekPuff','cheekSquintLeft','cheekSquintRight','eyeBlinkLeft','eyeBlinkRight','eyeLookDownLeft','eyeLookDownRight','eyeLookInLeft','eyeLookInRight','eyeLookOutLeft','eyeLookOutRight','eyeLookUpLeft','eyeLookUpRight','eyeSquintLeft','eyeSquintRight','eyeWideLeft','eyeWideRight','jawForward','jawLeft','jawOpen','jawRight','mouthClose','mouthDimpleLeft','mouthDimpleRight','mouthFrownLeft','mouthFrownRight','mouthFunnel','mouthLeft','mouthLowerDownLeft','mouthLowerDownRight','mouthPressLeft','mouthPressRight','mouthPucker','mouthRight','mouthRollLower','mouthRollUpper','mouthShrugLower','mouthShrugUpper','mouthSmileLeft','mouthSmileRight','mouthStretchLeft','mouthStretchRight','mouthUpperUpLeft','mouthUpperUpRight','noseSneerLeft','noseSneerRight','tongueOut'];
const VISEMES = ['viseme_sil','viseme_PP','viseme_FF','viseme_TH','viseme_DD','viseme_kk','viseme_CH','viseme_SS','viseme_nn','viseme_RR','viseme_aa','viseme_E','viseme_I','viseme_O','viseme_U'];

const miss = (list) => list.filter((n) => !found.has(n));
const mA = miss(ARKIT), mV = miss(VISEMES);
console.log(`Morph targets found: ${found.size}`);
console.log(mA.length ? `MISSING ARKit (${mA.length}): ${mA.join(', ')}` : 'ARKit 52: OK');
console.log(mV.length ? `MISSING visemes (${mV.length}): ${mV.join(', ')}` : 'Oculus visemes: OK');
process.exit(mA.length || mV.length ? 2 : 0);
