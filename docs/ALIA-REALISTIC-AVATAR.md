# ALIA realistic 3D avatar rollout

## Current integration

- Production renderer: the existing `TalkingHead` 1.8.2 runtime, loaded by `loadTalkingHead.js`.
- Avatar source: a GLB at `frontend/public/alia-avatar/models/alia.glb` (or `VITE_ALIA_AVATAR_GLB`).
- Admin preview: `AliaRealisticPreview.jsx` mounts the same production renderer and sends preview state through the existing `aliaAvatarBridge`. It does not call the chat API.
- Local TTS: `kokoroTts.js` lazily loads `kokoro-js` and runs the Kokoro 82M ONNX model in the browser (WebGPU where available, WASM fallback). The Character Studio speaking preview exercises this path. No server GPU or server-side speech rendering is used by this path.
- Existing browser SpeechSynthesis and procedural avatar paths remain available as fallback.
- The existing GLB validator checks the exact 52 ARKit names and 15 Oculus viseme names before activation.

## Selected model: Rocketbox Business Female 01

The default model is now the female business character `business-female-01` from the `rxr1/rocketbox-avatars-glb` collection. Its web-tier GLB is configured directly in `aliaAvatarConfig.js`:

```text
https://huggingface.co/datasets/rxr1/rocketbox-avatars-glb/resolve/main/objects/business-female-01/business-female-01.glb
```

The dataset documents 140 GLB assets, a shared 80-bone Bip01 humanoid skeleton for human avatars, and 175 facial blendshapes (ARKit, FACS and visemes). The chosen web tier uses meshopt-compressed geometry and WebP textures; the existing TalkingHead GLTFLoader registers MeshoptDecoder. This is a community conversion, not an official Microsoft distribution. Preserve the MIT license and attribution from the dataset's `LICENSES.md` when mirroring or redistributing the asset.

The original Rocketbox rig is Bip01, not literally a Mixamo-named skeleton. Treat it as a humanoid rig; if a future body-animation pipeline requires Mixamo bone names, implement and test an explicit retarget map rather than claiming the original skeleton is Mixamo.

The model is externally hosted for this first integration. For production reliability, download and self-host the exact selected file at `frontend/public/alia-avatar/models/alia.glb`, then set `VITE_ALIA_AVATAR_GLB=/alia-avatar/models/alia.glb`. This avoids making the live avatar depend on a third-party CDN and allows deployment to pin the exact asset revision.

Before production activation, validate the actual selected file:

```bash
node frontend/scripts/check-glb-morphs.mjs frontend/public/alia-avatar/models/alia.glb
# or download the configured business-female-01 GLB to a local path and pass that path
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
