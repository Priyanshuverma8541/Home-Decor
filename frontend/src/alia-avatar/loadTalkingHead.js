// Load the bundled TalkingHead renderer only when an avatar is needed.
let cached = null;

export function loadTalkingHead() {
  if (cached) return cached;
  cached = (async () => {
    const mod = await import('@met4citizen/talkinghead');
    if (!mod.TalkingHead) throw new Error('TalkingHead export unavailable');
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
