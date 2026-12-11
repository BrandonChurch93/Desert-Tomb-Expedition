# Quality Round 3 Judging — Unit 3: Treasury (`treasury`)

- Commit judged (MEASURED): `242c116b21f21ebcd201c1109c6e78ab889bfac7` (`dist` code `0d5ff78d19c7`)
- Timestamp: Dec 10, 2026 ~11:08 PM MT
- Renderer (MEASURED): `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`
- Tiers captured (MEASURED): playable (`rough`, 1 sample) and `film` (16 samples), 1280x720, 0 console errors, 0 standins reported by `standinsInView()`.
- Reference compared against (STATED): `S05` (`references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png`)
- Note on view name (MEASURED): `treasury.test` is not registered in `engine.still()`; `treasury.s05` is registered.

## Score: 4.0 / 10

## Three Most Visible Gaps (most damaging first, STATED from unmarked visual comparison)
1. Severe wall z-fighting on player return view + primitive cylinder/box statue & foreground obstruction in `treasury.s05`: `04-player-back-rough` shows heavy vertical zebra-stripe z-fighting across the entire doorway wall plus a bright white light-leak strip under the threshold; `05-refcam-film` renders a primitive boxy cylinder/sphere stand-in statue beside the wheel (despite `standinsInView` reporting 0) and places a bright unprompted spiked disc on a pedestal blocking the right foreground.
2. Flat monochrome muddy orange-brown lighting and 2D printed walls vs S05's cool carved stone & dramatic chiaroscuro: across `02-player-in-rough`, `06-player-in-film`, and `05-refcam-film`, the room lacks S05's cool grey-taupe deeply carved relief walls with blue-painted scorpion, black depth falloff behind the chests, and warm focal highlight on the gleaming gold-and-lapis scorpion jewel inside the splintered open chest.
3. Crude foreground props and sticker cobwebs: the right-side clay jars read as smooth flat orange with plain beige cylinder lids (vs S05's cracked terracotta with cloth-tied rims), the chests are dark and intact rather than splintered/lit, and cobwebs appear as bright floating cartoon spiderweb decals.

## Attached Unmarked Contact Sheet
- `treasury-sheet.jpg`: top-left player looking in (`rough`), top-right player looking back (`rough`), bottom-left `treasury.s05` (`film`), bottom-right approved `S05`.
