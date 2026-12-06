# Key room look, round 21, heartbeat 5 (03:03 MT, Dec 6)

**Branches (pushed, ls-remote equal)**
- Baseline: `agent/keyroom-look` code `8a8b75cd62b307a0da5f62acf77792a8be7728b3`; `agent/keyroom-integ-r21` = `fd455a75dd852c4fbf672a28aac89ef8d637a163`
- Trial: `agent/keyroom-jamb-trial-r21` = `61f15ec387e64fc5a2a2f8482488bf16dffd659e`; `agent/keyroom-integ-r21-jamb` = `3d2a114a9d571bcf732e236c88f1fb11fded1805`
- `agent/keyroom-look-proofs-r21` = `9d1a33ea4178c7c052841bb27db481dd15508a96`

**Pictures complete for what was kept**: 16 baseline stills, 16 trial stills, 16 unmarked trios S07 / baseline / trial (2720x1530; trios 4080x765): shut, mid-open, open, leaving, at the door, through, return 1.8 m and 0.67 m before the doorway; wall torches and carried torch.

**New numbers, return pass (MEASURED, whole frame, baseline to trial)**
- 1.8 m before: pictures differ on 4.10 % of the frame (the two reveals and the head only, by column and row count), there L 70.9 to 40.2
- 0.67 m before: 16.28 %, L 84.1 to 38.6; carried torch 13.47 %, L 94.4 to 76.4 (the carried torch at arm's length; not mine)
- Through, outbound: 0.00 % (no reveal in frame)

**Gates on the trial's integration branch `3d2a114a`**
- Typecheck 0, clean build 0, dist-check 0; film 32,483 triangles / 35 draws, clearance -0.073 m (MEASURED, unchanged)
- `npm test` by itself: 607 of 608. FAILED: `tools/still-fresh.test.mjs`, one pixel of `gallery.look` (128x72) differs between a fresh and a reused engine.
- The same test alone on the baseline integration `fd455a75`: passes.
- Running now: the same test alone on the trial again.

**Not reached**: the cause of that pixel; in-doorway return pair at full size.
