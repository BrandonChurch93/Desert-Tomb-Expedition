# Key room look, round 22, checkpoint 4 (04:29 MT, Dec 6)

All MEASURED, 128x72 `gallery.look`, film tier.

**Patched order under concurrent load**: patch `4ee1d73d` (with the uncommitted reader) inside the whole suite: 611 of 611; fresh, second still, after clay, camp and king5 all `6fca6cff`. One run.

**Second state located, not patched**: with the patch, bay 1's eleven files held back 6 s give `e8c65b6b`: the one pixel x 91 y 21 (`arch_pillar`), steady. The architecture's 55 files held back: `6fca6cff`. Between those two engines the see-through things are drawn in the same turn; the solid things' material numbers (order of making) differ, the architecture's own parts among them. The line that turns this into a pixel is UNKNOWN. It lies outside the ordering you allowed; I leave it.

**Wall controls** (trial `3d2a114a`, quiet, unpatched):
- wall shader on: `2a03af13` (9 pixels from baseline, on `king7`, `king_left1`, `king6`);
- the wall's own shader off, the rest of the trial kept: `6fca6cff`;
- whole trial off: `6fca6cff`.
So the 9 pixels are the wall's stone seen in the kings' mirrors: an actual material difference, repeatable (five equal frames in trial suite run 1). The trial's 35-pixel failure was the kings' order.

**Branches** (ls-remote equal): patch `agent/keyroom-gallery-mirror-order-r22` `4ee1d73d…`; reader `agent/keyroom-diag-r22` `55c7b942…` (never merged).

**Running**: the return, standing in the doorway, trial unchanged: without, then with the carried light; two stills, 2720x1530, one at a time.

**Not reached**: the second state's line; gates and costs on the patch.
