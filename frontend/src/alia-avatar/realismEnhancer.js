/**
 * realismEnhancer.js
 * Post-load pass over the avatar's Three.js scene: tone mapping, texture sharpness,
 * skin sheen and wet-looking eyes. Everything is wrapped in try/catch - a failure here
 * must never break the avatar.
 */

const ACES_FILMIC = 4; // THREE.ACESFilmicToneMapping

export function enhanceRealism(head, opts = {}) {
  try {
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
      const isEye = /eye(?!lash|brow|lid)/.test(name) && !/eyelash|eyebrow/.test(name);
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
        }
        m.needsUpdate = true;
      });
    });
  } catch (e) {
    console.warn('[alia-avatar] realism pass skipped:', e);
  }
}
