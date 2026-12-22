export const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const lowPower = typeof window !== "undefined" && (window.matchMedia("(max-width: 768px)").matches || (navigator.hardwareConcurrency ?? 8) <= 4);
let webglSupport: boolean | undefined;
export function hasWebGL() {
  if (webglSupport !== undefined) return webglSupport;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    webglSupport = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { webglSupport = false; }
  return webglSupport;
}
export const showStats = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("perf");
