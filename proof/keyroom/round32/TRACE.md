# Key room, round 32: what is seen on leaving, holder flame against the carried torch

Written 14:52 MT, Sun Dec 6 2026. No source change this round. Checkout stays `agent/keyroom-inspect-lamp-r31` at `ecfab6694ecbf1c3f7f02cef6e4cf6a75c8d7ce4` (the round 31 candidate, not installed, untouched). Round 31 proofs `agent/keyroom-look-proofs-r31` `38b95c91791abc0f024e4b832863e50aad97d84e` untouched. No inspection lamp in any picture or measurement below.

## The question, read both ways
1. Inward: the walker leaves the key room through the far door (centre 0, -2.5, -70; 1.0 wide, 2.0 high) into the gallery.
2. Return (the escape): the walker comes back through the far door and leaves by the way in from the bridge (0, -2.4, -66; 1.2 x 2.2).
Walking height: eye 1.65 m above the floor (MEASURED, `src/walk/simulation.ts`); camera fov 43.

## A. Code measurement (a measurement, NOT a picture)
`probe-door.txt`, `summary.txt`, `scripts/zzprobe32.test.ts.txt`: node, real handlers, 0 GPU draws, on the candidate tree. "Light arriving" = intensity x falloff x N.L, no unit of screen lightness.
- The walk as built never uses `holder_keyroom` (1.25, -2.0, -66.8). Inward the torch is in the other hand, lit, and the engine draws no flame light and no hands (hand-mount gap). On the return the torch is lit in `holder_sarcophagus`, 40.30 m from the far door: its share at the door is 0.
- What lights the far door in every state: the key room's two wall torches (`torch_far_wall_light` 141.27, `torch_right_wall_light` 72.89), the bridge's two fire bowls (11.16, 10.64), and the camp's hemisphere (1.05) and sun (2.60), which reach underground because the scene draws no shadows.
- As walked, at the stop before the door (tick 16366): door side +x 24.6, door side -x 5.2, head 12.6, sill 18.7; gallery floor 10.7 at z -71, 4.8 at -72.5, 2.5 at -80.
- Deliberately carried (hands mounted): flame 14.5 to 17.7, 0.72 m from the eye; door side -x 5.2 -> 20.8 (62.0 at tick 16552), head 12.6 -> 35.0; gallery floor +3 to +6 within 2.5 m of the door, +0.01 at 10 m.
- Torch set in `holder_keyroom`: 3.53 m from the door, adds at most 0.6 at the door.
- Framing: inward, the door side at +x is in frame only on the leg from the gears (ticks 16288 to 16540); the side at -x never; after the turn (16552) only the gallery ahead. Returning, both door sides are in frame at z -75.94, -72.95 and -71.52.

## B. Existing pictures (authorized, rounds 24 and 26), compared side by side, unmarked
Pairs in `pairs/` (left / right as the file name says). Originals: round 24 proofs `agent/keyroom-look-proofs-r24` `f8e2545009a9e4d28aeda049b187ca4fc1aea0bf` under `proof/keyroom/round24/{jamb/forward,main/approach,main/threshold,main/lookback}/`; round 26 `agent/keyroom-look-proofs-r26` `c22dbd49e58c343b1509be93b4f66c7ac4dad013` (frames f0066 live as played, f0076 canned mount).
- Inward, ticks 16308 and 16340 (walker x -1.19 and -0.54), as walked against the canned mount (hands and flame light), 1360x765 preview, the far jamb treatment on: the opening stands at the frame's left; the door's edge and side at +x and the gallery past it (king figure, painted pillar, sand floor) are seen in both. With the mount the torch's head and flame stand in front of part of the opening's edge.
- MEASURED in those pictures (`band-measure.txt`; pixel sets projected by code, `regions.json`; nothing drawn on a picture): door side +x L 76.5 -> 93.0 (tick 16308) and 66.6 -> 105.2 (16340; the mounted set includes torch pixels); through the opening L 49.9 -> 53.2; whole frame 56.0 -> 61.4 and 50.1 -> 71.9; clipped 0.0 % everywhere but 0.8 % on the door side with the mount. Part of the door side is smooth: local 9x9 lightness spread 0.83 (as walked) and 1.67 (mount) at picture x 360 to 419, against 13 to 14 on the patterned stone beside it.
- Return, z -72.99 and threshold z -70.57 (round 24, main `f83ab78e`): mount against the carried torch's light dark (hands still drawn). Key room, posts and both doorways read in both; round 24 MEASURED whole frame L 48.9 -> 39.8, posts 77.5 / 85.7 -> 74.0 / 83.9.
- Return, z -75.9 (round 26, live page, rough tier): live as played (no hands, flame 0) against the canned mount (flame 17.6): doorway and key room beyond read alike; posts L +1.3 / +1.9.
- S07 (`references/approved/`, sha256 4e7c0154122c232e3361e5a06c20de399add2f492cb4e5c5cf517011d827afcb): the room from the way in, far door drawn down, two wall torches lit. It is a target for the room, not for the open far door or the gallery beyond it.
- Main has not moved in `src/world/keyroom`, `src/world/gallery`, `src/core/engine.ts`, `src/scene` since `f83ab78e` (checked against origin/main `0a0121830c99a2b3a52ef0107d3f3d617600131b`).

## C. Answer
Yes in both states, by the existing pictures: the door edge and the way into the gallery are visible from walking height with the carried torch's light and without it. What shows them is the key room's own two wall torches and the camp's unshadowed sun and sky, not the torch. The holder flame gives the door nothing (sarcophagus holder: 0; `holder_keyroom`: at most 0.6, code measurement only, no picture). The carried torch brightens the near door side and the first 2.5 m of gallery floor, and its head hides part of the opening.

## D. Missing matched views (not made)
1. Inward, in the opening looking into the gallery (ticks 16552 to 16644): as walked / mounted / torch in `holder_keyroom`.
2. Any picture with the torch in `holder_keyroom`.
3. Return, inside the key room toward the way in from the bridge, as played (no hands).
4. Round 24's "light dark" controls keep the hand meshes; true as-played frames near -72.99 and the threshold exist only in round 26's live run (z -75.9 to -69.83).

## E. Capture and correction
- No new picture: this is the same machine whose capture timed out at 14:27 MT (round 31, `tools/still-fresh.test.mjs`, 300 s), unchanged since; 454 MB free against the project's `work.freeDiskGb` 10. Not retried, by the brief. FAILURE: the missing views in D are not made.
- No correction isolated: the existing pictures show no fault that hides the door edge or the way in. Named, not acted on, because none can be judged without a matched picture: (a) the smooth door side (above); (b) the camp sun and sky lighting the door underground, against LOOK line 51; (c) the far wall torch's light 0.52 m from the eye at tick 16288 (code values above 800 on wall blocks beside it; the picture at 16308 clips 0.0 %).

## F. kit/04-LOOK.md lines used (sha256 5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d)
- 50: one flame, in the hand or in an iron holder; "it lights from where it is"; the walker's side of things within a few steps and no further; "It never lights a whole room".
- 51: every room starts dark and the walker lights it; dark allows only light through an opening the layout gives.
- 56 (S12): the bright haze in the doorway at the key-room end of the gallery is dust lit by the key room's two wall torches and the gallery's torches; "No other light stands in that doorway".
The pictures agree with 50 and 56 (the wall torches carry the doorway; the carried flame reaches a few steps). The camp sun and sky underground do not agree with 51.

## Gates
No build, no dist check, no render, no `npm test` (no source change). Probes ran in node (vitest, exit 0) and were moved out of `src/` afterwards.
