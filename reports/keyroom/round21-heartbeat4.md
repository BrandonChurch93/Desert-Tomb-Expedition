# Key room look, round 21, heartbeat 4 (02:44 MT, Dec 6)

**Branches (pushed, ls-remote equal)**
- Baseline: `agent/keyroom-look` code `8a8b75cd62b307a0da5f62acf77792a8be7728b3`; `agent/keyroom-integ-r21` = `fd455a75dd852c4fbf672a28aac89ef8d637a163`
- Trial: `agent/keyroom-jamb-trial-r21` = `61f15ec387e64fc5a2a2f8482488bf16dffd659e`; `agent/keyroom-integ-r21-jamb` = `3d2a114a9d571bcf732e236c88f1fb11fded1805`
- `agent/keyroom-look-proofs-r21` = `b12af67223ab4b4383307a66bb4c70f48260c0d0`

**New on the proof branch (all 2720x1530 stills; trios 4080x765, unmarked)**
- `trial-3d2a114a/`: 16 stills (return pair 0.67 m before the doorway added)
- `baseline-fd455a75/`: shut, mid-open, open, leaving, at the door; wall torches and carried torch. Leaving and at the door are the unsatisfactory views (white reveal).
- `trios-s07-baseline-trial/`: the same ten, S07 / baseline / trial

**Baseline against trial, same pose and eye, full size (MEASURED over the whole frame, no area chosen by eye)**
- Shut: pictures differ (L by 5 or more) on 0.13 % of the frame (the white line over the door's head: L 83.4 to 37.4)
- Mid-open, open: 0.00 % (the trial changes nothing there)
- Leaving: 5.67 %, there L 85.3 to 33.9; carried torch 87.6 to 44.2. L 80 or more: 5.29 to 0.01 % of the frame
- At the door: 9.49 %, there L 85.3 to 30.2; carried torch 8.52 %, 91.1 to 60.3. L 80 or more: 9.13 to 0.02 %, carried torch 8.78 to 0.35 %

**Running now**: baseline through the doorway, then its two return pairs (to about 02:57); then gates on the trial's integration branch, `npm test` by itself.

**Not reached**: baseline through and return stills, their trios, gates.
