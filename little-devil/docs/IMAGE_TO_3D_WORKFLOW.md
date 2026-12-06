# LILIA — Image-to-3D Candidate Workflow

## Goal

Create a replaceable GLB candidate for the Three.js playground. This workflow does not assume that an AI-generated mesh is production-ready.

## Prepared reference pack

The companion reference pack contains:
- LILIA_turnaround_master.jpg
- LILIA_front_reference.png
- LILIA_side_reference.png
- LILIA_back_reference.png

Use the master image for review. Where multi-view input is available, upload the three individual crops as separate views.

## First test: low-cost baseline

1. Open Meshy in a mobile browser.
2. Start with Image to 3D using the front reference as the primary image.
3. Keep enhancement / restyling conservative so the source design is not redesigned.
4. Choose a character-friendly A-pose where available.
5. Generate one baseline candidate and inspect it from all directions.
6. Download GLB only if the preview preserves the face, hair, jacket and skort silhouette.

## Multi-view test

If the single-view result distorts the back, sleeves, skirt or tail, run a multi-view generation using front, side and back crops. Meshy's official guide currently describes Multi-view as a Pro-or-higher feature; check the in-product credit cost and plan terms before subscribing.

Official references:
- https://www.meshy.ai/tutorials/multi-view-image-to-3d
- https://docs.meshy.ai/en/webapp/image-to-3d
- https://docs.meshy.ai/en/webapp/pricing

## Review rubric

Score each candidate from 1 (poor) to 5 (excellent):

| Area | Review question |
|---|---|
| Identity | Is the silver-lavender bob, horns and violet eye design preserved? |
| Silhouette | Does the model read as an adult anime character around 5.5 heads tall? |
| Face | Are eyes, mouth and jaw topology clean enough for expressions? |
| Hair | Are the hair clumps separated and free of large fused slabs? |
| Outfit | Are jacket, sleeves, high-neck top and skort distinct and coherent? |
| Back view | Does the rear match the reference, not an invented design? |
| Topology | Are there extreme spikes, holes, thin sheets or self-intersections? |
| Materials | Are material slots manageable and visually consistent? |
| Rig | Are shoulders, elbows, hips, knees, neck and jaw deformable? |
| Runtime | Does the GLB load and remain responsive on Android Chrome? |

Do not select a candidate based on the render alone. Inspect the mesh and rig.

## Initial technical budget

- GLB
- 20k–40k triangles as an initial range
- 8–10 materials preferred
- 1K textures as a baseline
- Humanoid rig
- Facial morph targets for at least eight semantic expressions
- Secondary motion for hair and tail only after baseline stability

These are targets, not hard limits. Reduce small details before sacrificing facial quality.

## License and cost checkpoint

Meshy documentation currently states that its Free plan outputs use CC BY 4.0 and require attribution, while paid plans provide a private license and commercial-use rights. Confirm the terms shown at generation time, especially if the game may later be monetized. Check the current credit quote before every generation; pricing and features can change.

## Tripo H2.5 first candidate (2026-12-06)

- Exported file: LILIA_Tripo_H25_v01.glb (3.93 MB)
- Generator: Tripo H2.5 legacy model
- Geometry setting: 50,000 triangle target; inspected GLB reports 49,961 triangles
- Texture: 2K, PBR enabled
- Initial GLB inspection: 1 mesh, 1 material, 3 embedded texture maps, no skins, no animations
- Visual review: full-body silhouette and outfit are recognizable; face/hair and shoulder geometry are softer/less clean than the Meshy 7 candidate. Keep as a runtime integration candidate, not yet the locked production model.
- License checkpoint: Free-plan export is public; review attribution and commercial-use restrictions before shipping or monetizing.

## Exit criteria

A candidate becomes the production model only after it:
1. passes the visual rubric,
2. has a working Humanoid rig,
3. supports usable facial expressions,
4. exports as GLB,
5. loads in the current playground,
6. meets the Android performance target.
