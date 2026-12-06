# Key room look, round 26, checkpoint 1

Clock 10:02 MT. S07 and `04-LOOK.md` hashes equal. Nothing installed.

Branches pushed: work `agent/keyroom-integ-r26-live` 70d533e14215fb942df4745a0b604e59d4d06e24 (round 25 work plus main 9cb5c2e9), reader `agent/keyroom-diag-r26` 3fbf1c8cf416f25ba7d589291118e2f28c26b7df. No source change this round so far.

Starting state, disclosed: the shipped live page (`?mode=live`, rough tier, 1360x765), served from source by the project's own dev server so its engine can be reached. The engine's own escape take is set at one snapshot (z -75.895, x -0.068, yaw -3.130, MEASURED); the engine pins the inventory there (torch lit in the other hand, mask in the main hand). The clock is then given back and real key and mouse events drive the shipped loop. No camp-to-burial run of mine.

MEASURED in that live state:
- hand mesh: not shown
- torch mesh: not shown
- hands' flame light: strength 0, hidden
- stand-in carried light: never made
So live play draws no carried light and no hands. Round 25's frames used the canned mount (flame light on, hands shown), so its numbers do not describe live play.

Live speed here (software drawing): 0.40 to 0.72 frames a second at the camp; the clock gives at most 4 ticks a frame, so play runs in slow motion. Native speed: not reachable on this machine.

The dev server's start-up scan named two page files under `planning/` by itself; I opened none.

Not reached yet: the doorway run (running now), pairs, clip, gates.
