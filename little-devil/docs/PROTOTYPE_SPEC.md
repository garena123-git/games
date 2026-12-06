# LITTLE DEVIL — Prototype Specification

## Product definition

- Genre: character interaction
- Tone: playful teasing / little devil
- Cast: one adult heroine
- Format: 2.5D hybrid (real-time 3D character + 2D event CG)
- Target: Android Chrome first, responsive browser
- Initial session: 30–60 seconds

## Heroine: LILIA (working name)

- Age: 22
- Species: little devil
- Height: 155 cm
- Hair: silver lavender
- Eyes: vivid violet
- Features: small dark horns
- Outfit: modern black and purple gothic fashion
- Personality: cheeky, curious, playful, competitive; not malicious

### Identity anchors

Must preserve:
- silver-lavender hair
- violet eyes
- small black horns
- black/purple fashion
- petite, lively silhouette
- mischievous eyes and expressive mouth

May experiment:
- hairstyle details
- accessories
- garment details
- expression exaggeration
- event outfits

## M1 acceptance criteria

1. The page loads in Android Chrome over HTTPS.
2. A 3D scene renders without a prebuilt character asset.
3. Tapping the heroine triggers a visible reaction and dialogue.
4. Dragging the background orbits the camera within safe limits.
5. The reset control restores the default camera.
6. Expression test controls update dialogue and feedback.
7. The interface remains usable in portrait mobile viewport.
8. A simple FPS indicator is visible for device testing.

## Technical decisions

- Three.js via pinned CDN version 0.180.0.
- WebGL 2 renderer; no WebGPU dependency.
- No framework for the first prototype.
- Procedural blockout character only; no claim of production-quality model.
- Keep game logic and rendering separable in later refactor.
- Avoid changing repository root launcher until the prototype is reviewed.

## Known limitations

- Current blockout is built from primitive meshes and is not the final character.
- Eye blinking, detailed facial expressions, and proper skeletal animation are not implemented yet.
- Drag interaction is currently camera-focused; draggable prop behavior will be refined in the next iteration.
- External CDN is required for Three.js on first load.
