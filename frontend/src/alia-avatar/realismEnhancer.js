/**
 * realismEnhancer.js
 * Post-load pass over the avatar's Three.js scene: tone mapping, texture sharpness,
 * skin sheen and wet-looking eyes. Everything is wrapped in try/catch - a failure here
 * must never break the avatar.
 */

import * as THREE from "three";

const ACES_FILMIC = 4; // THREE.ACESFilmicToneMapping
let skinNormal;
const originalColors = new WeakMap();

// A small repeating normal map adds a restrained pore response to the
// model's existing skin texture. Authored normal maps take precedence.
function getSkinNormal() {
  if (skinNormal) return skinNormal;
  const size = 128;
  const height = new Float32Array(size * size);
  let seed = 12345;
  for (let i = 0; i < height.length; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    height[i] = seed / 4294967296;
  }
  const pixels = new Uint8Array(size * size * 4);
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * 0.22;
    const dy = (at(x, y - 1) - at(x, y + 1)) * 0.22;
    const length = Math.sqrt(dx * dx + dy * dy + 1);
    const i = (y * size + x) * 4;
    pixels[i] = (dx / length * 0.5 + 0.5) * 255;
    pixels[i + 1] = (dy / length * 0.5 + 0.5) * 255;
    pixels[i + 2] = (1 / length * 0.5 + 0.5) * 255;
    pixels[i + 3] = 255;
  }
  skinNormal = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  skinNormal.wrapS = skinNormal.wrapT = THREE.RepeatWrapping;
  skinNormal.repeat.set(24, 24);
  skinNormal.needsUpdate = true;
  return skinNormal;
}

export function enhanceRealism(head, opts = {}, profile = {}) {
  try {
    opts = {
      ...opts,
      toneMappingExposure: profile.exposure ?? opts.toneMappingExposure,
      skinRoughness: profile.skinRoughness ?? opts.skinRoughness,
      eyeRoughness: profile.eyeRoughness ?? opts.eyeRoughness,
      skinEnvMapIntensity: profile.environmentIntensity ?? opts.skinEnvMapIntensity,
    };
    const renderer = head.renderer;
    const scene = head.scene;
    if (renderer && opts.toneMapping) {
      renderer.toneMapping = ACES_FILMIC;
      renderer.toneMappingExposure = opts.toneMappingExposure ?? 1.0;
    }
    const maxAniso = renderer?.capabilities?.getMaxAnisotropy?.() ?? 1;

    scene?.traverse?.((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const name = `${obj.name || ''} ${mats.map((m) => m.name || '').join(' ')}`.toLowerCase();
      const isMpfbEye = obj.name === "high-poly" && !!obj.morphTargetDictionary?.eyeLookInLeft;
      const isEye = isMpfbEye || (/eye(?!lash|brow|lid)/.test(name) && !/eyelash|eyebrow/.test(name));
      const isSkin = /skin|head|face|body/.test(name) && !isEye;

      mats.forEach((m) => {
        if (opts.anisotropy) {
          ['map', 'normalMap', 'roughnessMap', 'aoMap'].forEach((k) => {
            if (m[k]) { m[k].anisotropy = maxAniso; m[k].needsUpdate = true; }
          });
        }
        if (isEye && 'roughness' in m) {
          m.roughness = opts.eyeRoughness ?? 0.05;
          if ('envMapIntensity' in m) m.envMapIntensity = opts.eyeEnvMapIntensity ?? 1.2;
        } else if (isSkin && 'roughness' in m) {
          m.roughness = opts.skinRoughness ?? 0.55;
          if ('envMapIntensity' in m) m.envMapIntensity = opts.skinEnvMapIntensity ?? 0.7;
          if (!m.normalMap) {
            m.normalMap = getSkinNormal();
            m.normalScale?.set(0.12, 0.12);
          }
          if (m.color) {
            if (!originalColors.has(m)) originalColors.set(m, m.color.clone());
            m.color.copy(originalColors.get(m)).multiply(new THREE.Color(profile.skinTint || "#e3c3a7"));
          }
        }
        m.needsUpdate = true;
      });
    });
  } catch (e) {
    console.warn('[alia-avatar] realism pass skipped:', e);
  }
}
