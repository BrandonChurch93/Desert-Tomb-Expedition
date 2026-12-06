# Treasury R16 — Playable Moving Entry, Turn Around Nearer Vessel, and Cloth-to-Vessel Fit Check

**Status:** Checkpoint 3 (in progress — unmodified `rough`/`film` complete; R15 combined `rough` complete; R15 combined `film` rendering; cloth-to-vessel cut-through confirmed in `rough` motion).
**Branch:** `agent/treasury-r16-motion` (branched from `origin/main` `a1322716`, merged `f83ab78e`).
**Preserved R15 branches:** `agent/treasury-r15-jars-code` (`11690b1a`) and `agent/treasury-r15-jars-proofs` (`cd64d6f2`) untouched.

## Playable Moving Path (Identical Across All Captures)
- 192 continuous frames at native speed (`24 fps`, `8.0 s` silent H.264 MP4, `1280x720`, `2.5` 60 Hz simulation ticks/frame) starting from actual Area 4a doorway entry (`tick 9246`, `[5.386, -1.90, -39.758]`) under the live carried torch and current room sconce.
- Smoothly approaches and turns around the nearer earthenware vessel (`amphora_fg` at `[8.894, -3.05, -38.575]`, radius `0.275`, height `0.90`, floor `-3.50`, rim `-2.60`) along the real walkable floor before turning back toward the room center and hero chest.

## Cloth-to-Vessel Contact Finding (R15 Combined `rough` — Retained Rejected Example)
- Inspecting `r16_r15_rough_turn_near_rim.png` (frame 136, close playable turn around `amphora_fg`) reveals a clear **cloth-to-vessel cut-through** along the lower draped linen skirt hem on both `amphora_fg` (directly below and right of the twine knot/tails) and `amphora_mid`: terracotta triangles poke cleanly through the linen cloth edge.
- Root cause in `buildTiedJarClothAndCordR7` (`src/world/treasury/clayJars.ts`):
  1. On `rough` tier, the cloth uses `cols = 14` angular segments around a curved shoulder of radius `~0.20–0.23 m`, producing a straight-edge chordal sagitta of `r * (1 - cos(pi/14)) ≈ 5.0–5.8 mm`, while the vertex-only `baseClearance` at the skirt hem (`st = 1.0`) tapers down to `2.2 mm`, causing triangle midpoints to dip `~3 mm` inside the clay shoulder mesh (`radialSegs` mismatch + chordal sagitta).
  2. The two hanging twine tails (`tR = jPt.r + 0.0135 + sin(f*pi)*0.006 + f*0.005`, up to `+22 mm` off the jar) sit noticeably proud of the thin draped linen (`+3–6 mm`) when seen in profile during the turn.
- Control integrity verified bit-identical on `rough`: `hall_control` (`e543256137a1`) and `chest_empty` (`b018008309bc`). Film `hall_control` (`fa1a6b68597f`) also verified bit-identical.

## Next Steps
1. Finish R15 combined `film` render and inspect close-turn frames to confirm whether `film` also exhibits hem/shoulder cut-through or twine-tail float.
2. Adjust ONLY the cloth-to-vessel fit in `buildTiedJarClothAndCordR7` (increasing rough-tier angular conformance + sagitta-compensated minimum hem clearance + seating twine tails onto the actual cloth surface) and add a strict 3D triangle-midpoint clearance unit test in `clayJars.test.ts`.
3. Recapture the R16 fit-corrected motion + stills at `rough` and `film` (keeping R15 combined as the retained rejected example).
