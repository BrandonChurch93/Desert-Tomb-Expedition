# What in the bake carries each region (follow-up 9)

Trial bakes of the six torches that `LOOK` has lit, the hall only, 512 px, 32 samples, on the paint of `0eeed2d`, into
folders that git ignores (`out/work/arch/trial10/`). Each row is one point of the hall, found by a ray of its own
(`bake_lightmaps.py`, `probe()`, kind `r`: origin and direction in the world); the number is the sheets' own value there,
the six torches summed, as a multiple of the flame's colour, before `lighting.ts`. Columns after "all" are trials with
one thing changed: `ARCH_PASS=direct` (the emitter's direct light only), `ARCH_GLOW='[]'` (no glow lights),
`ARCH_CLAMP=0` (no indirect clamp), `ARCH_BOUNCE_GAIN=1.0` (the stone bounces its painted albedo, not 1.6 times it),
`ARCH_BOUNCES=1`, and the two raised settings; each as a share of "all". The stone's albedo is in the bounce gain's
column: the gain multiplies the painted albedo of every bouncing surface (never over 0.93).

| region (a point of the sheet, six lit torches summed, linear) | all | direct only | share of bounces | without the glow lights | clamp off | bounce gain 1.0 (now 1.6) | one bounce (now 4) | gain 2.2, 6 bounces | gain 3.0, 8 bounces |
|---|---|---|---|---|---|---|---|---|---|
| beam underside left, between torches 2 and 3 (ray up) | 2.7341 | 1.9871 | 0.27 | 0.96 | 1.00 | 0.91 | 0.95 | 1.06 | 1.12 |
| beam underside left, past the fires, z -90 (ray up) | 0.1886 | 0.0971 | 0.49 | 0.93 | 1.00 | 0.80 | 0.90 | 1.14 | 1.32 |
| frieze, left wall between pillars 2 and 3 | 0.8813 | 0.6711 | 0.24 | 0.93 | 1.00 | 0.92 | 0.95 | 1.08 | 1.19 |
| upper wall (blue field), left, between pillars 2 and 3 | 1.0279 | 0.7053 | 0.31 | 0.99 | 1.00 | 0.96 | 0.91 | 1.02 | 1.05 |
| column left 3, side to the camera, away from the flame | 0.2427 | 0.0000 | 1.00 | 1.10 | 1.00 | 0.75 | 0.63 | 1.28 | 1.49 |
| column left 3, side to the far end | 0.6005 | 0.0538 | 0.91 | 0.86 | 1.00 | 0.78 | 0.71 | 1.20 | 1.24 |
| column left 3, side to the aisle, at the flame | 12.8966 | 12.4961 | 0.03 | 1.00 | 1.02 | 0.99 | 0.99 | 1.00 | 1.01 |
| floor, aisle middle, z -79.1 | 1.4014 | 1.0126 | 0.28 | 0.92 | 1.07 | 0.97 | 0.96 | 1.01 | 1.03 |
| floor, aisle side x -2.2, z -79.1 | 1.4114 | 1.1103 | 0.21 | 0.83 | 1.11 | 0.97 | 0.94 | 1.00 | 1.05 |
| far floor, aisle middle, z -91 | 0.0730 | 0.0396 | 0.46 | 1.05 | 1.00 | 0.86 | 0.88 | 1.60 | 1.69 |
| plinth left 2, face to the aisle | 0.7836 | 0.2814 | 0.64 | 0.88 | 1.38 | 0.84 | 0.86 | 1.15 | 1.30 |

Read:
- The beams' undersides among the fires: 0.73 direct from the flame's four lights, 0.27 bounces, 0.04 the glow lights. Past the fires: 0.49 bounces.
- The frieze: 0.76 direct, 0.24 bounces, 0.07 the glow lights.
- The columns' sides away from the flame: bounces alone (1.00 and 0.91). At one bounce they hold 0.63 and 0.71 of the value: the second to fourth bounces carry a third.
- The far floor (z -91): 0.54 direct (the window of the 10 m reach), 0.46 bounces.
- The plinths' aisle faces: 0.64 bounces; the one place where the clamp cuts (1.38 without it).
- The clamp carries nothing elsewhere (1.00 to 1.11 without it).

Taken for the round's bake: gain 3.0 with 8 bounces (columns' far sides 1.49 times, far floor 1.69, plinth faces 1.30),
and against what that raises: the beams' undersides' albedo at 0.62 of what it was, the wall's upper field at 0.78 and
darker upward. The emitter's parts, its watts, the reach and the clamp are as they were.
