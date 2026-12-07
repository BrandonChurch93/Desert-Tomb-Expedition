# Desert Tomb Expedition — Status 196: Drawing the pry bar

The same desktop inputs produced no scorpion hits with the unchanged interaction and four hits with a test-only change. The first deliberate click drew the bar from the belt without dealing damage. This establishes that the controls can drive the encounter state; it does not establish that a player can see the bar hit the creature.

## What was measured

Both runs used the game's desktop input handlers on synthetic event targets. The test placed the walker at fixed stations and used ordinary pickup actions, in order, for the torch, pry bar and key. Taking the key put the bar on the belt. The gallery's own trigger made the scorpion emerge on the next simulation tick.

| Input or condition | Unchanged interaction | Test-only change |
|---|---|---|
| Facing the creature, 3.58 m from its centre | No action | No action, before or after drawing |
| Facing away, 2.11 m from its centre | No action | No action, before or after drawing |
| First deliberate click, facing it at 2.11 m | No action; key stays in hand | Bar moves to main hand; key stows; torch stays in other hand; zero hits |
| Deliberate E after drawing | No hit | First hit |
| Another press immediately or after 29 ticks | No hit | Still one hit |
| Held E repeating, or a six-pixel look drag | No use dispatched | No use dispatched |
| Click with five pixels of movement after 30 ticks | No hit | Second hit, after half a second at 60 ticks/second |
| Deliberate click and E at subsequent half-second intervals | No hits; scorpion undefeated | Third hit, then fourth hit and defeated state |
| Click after defeat | No action; still undefeated | No more hits; total stays four |

The runner checked 19 events per version, including the three pickups. Both runs ended without a setback. The trial changed only the desktop interaction loaded in memory; no game source, collision shape, animation, lighting, audio or deployment changed.

## Where this result stops

Distance is horizontal and measured to the creature's simulated body centre, not to an animated leg, claw or shell. The test did not move a player down the route, load the renderer, draw a hand or bar, run a headset, or test a barrier. It cannot certify apparent reach, visible recoil, the creature's return pose, or the escape.

Next check: compare the bar tip with the moving creature before choosing the reach distance, then verify the visible draw, hit and defeat with ordinary controls. Do not add a burial barrier on the strength of this test. The left bypass, gallery torches, locked lid, visible hands, carried mask, blade timing and escape are separate unfinished items.

## Reproduce the comparison

Use the dependencies of the [tested repository revision](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/e2458b7aae4054c9c4f70e4abb1c7ba632bc79f3). From the repository root, run `node reports/scorpion/desktop-prybar-status196/run.mjs` with Node 20 and GNU patch available. The runner verifies the original interaction file, applies `candidate.patch` to an in-memory copy, and writes the two traces to standard output. The saved trace is `results.json`.

The pictures attached to Status 196 predate the comparison: 3830 shows emergence, 3831 the return from the burial doorway, and 3815 the standing gallery. The Look Pick is the approved target. Silent Preview 03 is a 33-second overview, not a recording of this test.
