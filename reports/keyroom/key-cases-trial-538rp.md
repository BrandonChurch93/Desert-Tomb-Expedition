# Key cases on the trial merge (538rp)

Key Room (king2), Dec 22, 7:30 PM MT. Local trial merge d8d28550 (95th 37e35fdc + 494rx 9cc06038, which carries 494rm), never pushed. Tracked hands only, emulator iwer 2.9.2. All figures MEASURED. Real Quest 3: UNKNOWN. No source edited.

|Case|Result|Measured|Test|
|---|---|---|---|
|a Key Room floor|PASS|lies under the hand; "Pick up the key." at 3.5 s; pinched back|hand-play-areas456:549|
|a Gallery|FAIL|my tool's pinch took the pry bar (0.09 m), not the key (0.13 m); owed on the 97th|none|
|a Bridge deck|PASS|lies on the deck; pinched back|out-of-reach:118|
|a shut slab|PASS|satchel again after 8.0 s|out-of-reach:160|
|a shaft|PASS|satchel again after 8.0 s|out-of-reach:100|
|a floor at set-back|PASS|key on pedestal, room reset|none|
|b no jam|PASS|set-back 20.00 s after key, twice|areas456:467|
|b slow, hands 0.5 m/s|PASS|jam 4.20 s after key (walker 0.24 m/s); margin 15.80 s|none|
|b quick, 2.4 m/s|PASS|jam 1.93 s (walker 0.60 m/s); margin 18.07 s|none|
|b hand opened|PASS|bar to belt|hands-followup-538rj:48|
|c to Gallery|PASS|area 7|none|
|c back|PASS|area 6|none|
|c hold spot|PASS|z -69.600; 48 ticks, 3.20 s|door4-hold-position:100|

Margin: 20.00 s less key-to-jam seconds. The key always came back: satchel or pedestal. Nothing stopped the game; sarcophagus lock not reached. Set by the test: walker at [0, -63.5], bridge level, scorpion files held. Vitest, 7 files: 93 of 93. Logs play11, play12: agent/keyroom-play-proofs-r34 @ 209e16ba. Next: the 97th, three modes.
