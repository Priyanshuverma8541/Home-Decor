export const ALIA_CHARACTER_IDENTITY = Object.freeze({
  id: "alia-reference-v1",
  name: "ALIA",
  identityVersion: "alia-3d-v2",
  appearance: Object.freeze({
    skinColor: "#d7a982", eyeColor: "#725039", hairColor: "#8c412a",
    hoodieColor: "#31383b", headphoneColor: "#34383c", motionIntensity: 0.6,
    faceWidth: 1, jawWidth: 0.96, chinLength: 1, eyeScale: 1, eyeSpacing: 1,
    noseWidth: 1, noseLength: 1, lipWidth: 1, lipFullness: 0.92, cheekFullness: 0.4, hairVolume: 1,
  }),
});

/**
 * Full digital-human expression vocabulary. The procedural avatar in
 * ALIAAvatarStage.jsx animates each of these (brows, cheeks, lips, lids, head tilt).
 */
export const ALIA_EXPRESSIONS = Object.freeze([
  "neutral", "listening", "thinking", "smile", "excited", "concerned",
  "empathetic", "grateful", "surprised", "thoughtful", "confident", "reassured",
]);

const STATE_TO_EXPRESSION = Object.freeze({
  idle: "neutral", ready: "neutral", session_ended: "neutral", camera_paused: "neutral",
  greeting: "smile", happy: "smile", empathetic: "empathetic", task_success: "smile", laughing: "excited",
  listening: "listening", speaking: "smile", explaining: "smile", interrupted: "listening",
  thinking: "thinking", processing: "thinking", task_execution: "thinking",
  curious: "listening", confused: "concerned", concerned: "concerned", task_failure: "concerned",
  connection_lost: "concerned", camera_active: "listening",
  excited: "excited", grateful: "grateful", surprised: "surprised", thoughtful: "thoughtful",
  confident: "confident", reassured: "reassured",
});

export function getAliaExpression(state) {
  return STATE_TO_EXPRESSION[String(state || "idle").toLowerCase()] || "neutral";
}

export function isPositiveExpression(expression) {
  return ["smile", "excited", "grateful", "confident", "reassured"].includes(expression);
}

export default ALIA_CHARACTER_IDENTITY;

