# Hall of Pillars: can the desktop walker cross the far doorway?

The proposed mirror interaction opened the door in an isolated input-and-collision test. From the same starting point, the same forward input moved the walker **0.000 m with the door closed and 1.712 m with it open**. The second run ended on the near bridge ledge, not across the bridge. The change is saved for a browser playtest; it is not installed or deployed.

## What ran

The [ordinary desktop playtest](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/a32b4e4ee8034cfed6b1a31bf7ca38be887ab9cf/tools/reports/desktop-route/DESKTOP-ROUTE-ATTEMPT.md) supplied the starting obstruction. The trial uses the production desktop input handlers, simulation, mirror pivots, door leaves and collision boxes. It creates a real blockout scene but does not start the renderer or the WebXR SDK.

| MEASURED · same recorded approach and forward input | Closed | Open |
| --- | ---: | ---: |
| Forward simulation ticks | 79 | 79 |
| Displacement along the approach | 0.000 m | 1.712 m |
| Result | Stopped inside the Hall | Reached the near bridge ledge at z = −54.512 m |

The test places the walker beside each mirror and supplies its carried equipment. Alternating the E key and a click turns the four mirrors in order; an out-of-reach press, out-of-order clicks and key autorepeat do not advance the puzzle. The beam reaches the seal only on the fourth turn. The actual leaves move apart; their collision boxes remain active before the opening threshold and clear after it. Forward movement through the open door uses the simulation, not an assigned end position. No setback occurred.

## Verification

- **Input and collision:** Vitest 3.2.4, one test passed, exit 0, 9.09 s total. World setup took 5,141 ms; inputs and assertions took 50 ms; disposal took 1 ms. Separating fixture setup from the timed interaction allowed the test to finish. These timings do not establish why the earlier run was slow. [Retained test output](vitest-output.txt).
- **Project compilation (reported by the worker):** A full-project `npm run typecheck` (`tsc --noEmit`) used fetched main `6cceb20b4225233c478010f1bf564ff58eaa2435` plus the exact two-file trial. The worker reported exit 0 in 6.914 s, no diagnostics, and both files in the compiler's input list. The result was retained, not a separate console transcript; the run was not repeated or reconstructed. No unmodified-main comparison was run. The earlier local exit 137 is not counted as a pass.
- **Patch:** [Exact two-file trial](hall-door-trial.patch), checked with `git apply --cached --check --whitespace=error-all` against the fetched revision. The check did not modify gameplay on main. The source change is based on the [mirror interaction trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/89cb599c9e7f43af9447560ecf50a4b2c789202a).

| Original | SHA-256 |
| --- | --- |
| Patch | `efddd95f94c8be29910bb965649e6941777c36495761e09126556a0721e2b0f6` |
| Candidate live-step.ts | `834e4ab69d94820dffbec317aa52c915fa4829fe6afef17c762b677999428fee` |
| Final timed test | `a167804c7367be1b460283049c65ffaee859def47347bf9c886fffa31b3ae082` |
| Vitest transcript | `875c8b0b4e628634abc0313440a81671f42c1f8f26052e70235ae2517eeb028d` |

## What remains unproved

No player walked from mirror to mirror in this test. The Hall's oil stayed unlit, the ramp brazier and pressure stone were inactive, and the bridge chain was not pulled. The test does not establish that a player can discover the interactions, reach all four mirrors, cross the live doorway, recover the mask, or return to camp. It says nothing about a physical headset or visual quality.

Next, put this exact patch in a local browser trial. Walk to each mirror with ordinary desktop controls, cross the threshold without repositioning, and record where the player ends. Check the oil and ramp interactions separately, rather than treating an open door as proof they work.
