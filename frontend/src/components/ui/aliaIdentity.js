export const ALIA_CHARACTER_IDENTITY = Object.freeze({
  id: "alia-reference-v1",
  name: "ALIA",
  identityVersion: "alia-3d-v1",
  appearance: Object.freeze({
    skinColor: "#d7a982", eyeColor: "#725039", hairColor: "#8c412a",
    hoodieColor: "#31383b", headphoneColor: "#34383c", motionIntensity: 0.55,
  }),
});

const STATE_TO_EXPRESSION = Object.freeze({
  idle: "neutral", ready: "neutral", session_ended: "neutral", camera_paused: "neutral",
  greeting: "smile", happy: "smile", empathetic: "smile", task_success: "smile", laughing: "smile",
  listening: "listening", speaking: "smile", explaining: "smile", interrupted: "listening",
  thinking: "thinking", processing: "thinking", task_execution: "thinking",
  curious: "listening", confused: "concerned", concerned: "concerned", task_failure: "concerned",
  connection_lost: "concerned", camera_active: "listening",
  excited: "excited",
});

export function getAliaExpression(state) {
  return STATE_TO_EXPRESSION[String(state || "idle").toLowerCase()] || "neutral";
}

