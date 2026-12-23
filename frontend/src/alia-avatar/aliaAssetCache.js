import bundledModel from "./assets/mpfb.glb?url";

const CACHE = "sl-alia-assets-v1";
let bundledDownload;

// Share the download across mounted avatars. The bundled GLB contains its
// textures, so a local object URL can be passed directly to the GLB loader.
export async function resolveAliaModel(url) {
  if (url !== bundledModel || typeof caches === "undefined") return { url, release() {} };
  if (!bundledDownload) {
    bundledDownload = (async () => {
      const key = new URL(url, window.location.href).href;
      let cache, response;
      try { cache = await caches.open(CACHE); response = await cache.match(key); } catch { /* Storage unavailable. */ }
      if (!response) {
        response = await fetch(key);
        if (!response.ok) throw new Error("Unable to load ALIA model");
        if (cache) { try { await cache.put(key, response.clone()); } catch { /* Quota or storage unavailable. */ } }
      }
      return response.blob();
    })().catch((error) => { bundledDownload = null; throw error; });
  }
  const objectUrl = URL.createObjectURL(await bundledDownload);
  return { url: objectUrl, release: () => URL.revokeObjectURL(objectUrl) };
}
