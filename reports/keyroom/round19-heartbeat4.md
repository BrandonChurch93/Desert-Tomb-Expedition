# Key room round 19, heartbeat 4 (23:54 MT)

Branches

- `agent/keyroom-look`: code `a8c229ad`, unchanged since heartbeat 3.
- `agent/keyroom-integ-r19` at `308ee842`: integration only (main's `e96b6fb3` caller and its test on the look branch).

Gameplay film, 2720x1530, integration build, autopilot's own walk, both standing cameras, nothing set by hand (MEASURED from the run's state)

- Mid-close: tick 15723, door travel 0.5167, ceiling drop 0.019 m. Fit and test done. The far slab hangs half down; the passage shows under it.
- Actual ceiling jam: tick 15973 (4.67 s after the key), ceiling drop 0.175 m, door travel 0.994 (about 13 mm short of shut). Fit and test done. Spikes come into the top of both views; the far door reads shut.
- Matched mid-reopen: tick 16060, door travel 0.5111, ceiling held at 0.175 m. Rendering now.
- Fully shut (tick 15752) is not filmed at film size; the preview of heartbeat 1 stands.

UNREACHABLE in gameplay, labelled and not posed as gameplay: slab 0.7 m down and the lowest legal state. The route jams at 4.67 s; live play has no key or jam action (`src/walk/`, `src/core/`, outside my folder, not changed).

Evaluation (STATED)

- Spikes: equal to round 18 (not touched by the wheel change); paler green than S07's.
- Far door in gameplay: a plain slab under dust with a thin bright outline; S07's is dark with faint relief. Not changed.

Not reached: mid-reopen stills, the caller's test on the integration branch, dist-check, `npm test`.
