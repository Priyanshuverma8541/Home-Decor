# ALIA avatar model asset

Selected model: Rocketbox Business Female 01 (`business-female-01`).

Current default source (web tier, meshopt + WebP):
https://huggingface.co/datasets/rxr1/rocketbox-avatars-glb/resolve/main/objects/business-female-01/business-female-01.glb

For production, mirror the pinned asset to this directory as `alia.glb`, set `VITE_ALIA_AVATAR_GLB=/alia-avatar/models/alia.glb`, and retain the Rocketbox MIT license/attribution text from the source dataset's `LICENSES.md` alongside the binary.

The source dataset describes the human models as sharing an 80-bone Bip01 humanoid rig and 175 facial blendshapes. Bip01 is not literally a Mixamo-named skeleton; implement explicit bone retargeting if a future body animation requires Mixamo names.

Before rollout run:
`node frontend/scripts/check-glb-morphs.mjs frontend/public/alia-avatar/models/alia.glb`

Do not enable the global realistic-avatar feature flag until the exact mirrored asset passes all 52 ARKit and 15 Oculus viseme target checks and has been visually tested on desktop and mobile.