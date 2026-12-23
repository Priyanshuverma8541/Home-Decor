# ALIA avatar and voice

ALIA uses TalkingHead with a bundled, rigged MPFB female character. The
frontend and Admin share the renderer and model. If WebGL or model loading
fails, ALIA displays the existing procedural avatar and chat remains available.

## Model

The source is the [TalkingHead MPFB example](https://github.com/met4citizen/TalkingHead/blob/main/avatars/mpfb.glb).
The upstream project identifies the MPFB example as CC0. This copy uses
Meshopt compression and includes a neutral `viseme_sil` target. The bundled
asset has 52 ARKit targets and 15 Oculus targets, including silence. The
silence target has zero vertex displacement.

Run `node frontend/scripts/check-glb-morphs.mjs frontend/src/alia-avatar/assets/mpfb.glb`
to inspect the target names. The neutral target can be added to a compatible
GLB with `frontend/scripts/add-alia-silence-target.mjs`.

The bundled character is a general purpose digital human. A bespoke likeness
or higher fidelity skin and hair requires a separately authored GLB with a
Mixamo compatible skeleton and the same targets. Set `VITE_ALIA_AVATAR_GLB`
to its URL to replace the bundled asset. Leave it blank to use the bundled
model. Set `VITE_ALIA_REALISTIC_AVATAR=false` to use the procedural fallback.
Vite reads these values at build time.

## Speech

English replies use [HeadTTS](https://github.com/met4citizen/HeadTTS) with
Kokoro 82M in a browser worker. WebGPU is tried first and WASM is the next
option. Audio and timed Oculus visemes are generated together. The model,
voice and runtime are downloaded on first use from their upstream hosts.
Hindi and failed neural synthesis use browser speech when available.
Speech recognition continues to use the browser's existing service.
Kokoro uses the configured rate and the af_bella voice. Browser pitch and
language settings apply to the fallback voice.

The first English reply can take time and memory, especially on mobile.
Network access to the model and runtime hosts is required. No server GPU is
used. HeadTTS is MIT licensed and its Kokoro model is Apache 2.0 licensed.
The vendored HeadTTS license is in `frontend/public/alia-avatar/headtts/LICENSE`.
TalkingHead is MIT licensed.

## Admin studio

Character Studio previews the actual GLB with idle, listening, thinking and
silent speaking animations. Skin tint, exposure, skin roughness and skin environment
intensity affect the rendered PBR materials. Eye roughness applies to
identified eye materials. Skin without an authored normal map receives a
subtle procedural normal texture. The saved material values are shared with
the public renderer.

Face proportions, hair volume and the color controls remain available for
the procedural fallback. They do not reshape or recolor the bundled GLB.
Changing the GLB geometry, clothing or textures requires an edited asset.
The studio preview does not synthesize audible speech.

## Asset persistence and conversation state

The bundled GLB contains its textures. `resolveAliaModel` caches the complete
file in Cache Storage and shares the download between mounted avatars. The PWA
worker also caches the bundled HeadTTS modules and dictionaries. Transformers.js
uses its browser cache for model and tokenizer files, and HeadTTS stores voice
files in a separate Cache Storage entry. Browser storage can be evicted or
disabled, so downloads may recur. External replacement models retain their
original URLs to preserve relative texture references. Update the asset cache
version when changing the unversioned HeadTTS files in `public`.

The engagement state machine tracks idle, thinking and speaking. While a
request is pending, the interface rotates short status phrases. Voice sessions
can speak those phrases after a delay, and stop them when the answer arrives.
The avatar glances subtly while waiting. Fillers are not stored as chat messages.

Kokoro audio and its generated viseme timestamps are sent together to
TalkingHead's audio worklet. One visible avatar owns playback and other mounted
avatars follow its timing without playing duplicate audio. If streaming is
unavailable, buffered Kokoro playback remains available. Browser speech fallback
has estimated lip timing and cannot expose its audio stream to TalkingHead.
