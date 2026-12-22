export const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const lowPower = typeof window !== "undefined" && (window.matchMedia("(max-width: 768px)").matches || (navigator.hardwareConcurrency ?? 8) <= 4);
export function hasWebGL() { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } }
export const showStats = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("perf");
