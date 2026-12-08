export const ALIA_CHARACTER_IDENTITY = Object.freeze({
  id: "alia-reference-v1",
  name: "ALIA",
  identityVersion: "reference-v1",
  defaultPortrait: "/brand/alia/neutral.webp",
  expressions: Object.freeze({
    neutral: "/brand/alia/neutral.webp",
    listening: "/brand/alia/listening.webp",
    thinking: "/brand/alia/thinking.webp",
    smile: "/brand/alia/smile.webp",
    excited: "/brand/alia/excited.webp",
    concerned: "/brand/alia/concerned.webp",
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

export function getAliaExpressionAssetMap(config = {}) {
  return { ...ALIA_CHARACTER_IDENTITY.expressions, ...(config.expressionAssets || {}) };
}
