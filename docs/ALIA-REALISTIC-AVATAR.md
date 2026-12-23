# ALIA realistic 3D avatar rollout

## Current integration

- Production renderer: the existing `TalkingHead` 1.8.2 runtime, loaded by `loadTalkingHead.js`.
- Avatar source: a GLB at `frontend/public/alia-avatar/models/alia.glb` (or `VITE_ALIA_AVATAR_GLB`).
- Admin preview: `AliaRealisticPreview.jsx` mounts the same production renderer and sends preview state through the existing `aliaAvatarBridge`. It does not call the chat API.
- Local TTS: `kokoroTts.js` lazily loads `kokoro-js` and runs the Kokoro 82M ONNX model in the browser (WebGPU where available, WASM fallback). The Character Studio speaking preview exercises this path. No server GPU or server-side speech rendering is used by this path.
- Existing browser SpeechSynthesis and procedural avatar paths remain available as fallback.
- The existing GLB validator checks the exact 52 ARKit names and 15 Oculus viseme names before activation.

## Model asset: required before production activation

The repository intentionally does not commit a large third-party character binary. Obtain an approved female Rocketbox GLB or a compatible custom character and place it at:

```text
frontend/public/alia-avatar/models/alia.glb
```

A web-ready Rocketbox conversion is available at https://huggingface.co/datasets/rxr1/rocketbox-avatars-glb. It is a community conversion, not an official Microsoft distribution; the dataset describes the Rocketbox source as MIT-licensed and says its package includes the license text. Preserve the supplied MIT license and attribution alongside the selected model. Confirm the selected avatar is appropriate for Savitri Livings before publishing it.

Rocketbox avatars share a humanoid skeleton, but do not assume that every downloaded GLB has the same morph targets. Validate the actual selected file:

```bash
node frontend/scripts/check-glb-morphs.mjs frontend/public/alia-avatar/models/alia.glb
```

The script exits non-zero if any ARKit or Oculus target is absent. Also check that the file has a humanoid/Mixamo-compatible skeleton, face mesh morph targets, reasonable texture resolution, and a mobile-appropriate file size. A GLB with missing targets needs Blender/asset-pipeline retargeting; renaming a missing target does not create its deformation.

## Enablement

Keep the existing safe fallback until the GLB passes validation and is visually reviewed. Then set these frontend build-time variables:

```env
VITE_ALIA_REALISTIC_AVATAR=true
VITE_ALIA_AVATAR_GLB=/alia-avatar/models/alia.glb
VITE_ALIA_TALKINGHEAD_URL=https://cdn.jsdelivr.net/npm/@met4citizen/talkinghead@1.8.2/modules/talkinghead.mjs
```

Rebuild/redeploy the frontend after changing Vite variables. If the model fails to load, the production avatar switch returns to the existing procedural renderer.

## Lip-sync and voice

TalkingHead accepts an AudioBuffer plus word timings and can generate viseme animations from its configured language module. The current bridge supports real audio for frame-clock synchronization and timing-based fallback when no audio is supplied. The Character Studio preview uses Kokoro's local WAV output and routes it through the existing TalkingHead audio queue. On unsupported or memory-constrained devices, Kokoro initialization can fail; the preview reports/falls back to silent timing, while the app's existing browser SpeechSynthesis remains available.

The Kokoro model and voice assets are fetched on first use and cached by the browser/runtime. First-use download and memory requirements can be substantial on mobile. Do not preload the model on every page visit.

## Admin material controls

The preview exposes controls supported by the existing Three.js renderer/materials:
- ACES tone mapping and exposure.
- Skin and eye roughness.
- Environment-map intensity where a material has an environment map.
- Texture anisotropy where textures exist.

These controls are live in the preview only. They are not persisted to the backend profile yet. The current renderer does not expose custom GLSL skin shader authoring, subsurface-scattering controls, pore/normal-map authoring, or per-mesh material overrides. Do not label those as supported in the admin UI.

## Smoke test checklist

1. Run the GLB morph validator and confirm all 67 required morph names are present.
2. Start the frontend with the feature flag enabled and verify the selected GLB loads.
3. Check idle, listening, thinking and speaking in the Character Studio.
4. Test Kokoro first-use download and a second cached synthesis on WebGPU and WASM fallback.
5. Confirm speech interruption, page close, tab backgrounding and GLB load failure all leave the existing chat/voice experience usable.
6. Test desktop and mobile GPU/memory performance before turning the feature on for all visitors.
