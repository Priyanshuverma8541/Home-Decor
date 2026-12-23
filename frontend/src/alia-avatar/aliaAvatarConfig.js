import bundledModel from "./assets/mpfb.glb?url";

const env = import.meta.env || {};

export const ALIA_AVATAR_CONFIG = {
  enabled: String(env.VITE_ALIA_REALISTIC_AVATAR ?? "true").toLowerCase() !== "false",
  modelUrl: env.VITE_ALIA_AVATAR_GLB || bundledModel,
  body: "F",
  lipsyncLang: "en",
  talkingHeadOptions: {
    lipsyncModules: [],
    cameraView: "head",
    cameraRotateEnable: false,
    cameraZoomEnable: false,
    cameraPanEnable: false,
    modelFPS: 30,
    modelPixelRatio: 1,
    avatarIdleEyeContact: 0.65,
    avatarIdleHeadMove: 0.55,
    avatarSpeakingEyeContact: 0.8,
    avatarSpeakingHeadMove: 0.6,
    lightAmbientColor: 0xffffff,
    lightAmbientIntensity: 0.8,
    lightDirectColor: 0xffe9d8,
    lightDirectIntensity: 4,
    lightDirectPhi: 0.9,
    lightDirectTheta: 2,
    lightSpotIntensity: 0,
  },
  enhance: {
    toneMapping: true,
    toneMappingExposure: 0.9,
    anisotropy: true,
    skinRoughness: 0.55,
    skinEnvMapIntensity: 0.7,
    eyeRoughness: 0.05,
    eyeEnvMapIntensity: 1.2,
  },
};
