# LILIA — Production Character Specification

Version: 0.1
Status: Tripo H2.5 static GLB candidate exported; rigging and runtime validation pending.

## 1. Character identity

- Name: Lilia / リリア (working name)
- Age: 22 (adult)
- Species: Little devil
- Height: 155 cm
- Body proportion: stylized anime 5–6 heads tall
- Hair: silver lavender bob, layered side locks, soft separated bangs
- Eyes: vivid violet, large but not chibi-proportioned
- Horns: small, dark, swept slightly backward
- Personality: mischievous, curious, playful, competitive; hides embarrassment behind bravado
- Costume direction: modern gothic / tech-gothic in matte black and deep violet, with restrained silver accents. Keep the silhouette readable and mobile-friendly. Avoid excessive straps and micro-details that will alias at phone size.

## 2. Visual identity anchors (must preserve)

1. Silver-lavender hair.
2. Vivid violet eyes with readable iris and pupil.
3. Small dark horns.
4. Black and deep-violet outfit.
5. Petite but adult 5–6-head silhouette.
6. Mischievous eyes and expressive mouth.
7. Recognizable silhouette from front, side, and back.

Experimentable: hair ornament details, jacket/cape layers, trim, footwear, tail design, small accessories, secondary costume.

## 3. Model production target

These are initial budgets, not hard limits. Profile on the target Android device and adjust.

| Item | Initial target |
|---|---|
| Delivery | GLB for Three.js; optional VRM 1.0 export if compatible |
| Triangles | 20k–40k |
| Materials | 8–10 preferred |
| Textures | 1K main maps; 2K only where justified |
| Rig | Humanoid skeleton |
| Facial animation | Morph targets / blend shapes |
| Hair | Separate clumps with secondary motion; avoid excessive strands |
| Eye setup | Separate eyeballs/irises or equivalent controllable eye rig |
| Runtime | WebGL 2, mobile-first |

Do not accept a model solely because it looks good in a single generated render. It must deform correctly and remain legible at the game's portrait camera distance.

## 4. Required facial expressions

Use stable semantic names in the runtime adapter, regardless of the source tool's naming:

- neutral
- blink
- smile
- smug
- wink_left / wink_right
- surprised
- embarrassed
- annoyed
- laugh
- mouth_open
- gaze_left / gaze_right / gaze_up / gaze_down (may be eye controls rather than morphs)

Expression combinations must be tested together (e.g. embarrassed + smile, blink + smug). Avoid mutually destructive morph combinations.

## 5. Required motions

- idle_breathing
- blink (procedural or clip)
- look_at_player
- look_away
- head_tilt
- lean_forward
- surprised_recoil
- shy_recover (brief embarrassment, then regains composure)

Keep motions short, interruptible, and blendable. The character must return to idle without snapping.

## 6. Camera and interaction requirements

- Main view: portrait mobile, waist-up / three-quarter body framing.
- Full-body view used for model QA and optional intro.
- Eye contact should work across the camera orbit range.
- Character tap targets must not interfere with background camera drag.
- No extreme camera angles that expose rig or mesh defects.
- Keep face readable at 360 CSS px viewport width.

## 7. Production workflow

### Phase A — Reference lock
Create a clean, consistent front / side / back turnaround and separate face-expression sheet. Treat generated multi-panel concept art as mood/reference only, not as a mechanically accurate orthographic sheet.

### Phase B — Base mesh
Generate candidate meshes from the approved reference using a character-generation service (Meshy or Tripo are candidates, not locked dependencies). Compare at least two candidates if the first result has poor face topology, hair segmentation, or silhouette. Confirm export rights and current plan limits before committing to a service.

### Phase C — Cleanup
Check topology, normals, material count, texture resolution, mouth/eye geometry, hair intersections, outfit clipping, and triangle budget. Simplify hidden geometry and small details before reducing facial geometry.

### Phase D — Rig and expressions
Apply a humanoid rig. Add eye aim, blink, and the expression set. Validate deformations at shoulders, elbows, hips, knees, neck, and jaw.

### Phase E — Export and runtime integration
Export GLB; optionally VRM 1.0 if the chosen rig and expression setup map cleanly. Load through a dedicated CharacterAsset adapter so the game controller does not depend on the authoring tool's naming conventions.

### Phase F — Device QA
Test on Android Chrome:
- initial load and memory use
- stable 30 FPS minimum target; aim for 60 where practical
- expression switching without visible mesh collapse
- eye tracking and blink
- camera orbit and touch hit testing
- reduced pixel ratio / low-quality fallback

## 8. Acceptance checklist

- [ ] Front, side, and back silhouette consistent
- [ ] Clearly adult 5–6-head anime proportions
- [ ] Identity anchors preserved
- [ ] Face reads at phone scale
- [ ] No obvious hair / horn / clothing intersections
- [ ] Humanoid rig works
- [ ] At least 8 usable facial expressions
- [ ] Idle and 4+ reaction motions blend cleanly
- [ ] GLB loads in current Three.js playground
- [ ] Android Chrome performance checked
- [ ] Asset license and provenance recorded

## 9. Current decision

Approved direction: **B — stylized anime 5–6-head proportions**.

The existing M1 primitive character remains as a technical placeholder. Do not replace it with a generated mesh until the candidate passes the reference, rig, expression, and mobile-performance checks.
