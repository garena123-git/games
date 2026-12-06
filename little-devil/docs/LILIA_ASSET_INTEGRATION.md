# LILIA — Tripo H2.5 Asset Integration

Date: 2026-12-06
Status: GLB committed to the feature branch; runtime visual validation pending.

## Source asset

- Local export name: a3009080-79e1-4464-a41c-5dd1c7a2b610.glb
- Repository target: little-devil/assets/lilia/LILIA_Tripo_H25_v01.glb
- Generator: Tripo H2.5 (legacy)
- Export: GLB, 2K textures, PBR enabled
- File size: approximately 3.93 MB
- Inspected geometry: 49,961 triangles, one mesh, one material
- Embedded textures: 3 images/maps
- Rigging: none
- Animations: none

## Runtime behavior

The playground attempts to load the model from ./assets/lilia/LILIA_Tripo_H25_v01.glb.

The model is scaled to approximately the existing blockout height (2.55 world units), centered horizontally, and grounded at Y=0. If the file is absent or fails to load, the procedural blockout remains visible. The status label reports either LILIA GLB or BLOCKOUT FALLBACK.

## Binary asset commit verified

The GLB is now present in the feature branch at the exact runtime path. GitHub reports a file size of 3,927,896 bytes.

1. Open repository garena123-git/games and branch feat/lilia-glb-integration.
2. Open little-devil/assets/lilia/ (create the folders if needed).
3. Choose Add file → Upload files.
4. Upload the downloaded GLB and rename it exactly to LILIA_Tripo_H25_v01.glb.
5. Commit the upload to feat/lilia-glb-integration.

The playground can now attempt to load the real GLB. The procedural blockout remains as a fallback if loading fails.

## Known limitations

This is a static, unrigged mesh. The GLB contains no skin or animation data. Facial expressions, blinking, skeletal movement, and secondary motion do not work yet. The next technical phase is rigging and expression authoring, followed by Android Chrome profiling.

## License checkpoint

The Tripo Free-plan export shown during this experiment is public. Confirm Tripo's current attribution and commercial-use terms before including this asset in a public or monetized game. The asset is a prototype candidate until licensing is cleared.
