# Key Room: job 494vh items 2–4, ruling 538to, 118th

Base: origin/join/candidate-118-batch @ ffd6921e25d73640d33ad87d0e2237a92d51b023. Edits: one new test file in src/world/keyroom/. Headset rows ran on a simulated headset (iwer), not a real Quest 3; real Quest 3 UNKNOWN. Figures MEASURED unless marked.

**Item 2.** Not done: condition not met (lead, 9:17 AM). No guarded line changed.

**Item 3**, live, the other hand holding the lit torch:

|way|taker|take tick|torch stays|
|controllers|left|622|main_hand, lit|
|controllers|right|622|other_hand, lit|
|tracked hands|left|1878|main_hand, lit|
|tracked hands|right|1878|other_hand, lit|
|desktop|E|5920–5921|other_hand, lit|

All PASS: 6 reads each (desktop 5), no drop, key rides_at, set-backs 0, console clean. Headset rows SEEDED at [0, −63.5]; desktop walked from the camp by key presses the browser driver sent to live Chromium.

**538to row** (desktop, same key presses), PASS. Before: main_hand pry bar, other_hand lit torch. E (5913–5914): bar and key → rides_at. E at the gears (6094–6099): bar rides_at → gear_recess. E pull (6280–6281): bar → main_hand. Torch other_hand, lit, in every 40 ms sample to tick 7217. No desktop key draws a riding thing (READ).

**Item 4.** Candidate agent/keyroom-take-key-538tl-494vh @ c5cfd2b4dde593667f7a3b0015335f253675ebaa: takeKeyHand538tl.test.ts, 8 tests; plain 117th: 4 fail. Gate (src/walk, Hands test, src/world/keyroom): 73 files, 561 tests pass.

**Findings.**
1. Unit only: desktop, torch in main_hand: the pull (src/walk/live-step.ts:1237, hand 'main') moves the torch to other_hand. Not reachable by desktop keys (READ).
2. E at the pedestal, 2.40 m, jams the gears (reach 3.5 m, live-step.ts:1229).

**Not run:** escape; Bridge; real Quest 3. No cloud GPU used.
