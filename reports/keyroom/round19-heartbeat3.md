# Key room round 19, heartbeat 3 (23:40 MT)

Branches

- `agent/keyroom-look`: code `a8c229ad` (door travel `7993344a`, wheels `8d1fc24d`, holder `a8c229ad`, each apart).
- `agent/keyroom-integ-r19` at `308ee842`: integration only. Main's `e96b6fb3` caller and its test (two files, nothing else of main) on the look branch. Typecheck 0, clean build 0.

Gameplay film (integration build, autopilot's own walk, cameras standing, nothing set by hand)

- Mid-close: tick 15723, door travel 0.5167, ceiling drop 0.019 m. Fit still done (300.9 s); test rendering.
- Queued: actual ceiling jam (0.175 m), matched mid-reopen (first tick at or under 0.5167).
- UNREACHABLE in gameplay, so not posed as such: 0.7 m and the lowest legal state (the route jams at 4.67 s; live play has no key or jam action; `src/walk/`, `src/core/`).

Preset film at `a8c229ad` (staged states: far door forced shut, slab 0.7 m down, key on the pedestal), 2720x1530

- Wheels, lit 40 % of the nearer wheel's box: S07 L 28.0 a 2.8 b 17.6; round 17 L 62.2 a 8.6 b 35.0; round 18 L 40.3 a 11.7 b 28.6; round 19 L 44.0 a 7.4 b 29.5.
- Delta-E fit 8.71 to 8.60; test 13.45 to 13.44. Right wall patch L 29.9, contrast 2.83, joints 2.61 %: equal to round 18.
- Holder: dark brown shaft, dark iron plate.
- Far door: pale plain slab under dust, unchanged; S07's is dark with faint relief.

Not reached: jam and reopen stills, dist-check, `npm test`.
