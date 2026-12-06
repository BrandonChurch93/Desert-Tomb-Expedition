# Key room round 20, heartbeat 2 (00:44 MT)

Branches (pushed, ls-remote equal)

- `agent/keyroom-look`: art `9428d6f1`; the free-play note `53f3e3eb` (`reports/keyroom/round20-interaction-note.md`, read only, nothing changed).
- `agent/keyroom-integ-r20` at `70b24c1f`: integration only, main `426fe304` merged; typecheck 0, clean build 0. Main is now `5df452e1`; from `426fe304` to it nothing changed in `src/walk`, `src/scenes`, `src/hands`, `src/world/keyroom` (MEASURED by diff).

Gameplay film on the integration build (the autopilot's own route, nothing set by hand), 2720x1530, unmarked

- Mid-close, tick 15723, travel 0.5167, ceiling down 0.019 m: fit and test drawn.
- Fully shut, tick 15752, travel 1.0: fit drawn; test drawing now.
- Jam and mid-reopen: queued. Then the walker's own views through the room, then the gates.

What the pictures show (far door, round 19 against round 20)

- The bright line round the slab is gone at mid-close and shut.
- MEASURED, shut, fit, median L upper/middle/lower: round 20 24.3/36.2/40.4; S07 48.5/40.1/33.8; round 19 (preset film) 35.8/68.8/76.9.
- STATED: dark stone, faint panel, ringed disc and bands; fainter than S07's.
- Seen, not changed: at mid-close the gallery beyond the open half is far brighter than the room.

Limits: film 32,483 triangles, 35 draws (MEASURED, unchanged).

Round 19's shut in the pair is its preview picture, enlarged.

Disk (MEASURED): 351 MB free, 99 %. My one `git fetch` at 00:28 brought a 952 MB pack of other branches' pictures. Nothing deleted; I fetch no more.

Not reached: jam, mid-reopen, walk views, dist-check, `npm test`.
