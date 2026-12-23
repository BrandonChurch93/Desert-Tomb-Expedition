# 494vs part A: gears jam distance, three ways (118th ffd6921e)

Measure only; no code change. Distance: walker to the jam point [-1.9, -68.8] on the floor plan. Every row MEASURED. Simulated headset (iwer), not a real Quest 3; real Quest 3 UNKNOWN. Desktop keys: driver-sent to live Chromium, not a person's fingers.

|way|what fires it|jam|no jam|
|desktop, live, cold from camp|E key|3.42 m (tick 6526, 480 after the key); 2.40 pedestal (494vh); 2.04 (tick 6159-6164); 0.0 (494vh)|4.05 (E lit a wall torch instead); 3.61|
|controllers, live, seeded|trigger of the EMPTY hand, bar on the belt|3.45 m (tick 849, 228 after the key)|4.05 and 3.65 (trigger, squeeze)|
|controllers, live, seeded|touch: bar in the closed hand, no press|1.05 m, hand 0.42 m from the small gear (tick 945)|1.55, 1.96, 2.95|
|unit, the game's own step, all three ways|E; trigger; squeeze; pinch|each 0.5 m step from 0.5 to 3.0; 3.49|3.50; 4.0|

Headset answer: yes. One press of an empty hand anywhere under 3.5 m moves the bar from the belt into the gears; no hand or bar is brought to the recess. Live with controllers: out by Door 4 at tick 1265, bar never held after camp. Tracked hands: unit only.

Fault for ruling: `src/walk/live-step.ts:1229` has no `!by`; line 1235 (the pull) has it. Touch limits, lines 2052-2058: 0.86 m large gear, 0.71 m small.

4.0 m: entry corner only.

Not reached live yet (runs queued): tracked hands, squeeze alone, desktop steps 0.5 to 3.0.
