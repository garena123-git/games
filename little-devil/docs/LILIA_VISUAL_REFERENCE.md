# LILIA — Visual Reference Lock v1.0

Status: approved visual direction for the first production 3D candidate.
Related: [LILIA_MODEL_SPEC.md](./LILIA_MODEL_SPEC.md)

## Reference hierarchy

1. **Primary geometry reference:** clean three-view turnaround supplied with this project as LILIA_turnaround_master.jpg and the separately cropped front / side / back views.
2. **Secondary style reference:** multi-panel concept boards. Use these only for mood, expressions, color and costume details; do not treat panel text or decorative artwork as precise modeling dimensions.
3. **Runtime truth:** the current little-devil/index.html blockout and LILIA_MODEL_SPEC.md define interaction and technical expectations. Do not replace the blockout until a generated model passes review.

The turnaround is AI-generated concept art, not CAD-accurate orthographic data. Small perspective and anatomy discrepancies must be resolved during modeling rather than copied blindly.

## Locked identity

- Name: Lilia / リリア (working name)
- Adult woman, 22 years old
- Height target: 155 cm
- Stylized anime proportion: approximately 5.5 heads tall (acceptable range 5–6)
- Silver-lavender bob with separated bangs and small side ribbons
- Small curved dark horns
- Large violet eyes and expressive mouth
- Mischievous, confident expression; embarrassment is usually hidden behind bravado

## Primary outfit silhouette

- Black high-neck fitted inner top
- Cropped deep-violet jacket with voluminous sleeves and restrained trim
- Layered pleated black skort (shorts integrated underneath)
- Opaque dark thigh-high socks
- Chunky black boots with small violet accents
- Slim flexible devil tail with a purple heart/spade-like tip

Keep the outfit readable at phone scale. Preserve the large jacket sleeves, high-neck top, layered skort, thigh-high silhouette, boots and tail. Simplify tiny seams, buckles and decorative details if they harm topology or mobile performance.

## Palette (visual targets, not strict sampled values)

- Hair base: pale silver-lavender
- Hair shadow: muted cool lavender
- Eyes: saturated violet
- Main garment: near-black charcoal
- Secondary garment: deep violet
- Accent: brighter violet / restrained silver
- Skin: light neutral peach

## Expression set

Required semantic expressions for runtime mapping:
- neutral
- smug
- smile
- wink
- surprised
- embarrassed
- annoyed
- confused

Recommended follow-up expressions:
- laugh
- thinking
- pout
- looking-away

A high-detail expression moodboard is not a model sheet. Final blend shapes must be authored or corrected against the actual generated mesh.

## Generation rules

- Prefer a clean neutral A-pose or relaxed A-pose.
- Use front / side / back images as separate views when the generator supports multi-view.
- Do not ask the image-to-3D generator to invent new clothing or accessories.
- Generate at least two candidates if topology or silhouette quality is uncertain.
- Avoid adding wings, extra horns, pointed ears, extra jewelry or costume changes unless approved as a separate experiment.

## Asset status

- [x] M1 procedural blockout validated on the user's Android device.
- [x] Anime 5–6-head direction selected.
- [x] Clean front / side / back concept turnaround produced.
- [x] Front, side and back image crops prepared for multi-view upload.
- [ ] Image-to-3D candidate generated.
- [ ] Candidate topology, materials and UVs reviewed.
- [ ] Humanoid rig and expressions validated.
- [ ] GLB loaded in the LITTLE DEVIL playground and profiled on Android Chrome.
