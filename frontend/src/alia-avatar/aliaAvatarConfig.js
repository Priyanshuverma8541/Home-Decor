/**
 * aliaAvatarConfig.js
 * Single place for every tunable setting of the realistic ALIA avatar.
 * Works with Vite (VITE_*), Create React App (REACT_APP_*) and Next.js (NEXT_PUBLIC_*).
 */

function readEnv() {
  const out = {};
  // Vite
  try {
    const e = import.meta.env || {};
    out.flag = e.VITE_ALIA_REALISTIC_AVATAR;
    out.glb = e.VITE_ALIA_AVATAR_GLB;
    out.moduleUrl = e.VITE_ALIA_TALKINGHEAD_URL;
  } catch (_) { /* not Vite */ }
  // CRA
  try {
    out.flag = out.flag ?? process.env.REACT_APP_ALIA_REALISTIC_AVATAR;
    out.glb = out.glb ?? process.env.REACT_APP_ALIA_AVATAR_GLB;
    out.moduleUrl = out.moduleUrl ?? process.env.REACT_APP_ALIA_TALKINGHEAD_URL;
  } catch (_) { /* not CRA */ }
  // Next.js
  try {
    out.flag = out.flag ?? process.env.NEXT_PUBLIC_ALIA_REALISTIC_AVATAR;
    out.glb = out.glb ?? process.env.NEXT_PUBLIC_ALIA_AVATAR_GLB;
    out.moduleUrl = out.moduleUrl ?? process.env.NEXT_PUBLIC_ALIA_TALKINGHEAD_URL;
  } catch (_) { /* not Next */ }
  return out;
}

const env = readEnv();

export const ALIA_AVATAR_CONFIG = {
  /** Master switch. false => the old avatar is shown and nothing here runs. */
  enabled: String(env.flag ?? 'false').toLowerCase() === 'true',

  /** GLB with ARKit + Oculus viseme blendshapes. Put it in frontend/public/alia-avatar/models/ */
  modelUrl: env.glb || 'https://huggingface.co/datasets/rxr1/rocketbox-avatars-glb/resolve/main/objects/business-female-01/business-female-01.glb',

  /** TalkingHead ES module (needs the importmap from importmap.snippet.html). VERIFY the version. */
  talkingHeadModuleUrl:
    env.moduleUrl ||
    'https://cdn.jsdelivr.net/npm/@met4citizen/talkinghead@1.8.2/modules/talkinghead.mjs',

  /** 'F' or 'M' - body type used for idle poses. */
  body: 'F',

  /** Language module for lip-sync. 'en' also handles romanised Hinglish reasonably well. */
  lipsyncLang: 'en',

  /** Words per second used when ALIA's voice cannot be captured (browser speechSynthesis). */
  fallbackWordsPerSecond: 2.5,

  /** Options handed straight to TalkingHead. Option names follow its README - verify for your version. */
  talkingHeadOptions: {
    lipsyncModules: ['en'],
    cameraView: 'head',          // 'head' | 'upper' | 'mid' | 'full'  -> 'head' = close-up face
    cameraRotateEnable: false,
    cameraZoomEnable: false,
    cameraPanEnable: false,
    modelFPS: 30,
    // TalkingHead multiplies this value by devicePixelRatio internally.
    modelPixelRatio: 1,
    // Eye contact and head motion (0..1)
    avatarIdleEyeContact: 0.65,
    avatarIdleHeadMove: 0.55,
    avatarSpeakingEyeContact: 0.8,
    avatarSpeakingHeadMove: 0.6,
    // Soft studio lighting (key light + gentle ambient) - biggest single realism gain for skin
    lightAmbientColor: 0xffffff,
    lightAmbientIntensity: 1.4,
    lightDirectColor: 0xfff1e6,
    lightDirectIntensity: 18,
    lightDirectPhi: 0.9,
    lightDirectTheta: 2.0,
    lightSpotIntensity: 0,
  },

  /** Extra post-load realism pass (see realismEnhancer.js). */
  enhance: {
    toneMapping: true,
    toneMappingExposure: 1.05,
    anisotropy: true,
    skinRoughness: 0.55,
    skinEnvMapIntensity: 0.7,
    eyeRoughness: 0.05,
    eyeEnvMapIntensity: 1.2,
  },

  /** Subtle "alive when idle" behaviour. */
  idleLife: {
    enabled: true,
    minMs: 9000,
    maxMs: 22000,
  },
};
