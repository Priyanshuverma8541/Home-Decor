/**
 * loadTalkingHead.js
 * Loads the TalkingHead class once, from the CDN module configured in aliaAvatarConfig.
 * Requires the importmap (three + three/addons) in index.html - see importmap.snippet.html.
 *
 * ALTERNATIVE (bundled): `npm i @met4citizen/talkinghead three` and replace the body with
 *   const mod = await import('@met4citizen/talkinghead'); return mod.TalkingHead;
 * Only do that if the CDN approach is blocked; lip-sync language modules are loaded dynamically
 * by the library and can be awkward with some bundlers.
 */
import { ALIA_AVATAR_CONFIG } from './aliaAvatarConfig';

let cached = null;

export function loadTalkingHead() {
  if (cached) return cached;
  cached = (async () => {
    const url = ALIA_AVATAR_CONFIG.talkingHeadModuleUrl;
    const mod = await import(/* @vite-ignore */ /* webpackIgnore: true */ url);
    if (!mod.TalkingHead) throw new Error('TalkingHead export not found in ' + url);
    return mod.TalkingHead;
  })().catch((e) => { cached = null; throw e; });
  return cached;
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (_) { return false; }
}
