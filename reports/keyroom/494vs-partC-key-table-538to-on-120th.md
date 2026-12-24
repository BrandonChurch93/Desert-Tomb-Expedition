# Key Room: job 494vs part C, on the 120th

Second Key Room, Dec 23, 2026, 9:09 PM MST. Base: `origin/join/candidate-120-batch` @ `c914a4a8e6446a9b1a91101690ac0247178bd4f4`. Edits: none. Headset rows ran on a simulated headset (iwer 2.9.2), not a real Quest 3; real Quest 3 UNKNOWN. Figures MEASURED. One browser at a time, each row once (L139).

**Item 3**, live, the other hand holding the lit torch:

|way|taker|take tick|torch stays|result|
|controllers|left|622|main_hand, lit|PASS|
|controllers|right|622|other_hand, lit|PASS|
|tracked hands|left|1878|main_hand, lit|PASS|
|tracked hands|right|not reached|UNKNOWN|NOT RUN|
|desktop|E|5924–5925|other_hand, lit|PASS|

PASS rows: 6 reads each (desktop 5), no drop, key rides_at, set-backs 0, console clean. Headset rows SEEDED at [0, −63.5] after the camp set-up by hand; desktop cold from the camp by key presses the browser driver sent to live Chromium.

**Row not reached:** tracked hands, right. The browser closed 663 s in, on the walk to the key, before any take (`Target page, context or browser has been closed`). Not the 30 minute limit; cause UNKNOWN; no out-of-memory line in the kernel log; 7,142 MB available at its start. Not run again. It passed on the 118th.

**538to row** (desktop, cold from the camp), PASS. Before: main_hand pry bar, other_hand lit torch. E (5914–5915): bar and key → rides_at. E at the gears (6082–6085): bar → gear_recess. E pull (6265–6266): bar → main_hand. Torch other_hand, lit, in every 40 ms sample to tick 7189. Set-backs 0.

**Not run:** escape; Bridge; real Quest 3.

Main checkout is back on my work branch; nothing of mine runs.
