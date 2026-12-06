# King 1, round 28: notes

Rows stay `stand-in`. Trial only: nothing installed, no acceptance asked, no score. MEASURED = read by code; STATED = my reading; UNKNOWN = not established.
Branch `agent/king1-round28` (from round 27's `agent/king1-robe-crown` at `b34c8341`, which is left as it was); main merged first by merge (`bcfa363d`).

## Machine
- MEASURED: a plain `git fetch origin` (every branch) wrote a 1,354 MB partial pack and filled the disk to 0 MB free; it failed. I removed that partial download only (`.git/objects/pack/tmp_pack_*`, made by that fetch a minute earlier); free again 1,354 MB. Nothing else was removed. From here only `git fetch origin main` is used (2 MB).
- Reserve this round: 1,050 MB (free 1,352 MB at the start; round 27 kept 1,300). Watcher stops the chain under 900 MB. Log: `round28-logs/budget_r28.log`.

## States
- C: the installed king, untouched (glb `314eb5e4…c30a`), the control.
- S: round 27's lower-lip trial (glb `46469161…60a3`), the lower-lip-only candidate.
- U: S with the upper lip's lower rim eased, `pipeline/kings/king1/upperlip_king1.py` (glb `5c556f43e7b93f55bc9215b83b765ac3c6dbdf63c18913e37c505852ede269c4`). Not installed.
- Finish: the installed maps and `left_1` in every state (no satin).

## U, the upper lip's rim (MEASURED by the script; `round28-logs/shape_U.json`)
- Input S. 84 points at 51 places moved (of 14,279 skin points), at most 0.78 mm, mean 0.38 mm (the two rows above the parting 0.6 mm back, about 0.5 mm up); nearest 1.1 mm over the parting, highest 15.0 mm.
- Middle line, shading normal: crest +8.4 to +6.2 degrees; the rim -28.2 to -22.5; the lip's edge on the parting -49.7 to -39.3 (the edge row itself is not moved).
- Steepest turn of the shading normal on the upper lip: 10.9 to 9.1 degrees per mm. Folds over 30 degrees: 5 to 2; over 20: 16 to 10; largest 39.4 to 38.7.
- The parting, the lower lip and all below, the other five pieces, triangles, UVs: equal to S.
- STATED: the upper lip has three rows between its top edge and the parting, and its folds are already near even (29, 39, 33 degrees on the middle line), so with this mesh an easing can only be small unless the lip is made flatter. This trial makes it slightly flatter underneath.

## How the flicker is driven (MEASURED; `round28-logs/flick28.mjs`)
- The engine's `step(5)` and `setHandsMotion(phase)` give the same frames (mean levels equal to three places at four ticks), and the frame changes from tick to tick, so the carried torch's flicker follows the engine's clock. The walk uses `step(5)` before each frame: the same ticks for every state.
