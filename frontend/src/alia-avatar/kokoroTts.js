/**
 * Client-only Kokoro 82M speech synthesis.
 * The model is downloaded/cached by Transformers.js in the visitor's browser.
 * No audio or text is sent to a Savitri server by this module.
 */
const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";
let modelPromise;

function encodeWav(rawAudio, sampleRate) {
  const samples = rawAudio instanceof Float32Array ? rawAudio : Float32Array.from(rawAudio || []);
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const write = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  write(0, "RIFF"); view.setUint32(4, 36 + dataSize, true); write(8, "WAVE");
  write(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true); view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true); write(36, "data"); view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

async function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const { KokoroTTS } = await import("kokoro-js");
      let device = "wasm";
      let dtype = "q8";
      // Merely exposing navigator.gpu does not guarantee an available adapter.
      try {
        const adapter = await navigator.gpu?.requestAdapter?.();
        if (adapter) { device = "webgpu"; dtype = "fp32"; }
      } catch { /* WASM is the compatibility fallback. */ }
      return KokoroTTS.from_pretrained(MODEL_ID, { dtype, device });
    })().catch((error) => { modelPromise = null; throw error; });
  }
  return modelPromise;
}

export async function synthesizeKokoro(text, { voice = "af_heart", speed = 1 } = {}) {
  const phrase = String(text || "").trim();
  if (!phrase) throw new Error("Kokoro needs non-empty text.");
  const tts = await loadModel();
  const result = await tts.generate(phrase, { voice, speed });
  const sampleRate = Number(result.sampling_rate || result.sample_rate || 24000);
  const samples = result.audio;
  if (!samples || !samples.length || !Number.isFinite(sampleRate)) {
    throw new Error("Kokoro returned an unsupported audio payload.");
  }
  return {
    audio: encodeWav(samples, sampleRate),
    duration: samples.length / sampleRate,
    sampleRate,
  };
}

export function resetKokoroModelForTests() {
  modelPromise = null;
}
