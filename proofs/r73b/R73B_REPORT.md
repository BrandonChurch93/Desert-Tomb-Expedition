# R73B Reverse-Face Audit & Single Local Stone-Surface Trial

- **Code branch / commit**: `agent/gallery-r72b-travel-test` @ `3098f24ef2f2c0b82b6a94f0772fe26c811908c1`
- **Previous baseline commit**: `a847cfae671eaf536786556cc79f533b4e9ef24e`

## Audit Findings
- **Mesh / Material before edit**: `hero_door_keyroom_exit` (`src/world/keyroom/exitSlab.ts`), quad #1 (Gallery-facing `-Z` face at local `z = -0.15`, world `z = -70.30`) belonged to Group 0 using `keyroom_worn_slab_edges` (`MeshStandardMaterial`, `map: null`, `bumpMap: null`, flat linear RGB `[0.2, 0.15, 0.1]`, `roughness: 0.93`).
- **Approved targets & Look check**:
  - `kit/04-LOOK.md` (§1, §2 #8) explicitly forbids flat/clean CG surfaces and requires 3,000-year-old weathered stone.
  - `SR1 07 Key Room` shows only the Key Room (`+Z`) carved relief face (`keyroom_carved_exit_face` / `keyroom_far_door_relief`).
  - `SR3 12 Escape Inside B` views the Gallery side with the doorway open; no approved reference depicts carving on the reverse (`-Z`) face, so copying the carved front motif to the reverse is unsupported.
  - Giving the `-Z` reverse face an uncarved weathered dressed-sandstone surface is directly supported by `kit/04-LOOK.md` and matches the weathered sandstone corbel directly above it.

## Single Local Change Trialed
- Split quad #1 (indices `0..5`, Gallery-facing `-Z` reverse face) into `groups[2]` with dedicated material `keyroom_reverse_stone_face` (`keyroom_reverse_stone_albedo` + `keyroom_reverse_stone_bump`, `256x512`, `bumpScale: 0.015`, `roughness: 0.93`, same `FAR_DOOR.baseLinear` sandstone family).
- Carries **no carved front motif**: procedural multi-scale sandstone mottling, horizontal sedimentary bedding, fine grain, vertical dust streaks, darkened foot, and perimeter joint shadow only.
- Preserved bit-for-bit: `0.30 m` slab thickness, collision bounds, `0.06 m` Key Room recess, `groups[1]` carved `+Z` face (`S07`), `+Z` rim lintel clamp & motion, all lighting, and carried equipment.
- Verified: `tsc --noEmit` (0 errors) and Vitest (`15/15` files, `75/75` tests pass including updated `mechanismLoader.test.ts` assertions for `keyroom_reverse_stone_face`, `groups` `[72, 6, 6]`, and 7-resource disposal).

## Matched Unmarked Before/After Pair
- Camera: `[0.0, -1.85, -72.60]` looking at `[0.0, -2.05, -70.30]`, `vfov = 55`, ordinary standing height (`y = -1.85 m`), `roomCullingEnabled = true`, carried hands mounted, door closed (`dropProgress = 1`) via real `take_key` + 60 ticks.
- `r73b_reverse_before.png` (`480,811 B`) vs `r73b_reverse_after.png` (`548,284 B`).

## Honest Shortcomings
1. Under ambient Gallery doorway lighting (without bringing a lit torch right up to the reverse face), the subtle `bumpMap` (`bumpScale: 0.015`) contributes very little compared to the albedo mottling and perimeter joint shadow.
2. The `256x512` procedural texture matches `keyroom_far_door_relief`'s resolution and style, so at very close range (`< 0.5 m`) it remains softer than a dedicated 1024/2048 PBR scan.
3. The reverse face stays flush at `z = -70.30 m` with no added recess or jamb chamfer (preserving thickness and collision), and the side/bottom edge faces (`groups[0]`, `keyroom_worn_slab_edges`) remain untextured flat stone (`map: null`) as this trial modified only the `-Z` reverse face.
