# Order 495cj Option A — Piece-Start Proof FAILED (STOPPED per Order 495cj)

- Branch (NOT SUBMITTED): `origin/candidate/film-madelight-once-495cj @ 445aab3f57d78303705405a20f36c6a476a05b09` (off `1b2f7b8cbbe27eea0b9c04d6c46745a4634ecbe5`).
- Hardware caveat: CPU software drawing (SwiftShader), `320x180`, 5 fps, tier `film` (16 spp). Not a Tesla T4 (UNKNOWN); real Quest 3 UNKNOWN.
- `MemAvailable` before each browser launch (MEASURED): `cj_p3_walker` 4,817 MB (4,932,276 kB), `cj_p1_walker` 4,823 MB (4,938,948 kB), `cj_p2_walker` 4,825 MB (4,941,228 kB).

## Results (MEASURED)
- Steady-state `n = 8` frames after first (ticks 16,353..16,437 on `cj_p3_walker`): median **1.881 s/frame**, mean 1.894 s/frame (1.789–2.087 s), 0 page errors (down from 18.902 s median on `5018f17c`/`1b2f7b8c`).
- Piece-start proof (`film-run.mjs --judge`): **FAILED** (must stay 0 px):
  - `cj_p1_walker vs cj_p3_walker`: tick 16,821 = **169 px** (max 8, FAIL); tick 16,833 = **199 px** (max 6, FAIL).
  - `cj_p2_walker (BJ_WARM=15046) vs cj_p3_walker`: tick 16,821 = **9,795 px** (max 99, FAIL); tick 16,833 = **10,677 px** (max 105, FAIL).
  - `cj_p1_walker vs cj_p2_walker`: tick 16,821 = **9,841 px** (max 99, FAIL); tick 16,833 = **10,742 px** (max 105, FAIL).
- Continuous page vs `1b2f7b8c` (`5018f17c` identical `src/`): **LOOK CHANGES** — 42 shared ticks, 16 same bytes, worst frame tick 16,725 = **5,931 px** (max 13/255); tick 16,821 = 169 px (max 8); tick 16,833 = 229 px (max 6).

## Why Option A Failed
Holding `madeLightTimeS = 0` via `setLiveSceneTick` freezes Gallery's `zone` + `perGold` cubemap captures on whichever tick is drawn first (tick 15,046 on `p2`, tick 16,341 on `p3`, tick 16,821 on `p1`), re-introducing the exact first-draw dependency that `acd42990` fixed.
