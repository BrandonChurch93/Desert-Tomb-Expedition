# Unit Sheet · `keyroom` (The key room / spiked ceiling)

> Phase 4 interior unit (Area `6`). Every dimension, part, material, light source, budget, and view below is compiled from the kit (`kit/04-LOOK.md`), `world/layout.json`, `world/inventory.json`, `config/look.json`, and `config/showcase.json`. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`).

## 1. Identity, keys, and settled points

- **Unit id:** `keyroom` — The key room (Spiked Ceiling), Area `6`, `lookSample: false` (`config/showcase.json`, `units.keyroom`).
- **Role:** Small, tight, carved-sandstone trap chamber between the Blade Bridge (`bridge`, Area `5`) and the Gallery of Kings (`gallery`, Area `7`). Holds a central rough-hewn sandstone pedestal bearing an ornate green-patinated bronze rayed key on a pressure-plate mechanism, a heavy rough-hewn sandstone ceiling slab studded with ~45 long verdigris bronze spikes suspended by iron chains and counterweights, a recessed left-wall gear alcove with interlocking toothed bronze gears, hanging iron chain, and black grease on the sill, two sliding sandstone drop-door slabs (entry from Area `5`, carved exit doorway to Area `7`), two wall torches in forged iron brackets, falling sheets of dust/sand, cobwebs, and floor rubble (`world/inventory.json`, Area `6`; `world/layout.json`, Area `6`).
- **Approved keys:** `S07` / `P07` (`Desert Tomb Expedition - SR1 07 Key Room - 2720x1530.png`); `pending`: none (`config/showcase.json`, `units.keyroom`).
- **Settled points:**
  - `SP4`: Dimensions come from `world/layout.json` (`4.0 m × 4.0 m × 3.0 m` clear to the spiked slab at rest, room centre `[-0.6, -2.0, -68.0]`, offset `0.6 m` left of the `x = 0` route axis so both doorways sit on `x = 0`).
  - `SP5` / `SP14` / `SP17`: Every interior room starts dark in gameplay until lit by the walker's torch; no fill light group exists. Only the two wall torches (`fires`) illuminate the room once lit, while the gear recess interior and the space above the spiked slab stay dark (`kit/04-LOOK.md`, 3. The light; `world/inventory.json`, Area `6`).
  - **S07 test-view state:** The judged view `keyroom.test` is taken with the spiked ceiling slab `0.7 m` down from rest (`slab underside y = -1.2 m`, `slab centre y = -0.975 m`, spike tips `y = -1.8 m`) and the far exit door shut (`centre y = -2.5 m`), capturing the moment before the walker jams the gears (`config/showcase.json`, `views["keyroom.test"]`).

## 2. Dimensions and coordinates (`world/layout.json`, Area `6`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into the tomb, `+x` walker's right facing in (`world/layout.json`, top level).
- **Area bounds:** `min: [-2.6, -3.5, -70.0]`, `max: [1.4, -0.5, -66.0]` (`world/layout.json`, Area `6` `bounds`).
- **Overall room size:** Width `4.0 m` (`x ∈ [-2.6, 1.4]`), length `4.0 m` (`z ∈ [-70.0, -66.0]`), clear height `3.0 m` (`y ∈ [-3.5, -0.5]` to spiked slab underside at rest; fixed ceiling underside at `y = -0.05 m`), floor level `y = -3.5 m` (`world/layout.json`, Area `6` `floor_level`, `solids[0..1]`).
- **Openings / doors:**
  - Entry doorway (from Area `5` `bridge`): centre `[0.0, -2.4, -66.0]`, width `1.2 m` (`x ∈ [-0.6, 0.6]`), height `2.2 m` (`y ∈ [-3.5, -1.3]`).
  - Carved exit doorway (to Area `7` `gallery`): centre `[0.0, -2.5, -70.0]`, width `1.0 m` (`x ∈ [-0.5, 0.5]`), height `2.0 m` (`y ∈ [-3.5, -1.5]`), wall thickness `0.2 m` (`z ∈ [-70.2, -70.0]`).
- **Walker path points (`world/layout.json`, Area `6` `path`):**
  - Entry threshold: `[0.0, -3.5, -66.0]`.
  - Pedestal / take key: `[-0.5, -3.5, -67.2]` (lifting key triggers both drop doors and spiked ceiling descent).
  - Gear recess / jam pry bar: `[-1.9, -3.5, -68.8]` (stops ceiling descent and lifts far exit door).
  - Far door exit to Area `7`: `[0.0, -3.5, -69.5]` → `[0.0, -3.5, -71.0]`.

## 3. Parts in `keyroom` (`world/layout.json`, Area `6`; `world/inventory.json`, Area `6`)

All layout solids in Area `6` plus inventory mechanisms, lighting, and atmospheric effects:

- **Key room floor (`Key room floor`, 1):** centre `[-0.6, -3.65, -68.0]`, size `[4.0, 0.3, 4.0]`, top at `y = -3.5 m`. Worn buff sandstone flagstones with drifted dust, fine grit in the joints, and scattered stone chips/rubble along wall edges.
- **Fixed ceiling (`Key room fixed ceiling`, 1):** centre `[-0.6, 0.1, -68.0]`, size `[4.0, 0.3, 4.0]`, underside at `y = -0.05 m` above the spiked slab cavity, fitted with forged-iron pulley mounts and guide channels.
- **Carved sandstone chamber walls (4 walls):**
  - **Right wall:** centre `[1.65, -1.625, -68.0]`, size `[0.5, 3.75, 4.0]`, inner face at `x = 1.4 m`.
  - **Left wall with gear recess:** inner face at `x = -2.6 m`, framing the `1.0 m` wide (`z ∈ [-69.5, -68.5]`), `1.4 m` high (`y ∈ [-2.7, -1.3]`) gear recess (`sill 0.8 m` above floor) with projecting dressed sandstone jambs, lintel, and grease-stained sill, plus recess back wall at `[-3.3, -2.0, -69.0]` (`size [0.4, 1.4, 1.0]`).
  - **Near wall (entry side):** at `z = -65.995`, framing the `1.2 × 2.2 m` entry doorway (`x ∈ [-0.6, 0.6]`, `y ∈ [-3.5, -1.3]`).
  - **Far wall & carved exit doorway to Area `7` (`gallery`):** at `z = -70.1` (`thickness 0.2 m`, drawn wide and tall as in `world/layout.json` to close the near end of Area `7`), framing the `1.0 × 2.0 m` carved exit doorway (`x ∈ [-0.5, 0.5]`, `y ∈ [-3.5, -1.5]`) with recessed stone jambs and lintel.
- **Heavy spiked ceiling slab (`spikedCeiling`, movable via `setCeilingHeight(y)`):**
  - **Stone slab:** size `[3.0, 0.45, 2.5]`, centred at `x = -0.6, z = -68.0`. Rest underside `y = -0.5 m` (centre `y = -0.275 m`); S07 shown state `0.7 m` down (`underside y = -1.2 m`, centre `y = -0.975 m`); full descent travel `3.0 m` toward floor (`y = -3.5 m`, spike tips reach floor at `underside y = -2.9 m`).
  - **Bronze spikes (~45):** `9 × 5 = 45` tapered conical verdigris-patinated bronze spikes (`0.55–0.65 m` long, average `0.60 m`) with flanged upper collars anchored into the slab underside across `2.8 × 2.3 m`.
- **Iron counterweights, chains, and gear recess mechanism:**
  - **Interlocking bronze gears (2):** mounted inside the left-wall gear recess around `[-2.85, -2.05, -69.0]`, diameters `0.8 m` (rear/upper gear) and `0.5 m` (front/lower gear), with cast teeth, spoked webs, and dark iron hubs. Both counter-rotate deterministically as the ceiling height changes.
  - **Iron chains & counterweights:** dark forged iron chain hanging into the gear recess (`~0.7 m` visible), plus four heavy suspension chains and vertical iron counterweight blocks on the ceiling flanks that rise inversely as the spiked slab descends.
  - **Black grease:** dark glossy oil/grease pooling across the sandstone sill of the gear recess (`y = -2.7 m`).
- **Central pedestal & bronze key mechanism (`keyPedestal`):**
  - **Pedestal block:** centre `[-0.6, -3.0, -68.0]`, size `[0.8, 1.0, 0.8]`, top at `y = -2.5 m`. Rough-hewn weathered sandstone monolith with chamfered top edges and subtle base plinth.
  - **Key mechanism & bronze key:** recessed stone/bronze pressure-plate seat on the top face (`y = -2.5 m`) holding the ornate verdigris-bronze key (`centre [-0.6, -2.46, -68.0]`, `0.35 m` long, rayed sun-ring bow, cylindrical shaft, and stepped square bit).
- **Movable drop door slabs (2):**
  - **Entry door slab:** size `[1.2, 2.2, 0.3]`, rest overhead `[0.0, -0.2, -65.85]`, drops `2.2 m` to shut (`y = -2.4 m`).
  - **Far exit door slab:** size `[1.0, 2.0, 0.3]`, rest overhead `[0.0, -0.5, -70.15]`, drops `2.0 m` to shut (`y = -2.5 m`, as in `S07`), lifts back up when gears are jammed.
- **Wall torches (2):**
  - **Far wall torch:** bracket at `[-1.49, -1.6, -69.9]`, flame at `[-1.49, -1.3, -69.9]`.
  - **Right wall torch:** bracket at `[1.3, -1.6, -67.4]`, flame at `[1.3, -1.3, -67.4]`.
  - Construction: square forged-iron wall bracket, tapered wooden shaft with oil-soaked wrapped head, animated dual-layer flame (`flameCore` + `flameOuter`), wall soot smudge, and warm flickering `PointLight`.
- **Dust, rubble, and cobwebs:**
  - Translucent falling dust/sand sheets pouring from the left and right edges of the spiked slab, plus a low dust haze in front of the far exit doorway.
  - Instanced falling sand grains & drifting air motes animated deterministically in `update(t)`.
  - Scattered sandstone rubble chunks and pale sand drifts along wall bases and pedestal foot.
  - Gossamer cobwebs in the upper-right corner, gear recess top/bottom, and lower-right wall.

## 4. Visible neighbors

- **`bridge` (Area `5`, directly south through the entry doorway at `[0.0, -2.4, -66.0]`, `1.2 × 2.2 m`):** far ledge of the Blade Bridge (`z > -66.0`).
- **`gallery` (Area `7`, directly north through the carved exit doorway at `[0.0, -2.5, -70.0]`, `1.0 × 2.0 m`):** near end of the Gallery of Kings (`z < -70.0`, floor `-3.5 m`). The far wall of Area `6` (`z = -70.1`, thickness `0.2 m`) closes the near end of Area `7`.

## 5. Materials and palette (`config/look.json`, `kit/04-LOOK.md`)

- **Carved pale sandstone & flagstones (`carvedStone`):** Warm buff/ochre ashlar sandstone (`#9e8462`–`#b59974`), matte rough (`roughness 0.84–0.92`, `metalness 0.02`), chiseled ashlar mortar courses, hairline cracks, and pale sand (`#c9a675`) in floor joints.
- **Verdigris-patinated cast bronze (spikes, gears, sun-ray key, pedestal plate):** Aged green-patinated bronze (`#3e6351` verdigris over `#735c3a` cast bronze highlights), `metalness 0.78`, `roughness 0.36–0.48`, catching warm orange firelight glints on spike shafts, gear teeth, and the rayed key.
- **Forged dark iron (chains, counterweights, torch brackets, ceiling pulleys):** Matte-satin blackened iron (`#252321`), `metalness 0.84`, `roughness 0.56`.
- **Black grease (gear recess sill):** Viscous dark tar/oil (`#100f0e`), `metalness 0.08`, `roughness 0.16`, catching dim specular highlights.
- **Aged torch wood & wrapped cloth:** Charred dark-brown wood (`#4d3724`, `roughness 0.88`) and oil-darkened linen wrap (`#3a2f26`, `roughness 0.92`).
- **Dust curtains, haze, and cobwebs:** Translucent warm buff dust (`#d4b483`, `opacity 0.18–0.24`, `depthWrite: false`) and pale dusty silk cobwebs (`#cdc4b4`, `opacity 0.26`, double-sided, `depthWrite: false`).

## 6. Lighting and fire sources (`config/look.json`, `kit/04-LOOK.md`)

- **Exposure:** `1.10` (`config/look.json`, `exposure.byArea.keyroom`).
- **Light groups:** No `sun`, `sky`, `openings`, or fill light group. Only `fires` (the two wall torches) plus the walker's carried `torch`.
- **Wall torches (`fires.kinds.wallTorch`):**
  - Far wall torch flame at `[-1.49, -1.3, -69.9]`.
  - Right wall torch flame at `[1.3, -1.3, -67.4]`.
  - Warm orange `#ff8c2e` (`2250 K`), range `11.5 m`, decay `2.0`, base intensity `3.6`, deterministic `smoothNoise` flicker (`6.2 Hz` primary + `11.7 Hz` secondary, `amplitude 0.14`). Can be toggled via `setTorchesLit(lit)` to support both SP5 dark-start gameplay and lit `S07` inspection.

## 7. Judged views & budgets (`config/showcase.json`, `world/layout.json`)

| View id | Camera position | Look at | Vertical FOV | Beside target | State |
| --- | --- | --- | --- | --- | --- |
| `keyroom.test` | `[-0.081, -1.973, -65.749]` | `[-2.651, -2.565, -75.395]` | `48.59°` | `S07` | Spiked ceiling slab `0.7 m` down (`underside y = -1.2 m`), far exit door shut (`y = -2.5 m`), both wall torches lit, falling dust sheets |

- **Project rough budgets (`config/showcase.json`, `budgets.rough`):** `<= 200,000` triangles, `<= 100` draw calls, `<= 256 MB` textures.
- **Unit `keyroom` targets:** `<= 35,000` triangles, `<= 35` draw calls, `<= 32 MB` textures (deterministic across `rough`, `preview`, and `film` tiers).

## Look round 1 (Dec 4, 2026; staging in code, stand-in)

What the unit draws since look round 1 (`src/world/keyroom/look.ts` holds the numbers). Where this section and the sections above differ, this section says what stands in the code; the parts' states in `parts/PARTS.json` are unchanged (all `stand-in`).

- **Firelight:** the two wall torches take the gallery's fire colour (`config/look.json`, `galleryLighting.flameColorLinear`), not `#ff8c2e`; strength `fires.kinds.wallTorch` × `torchLift`. Each light sits in its own fire, `fireLightOutM` out from the wall and `fireLightUpM` above the head. Stone nearer a fire than `fireBodyRadiusM` takes less of it (a fire is a body, not a point), so the wall behind a torch does not burn out. The slab's own shadow from both fires is worked out in the stone's shader (the scene draws no shadow maps).
- **Stone:** the Blender-made shell, door frames, slab and the pedestal carry a cool tint over their ochre sets, the floor a darker one (clones; the shared materials are not changed).
- **Slab's shadow:** worked out in the stone's shader from the slab's box and the two fires (the scene draws no shadow maps). It dims the direct light on shell, door frames and pedestal by the share the slab stops; with both fires out it does nothing.
- **Pedestal:** one rough-hewn block `0.8 × 1.0 × 0.8 m`, no cornice, no plate; the key leans on two small bronze rests with its face to the way in (S07).
- **Spikes:** `9 × 5 = 45` slender spikes (collar, band, shank, point) in dark green bronze; S07 shows more.
- **Doors:** plain rough slabs in the slab's stone; the gilded leaves the mechanism layer hangs on them are hidden inside the unit (`keepLook`).
- **Far wall, gallery face:** `keyroom_far_wall_gallery_face` closes the near end of Area `7` with a housing for the raised far door (`KEYROOM_LOOK.galleryFaceWall`).
- **Torches:** wall strap, two rings on arms, drip cup, leaning tapered shaft, cloth-bound head; flames × `flameScale`.
- **Air:** fine hanging dust in the fire's colour and soft dust before the far door, both drawn only while the torches burn.
- **Not reached:** the slab's front face in frame at `keyroom.test` (by `world/layout.json` it is above the frame), S07's spike count, the right wall torch in frame, block stone as rough as S07's.

## Look round 2 (Dec 4, 2026; staging in code, stand-in)

What the unit draws since look round 2 (`src/world/keyroom/forms.ts` and `look.ts` hold the numbers). Where this section and the ones above differ, this section says what stands in the code; the parts' states in `parts/PARTS.json` are unchanged.

- **Slab:** one hewn block `3.0 × 0.45 × 2.5 m` (the layout's, ESTIMATED there), made in code over the Blender-made one. At `keyroom.test` its front face lies above the frame (MEASURED: 37.7° to 50.7° up, the frame's top is at 20.9°); from the walker's doorway station on the far ledge, `[0, -1.85, -65.0]` toward `[-0.6, -1.7, -70]` at 58°, 0.31 m of its 0.45 m shows under the lintel. No camera is changed.
- **Spikes:** `9 × 5 = 45` across `2.8 × 2.3 m` (the lead's ruling, Dec 4, 5:13 PM MT), 0.5 to 0.7 m long, mean 0.60; each moved by 0.05 m at most and tilted by 2° at most by a fixed seed (the edge spikes inward only; no row is set off by half a spacing, since the roots would leave the 3.0 m slab). A stout cast spike: root 0.075 m across (an eighth of the mean length), one straight taper to a sharp tip, a short flanged collar 0.11 m across, each cast a little differently (±7%). Bronze by vertex colour: brown metal, verdigris crust, pale streaks.
- **Walls:** facing blocks before the shell (`keyroom_wall_blocks`, flat faces, courses of unequal height about a mean of 0.6 m, blocks 0.8 to 1.45 m, tight joints of 6 to 14 mm over a dark sheet, small worn edges, knocked corners, the door openings lined). The Blender-made door frames are out of sight.
- **Floor:** flagstones (`keyroom_floor_flags`) 3 mm over the shell's floor, nearly flat.
- **Stone's face:** tool marks, grain and pits are worked out in the stone's shader in world space (`addSlabShade`, `hewn*` in `look.ts`); no picture, no file.
- **Second still, `keyroom.fit`:** the walker's doorway station `[0, -1.85, -65.0]` toward `[-0.6, -1.7, -70]` at 58°, in the state of `keyroom.test` (the lead's ruling). It judges the slab's face, the spikes' roots and the right torch; the left jamb hides the gear recess from it (accepted). It is no entry in `config/showcase.json`; it is made by the builder's own still script.
- **Pedestal:** one hewn block with broken edges and a flat top; the key lies flat on it (S07 shows it standing on edge; the lead's word is flat).
- **Gear recess:** a sooty stone shelf (`keyroom_recess_shelf`) under the mechanism layer's two gears (0.8 and 0.5 m across, the layout's); the hero's pale counterweight is drawn in to nothing, the room's chain hangs from above; webs are a few thin threads.
- **Light:** the two torches' light falls with the distance to the power `fireDecay` and ends at `fireReachM`; pale shafts (`keyroom_light_shafts`) lie where the right torch's light crosses the hanging dust, drawn only while the torches burn. No light is added.
- **Clay:** `globalThis.__DTE_KEYROOM_CLAY__ = true` draws every solid of the unit in one grey with the fires' light white (`keepClay`), for stills of the form.
- **Not reached:** the slab's front face lit (the room's two torches stand behind its plane) and the opening above it with a stone beam; heavy cast gears with thick rims and deep square teeth (the mechanism layer's are drawn as they came); the key's ring of rays deeper; the right wall torch in frame at `keyroom.test` (54.8° right of the axis, the half-width is 38.75°).

## Look round 3 (Dec 4, 2026; staging in code, stand-in)

What changed in look round 3 (`src/world/keyroom/forms.ts`, `geometry.ts`, `look.ts`, `index.ts`). Where this section and the ones above differ, this section says what stands in the code; the parts' states in `parts/PARTS.json` are unchanged.

- **Opening above the slab:** four hewn beams (`keyroom_slab_opening`) close the room between the ceiling at rest (`y -0.5`) and the fixed ceiling's underside (`y -0.05`), with a 0.03 m slit round the slab (`KEYROOM_FORMS.opening`).
- **Gears:** two cast gears made in code (`createCastGearParts`: thick rim, square teeth, a web with six windows, hub, boss, axle; 0.8 and 0.5 m across, the layout's), in the spikes' bronze with a paler crust (`gearCrustLift`). The mechanism layer's model `hero_keyroom_gears_assembly` is put out of sight by the unit (`keepLook`). The two gears stand mirrored about `z -68.96` so the large one is the far one, as S07 shows; both stay inside the layout's gear box. The chain hangs before them (`x -2.735`).
- **Key:** a ring of 12 rays round its head (`keyroom_key_rays`, a child of the key). It stands on its ray tips and its bit, leaning back (`keyLeanRad 1.3`), as S07 shows; `0` lays it flat as round 2 had it. By the lead's ruling (7:07 PM) it stands, and is drawn 1.2 times the layout's 0.36 m (`keyScale`), toward S07's size; the hands' pick-up should follow `keyroom_bronze_key`'s pose (turned 1.3 rad about x, 1.2 times).
- **Walls:** courses about 0.47 m, blocks 0.5 to 1.0 m; a face takes its slope from the face alone, so the arris is crisp; edges are broken away in stretches (`biteM`), corners knocked off.
- **Pedestal:** the same block with one normal a point (`soft`), worn round; no flat chips.
- **Floor:** paler flags, dust in the joints (vertex colour on `keyroom_wall_joints`); the four fallen stones are taken out and chips lie at the wall feet only.
- **Slab's shadow:** only the two fires' own share is taken away where the slab stops it (until round 3 every light's share was cut).
- **Slab's stone:** it drew black until round 3: the slab's material read vertex colours, and the block made in code has none. The unit now gives it the slab stone without them (`index.ts`), darker than the walls (`slabTint`).
- **Light on the slab's front face:** both fires stand behind its plane. The wall of the way in stands 0.75 m before it and is lit by both; what that wall throws back is worked out in the stone's shader (`krWallBounce`: six patches of the wall, `wallBounceReflectance`). It is no lamp: it has no place of its own, carries the fires' colour and goes out with them.
- **Fire as a body:** `fireBodyRadiusM` 1.0 (was 0.7), so the wall behind a torch stays under white.
- **Fall of the fires' light:** `torchLift` 5.6 and `fireDecay` 3.5 (were 2.6 and 2.8): the same two fires, brighter at the flame and darker a few steps off, toward S07's shade between the torches.
- **Dust and webs:** one soft shaft of the right torch's light in the hanging dust (`shaftSheets` sheets turned about its line) instead of five ribbons; two dust sheets across the gaps beside the slab, facing the way in; webs spanning five corners (`fan`).
- **Not reached:** S07's doorway on the right wall (the layout's far door is in the far wall; nothing is moved); the slab's front face at `keyroom.test` (above the frame); real flames' shape; S07's spike count.

## Look round 4 (Dec 4, 2026; staging in code, stand-in)

What changed in look round 4 (`src/world/keyroom/spec.ts`, `forms.ts`, `geometry.ts`, `look.ts`, `materials.ts`, `index.ts`). Where this section and the ones above differ, this section says what stands in the code; the parts' states in `parts/PARTS.json` are unchanged.

- **Spikes:** `17 × 9 = 153` (the lead's round 4 word: about 17 across in the front row, rows close behind; `world/layout.json` and the lines above say about 45), across `2.6 × 2.1 m` under the `3.0 × 2.5 m` slab (set in 0.2 m from its edges), alternate rows half a spacing aside, 0.54 to 0.68 m long, each moved by 0.02 m at most, none tilted, one draw call (36 triangles a spike). A short dark collar at the slab, a shank that narrows a little, a drawn point over the lower two fifths.
- **Metal:** the spikes, the gears and the key's rays in dark aged bronze, matt (`spikeRoughness` 0.95), with dull pale verdigris in streaks (`spikeBronzeLinear`, `spikeVerdigrisLinear`, `spikeStreakLinear`); the key's model darker (`keyPatinaLift`).
- **The bank's own shadow:** the scene draws no shadow maps, so every spike stood fully lit as if alone. The dense part of the bank is taken as a box under the slab (`bankDepthM`, `bankInsetM`) and a fire's light on the stone falls by `exp(-bankDensityPerM × its way through the box)` (`krBank` in `addSlabShade`); the bronze takes the same in its own shader (`addBronzeShade`: the way through the bank seen from above, the fire's body, and `bronzeRecessShare` behind the left wall's face). Only the two fires' own share is taken away (the walker's light stays as it is); with both fires out nothing changes. It is an approximation in code of the bank's shadow.
- **The fires' light thrown back by the way-in wall (`krWallBounce`):** an approximation in code of the fires' bounced light that gives way to the baked `fires` group. It is no fill and no lamp: it is worked out from the two fires alone (six patches of that wall), is zero when both fires are out (`keyroom.test.ts` proves it for the stone and for the bronze), and its share is `wallBounceReflectance` 0.45 of what the fires throw on that wall (the lead's ruling A sets 0.45 as the most). Round 4: the slab, the recess and the bank stop it as they stop the fires.
- **Gear recess in shade:** stone behind the left wall's face takes the fires' light only through the recess's opening (`krRecess`); soot on its stone (`recessSoot`). Gears thicker (`thickM`), teeth deeper (`toothShare`), set further into the recess.
- **Fall of the fires' light:** `torchLift` 3.2, `fireDecay` 2.2, a fire body of 1.0 m: no white on the wall behind a torch.
- **Stone:** courses of unequal height (`courseShares`), blocks 0.5 to 1.25 m, joints 4 to 10 mm, paler joint colour, pocks of two sizes, strata and stains in the colour (`hewnStrata`, `hewnStain`), dust on what faces up (`hewnDust`: the pedestal's top, the shelf, ledges, the flags). Pedestal paler (`pedestalTint`), worn round. Floor cooler (`floorTint`, `floorDustTint`).
- **Rays and dust:** four soft warm shafts fanning from the right torch (`shaftTargets`); the falling motes gathered into two thin streams at each end of the slab; the far door paler under more hanging dust (`doorTint`, `doorHazeOpacity`).
- **Motes seen from outside:** the room's motes fade between 6.0 and 8.5 m from the eye (`moteFadeM`), so none shows as a speck through the doorway from the bridge (the lead's note).
- **Look-back from the gallery (`gallery.look`), MEASURED:** in that view's state `keyRoomWallTorchesLit` is `[false, false]` and the key room is in the drawn list; nothing is culled. Both fires are out there, the walker's light is off in a still, so nothing lights the room. No shared file is changed.
- **Key's pose, for the hands' builder:** `keyroom_bronze_key` stands on its ray tips and its bit, turned `keyLeanRad` 1.3 about x, drawn 1.2 times (`keyScale`); nothing in the hands' unit is changed.
- **Not reached:** the slab's front face at `keyroom.test` (above the frame; `keyroom.fit` shows it); the back torch's flame at `keyroom.test` (behind the bank: the line of sight passes y -1.44 at the back row, the tips hang to -1.74 and lower); the pedestal as a chipped block with a dusty top; ragged webs; the far doorway as a recess (the door is not moved); S07's light on the front spikes, which is the walker's own (the lead's ruling C: study stills made outside the repo).

## Look round 5 (Dec 4, 2026; staging in code, stand-in)

What changed in look round 5 (`src/world/keyroom/forms.ts`, `geometry.ts`, `look.ts`, `materials.ts`, `index.ts`). Where this section and the ones above differ, this section says what stands in the code; the parts' states in `parts/PARTS.json` are unchanged.

- **Stone's base colours, linear (`KEYROOM_LOOK.stoneBase`):** wall `[0.291, 0.261, 0.221]` (the hall's slabs), floor `[0.235, 0.19, 0.125]`, shelf `[0.262, 0.235, 0.199]`, slab `[0.3, 0.269, 0.226]`, pedestal `[0.2, 0.178, 0.148]`, door `[0.21, 0.189, 0.16]`. None stands above the hall's plinths `[0.363, 0.332, 0.281]`. The model's speckled picture is taken off this unit's copies of the stone (`tint` in `index.ts`: a linear triple is the whole colour); the round 4 tints are gone. The warmth comes from the fires.
- **Each block its own tone:** `createBlockWallGeometry` writes a colour a block (`blockToneSpan` 0.42, `blockHueSpan` 0.12, none above 1) and a darker rim where a block turns into its joint (`rimShade`); the joints' bottoms are dark (`jointTint`). Edges are rounded and chipped (`bevelM`, `chipM`), blocks stand 0.03 m proud of their joints.
- **Marks darken only:** strata, blotches, grain, pits, pocks and stains in the stone's shader take light away and add none; soot in the recess (`recessSoot`) and a soft soot stain on the ledge (`ledgeSoot`, in the shader; the grease patches are hidden in film).
- **Pedestal:** a rough-hewn block (`createHewnBlockGeometry`, facets, `chipM` 0.34 along its edges and corners, flat top and foot), no longer the round worn cube.
- **Spikes:** slender round cones with a ring collar at the root (`createThinSpikeParts`, 40 triangles a spike), `17 x 9 = 153` in ordered rows under the slab only, darker toward the tips (`spikeTipDark`), verdigris over bronze. `world/layout.json` gives the slab `3.0 x 0.45 x 2.5` at `[-0.6, -0.275, -68]` (in P07 at `y -0.975`) and the spikes' field `2.8 x 0.6 x 2.3` at `[-0.6, -0.8, -68]`, "about 45", 0.5 to 0.7 long; the scene has 153 across `2.6 x 2.1 m`, 0.54 to 0.68 long. Nothing in the layout is changed.
- **Gears and key:** paler verdigris crust (`gearCrustLift`, `keyPatinaLift`); the recess takes more of the fires' light (`bronzeRecessShare`).
- **Fires:** taller, narrower, brighter flames that begin at the torch's head, the outer body blue at its root (`flameCore`, `flameOuter`, `flameScale`, `flameGain`, `flameCrest`, `flameSide`, `flameRoot`, `flameCoreRootLift`, `flameRootBlueLinear`: set on this unit's own copies of the shared plume materials and of their program's text; the shared file is untouched, no draw call is added); the drip cup is of the torch's wood. The dish round each torch's shaft and the two blocks at the wall are the model's (`bridge_keyroom`), not this unit's. `torchLift` 3.2 and `fireDecay` 2.2 as in round 4.
- **Air and age:** six thin rays from the right torch (`shaftTargets`), six thin streams of sand from both ends of the slab (`sandStreams`, built into `keyroom_light_shafts`: light added only where sand hangs, out with the fires; the model's loader takes the flat dust sheets out in film), two more webs, every fan's threads of unequal reach and slack (`webJig`).
- **The fires' light thrown back by the way-in wall (`krWallBounce`):** an approximation in code of the fires' bounced light that gives way to the baked `fires` group. It is zero when both fires are out (`keyroom.test.ts` proves it for the stone and for the bronze); its share is `wallBounceReflectance` 0.32, at or under 0.45 of what the fires throw on that wall (the unit's test holds it there). No fill light.
- **`keyroom.fit` (a study view, not in the kit):** position `[-0.328, -2.45, -66.05]`, look-at `[-0.688, -0.143, -70.472]`, vertical field 80 degrees: the best camera inside the room and above the pedestal's top for eleven of S07's landmarks (mean 352 px of 2720 off, worst 590; S07's places read by eye). S07's heights do not agree with the layout's, so no camera inside the room comes under 300 px; this one looks up 27 degrees where S07 is near level.
- **Key's pose, for the hands' builder:** unchanged from round 4 (`keyLeanRad` 1.3, `keyScale` 1.2); nothing in the hands' unit is changed.
- **Not reached:** the back torch's flame at `keyroom.test` stands behind the bank (by the layout and the kit's camera the line of sight to it passes `y -1.44` at the back row; tips rest at `-1.74` to `-1.88`), so it shows only between spikes; the bank fills the top of that frame, also over the left wall, since its front row stands 1.2 m from the kit's camera and wider than the frame; torn webs with hanging tatters; soot streaks down the walls; S07's light on the front spikes; a level `keyroom.fit`.

## Look round 6 (Dec 4, 2026; staging in code, stand-in)

What changed in look round 6 (`src/world/keyroom/forms.ts`, `geometry.ts`, `look.ts`, `spec.ts`, `index.ts`, `keyroom.test.ts`). Where this section and the ones above differ, this section says what stands in the code; the parts' states in `parts/PARTS.json` are unchanged. S07 and `kit/04-LOOK.md` hold over the briefs' words (the lead's word, round 6).

- **Spikes:** `9 x 5 = 45` (`spikesAcross`, `spikesDeep`, `spikeGridCols`, `spikeGridRows`; the layout says "about 45"; round 5 had 153). Each is round and tapering with a socket collar at its root (`createSocketSpikeParts`, 14 sides, 126 triangles): root 0.074 m across (`spikeRootM`), collar 1.32 times that (`spikeCollarShare`), lengths 0.54 to 0.68 m. Alternate rows stand 0.081 m to either side (`spikeRowAsideM`), so the kit's sight line from `keyroom.test` to the far torch's flame runs down a lane between spikes; a unit test holds it (at most a sixth of the flame's body hidden by spikes). The flame's upper part is behind the slab itself from that camera.
- **Spikes' metal:** dull verdigris over bronze with a smoother skin for a line of sheen (`spikeRoughness` 0.52; bronze `[0.17, 0.12, 0.06]`, verdigris `[0.15, 0.35, 0.28]`, streaks `[0.24, 0.45, 0.38]`, `spikeTipDark` 0.45).
- **Stone's base colours, linear (`KEYROOM_LOOK.stoneBase`):** wall `[0.291, 0.226, 0.14]`, floor `[0.21, 0.143, 0.075]`, shelf `[0.262, 0.205, 0.132]`, slab `[0.16, 0.124, 0.08]`, pedestal `[0.12, 0.09, 0.058]`, door `[0.2, 0.156, 0.102]`: sandstone, less blue and green than round 5; none is raised, none is pale (`kit/04-LOOK.md`: never "pale walls").
- **Fixed ceiling and the beams round the slab's opening:** they take the walls' stone (they drew as red brick at `keyroom.fit`).
- **Joints as form:** the blocks' worn edges are wider (`bevelM` 0.01 to 0.026 m), their rims are shaded less (`rimShade` 0.8), the joints' bottoms take the stone's colour in shade (`jointTint` 0x2a1e13), not ink.
- **Soot and grime (they only darken):** soot on the stone above each fire (`fireSoot`), grime where two faces of the room meet (`cornerGrime`), less pale dust on what faces up (`hewnDustLift` 0.85).
- **Torn webs:** more than half of a web's threads carry a hanging tatter of unequal length (`webTatterShare` 0.6, `webTatterM` 0.07 to 0.26 m); deeper pits and pocks in the stone (`hewnDepthM` 0.02, `hewnPit` 0.2, `hewnPock` 0.14).
- **Dust from the slab's edges:** two more streams at its front edge (`sandStreams`, eight in all).
- **Fires' light:** `torchLift` 6.6, `fireDecay` 3.0, `fireBodyRadiusM` 0.8; the share that arrives near a fire is `d^p / (d^p + r^p)` with `p` the fires' own decay, so the wall behind a torch does not burn out at any decay. No light is added; no fill light.
- **The fires' light thrown back by the way-in wall (`krWallBounce`):** an approximation in code of the fires' bounced light that gives way to the baked `fires` group. It is zero when both fires are out (the unit's test proves it); its share is `wallBounceReflectance` 0.1, at or under 0.45 of what the fires throw on that wall (the test holds it there). Since round 6 a patch of the wall is taken as a face, not a point (its area over pi stands with the square of the distance), so stone close before the wall is not lit too much.
- **`keyroom.fit` (a study view, not in the kit), level:** position `[0.932, -1.458, -66.05]`, look-at `[-1.677, -1.867, -70.296]`, vertical field 70.69 degrees, pitch -4.7 degrees, 1.04 m above the pedestal's top; solved by code outside the repo on eleven of S07's places (mean 275.6 px of 2720 off, worst 557.5; S07's places read by eye).
- **Key's pose, for the hands' builder:** unchanged (`keyLeanRad` 1.3, `keyScale` 1.2); nothing in the hands' unit is changed.
- **Not reached:** the slab's front face at `keyroom.test` (the kit's camera stands under its front edge; `keyroom.fit` shows it); S07's spread of light at `keyroom.test`; chipped edges as form on the walls beyond the blocks' bevels; webs as torn sheets (they are threads with tatters); the gears and the pedestal are as in round 5 but for colour; the torch's shaft and dish are the model's and unchanged.
