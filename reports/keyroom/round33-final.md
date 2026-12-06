# Round 33 final: the camp's sun and sky in the key room

No source, light, prompt or settings change; no picture; no checkout. Edits nowhere. Proofs: `agent/keyroom-look-proofs-r33` `b4b12f4cf2d9b12bdd222244688fe1399cb37d3a`, `proof/keyroom/round33/TRACE.md`. R31 candidate `ecfab669`, R31 proofs `38b95c91`, R32 proofs `193d4922`, R32 final `5483f93b` retained.

MEASURED in code (same on origin/main `0a012183`):
- The room has no opening to the sky. `camp_sunset_sun` (2.6) and `camp_open_sky` (1.05) light the whole scene; the culler leaves them on (`roomCulling.ts` 229); no shadow maps (`engine.ts` 474).
- Play never turns them down. The approved test view does: `keyroom.test` sets sun 0.04, sky 0.06, "underground: no daylight". The pictures compared with S07 use that view.
- Dark look, way in, tick 15583: direct sun 0.55 / ambient sky 0.55 / bridge fires 0.79 / wall torches 0. Sun and sky 58 %; floor 92 %.
- Lit, tick 15661: far wall torch 34.4 / right wall torch 2.2 / sun 0.89 / sky 0.55. Sun and sky 3.7 %; floor 11 %.
- Sun: left wall, floor, far wall. Sky: every face.

Hypothesis: a side effect contrary to LOOK 47, 51, 54, 56, 58; how visible when lit: UNKNOWN.

Smallest test, suitable host, runtime only: doorway camera, S07 state, one still at 0.04 / 0.06, one at 2.6 / 1.05, beside S07. Dark look: tick 15583 as walked, as built and both at 0.

Gates: not run, no source change. Node probes: 0 draws, exit 0 (first run: reporter timeout). Not reached: any matched picture.
