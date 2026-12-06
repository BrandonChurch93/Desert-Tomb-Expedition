# check-in 2, canyon R6 (written 10:14 MT; received 09:46 MT; limit 11:46 MT)

Not final. About 330 words.

## correction to check-in 1 (my mistake)

Check-in 1 measured the blockout mesh `front_loose_rocks`. The live page shows that mesh only for about its first 12 s; after that the walker sees the finished mesh `front_loose_rocks_hero`. Check-in 1's numbers (drawn 1.92 m², air 0.10 middle and 0.32 largest, rock 6 0.18 and 0.30, lane 0.90–1.08 m by the drawn rocks) describe the blockout rocks only. The numbers below replace them.

## finished rocks against the collision boxes (MEASURED; build `57d1f4d48d94`, rough tier)

- Each drawn rock is centred on its box within 0.01 m (rock 6: 0.03 m in z).
- Boxes 3.59 m²; drawn rock in the walker's band 2.56 m²; drawn outside every box 0.026 m²; box with nothing drawn 1.06 m² (the boxes' corners; the rocks are rounded).
- Standing against a box, air between the body and the nearest drawn rock: median 0.04 m, mean 0.05 m, largest 0.28 m (at corners); 10 % of such places have more than 0.15 m. Deepest the body can enter a drawn rock: 0.06 m.
- Rock 6: air −0.04 smallest, 0.10 median, 0.25 largest; its drawn shape reaches 0.12 m past its box in z, where it joins rock 8's piece.
- Lane left to the walker's centre across the slot at z 10.8–11.0: 0.68 m by the boxes (x −0.20 to 0.48), 0.66–0.84 m by the drawn rocks. The route's middle, x 0, is 0.20 m from rock 6's box.

## keyboard lanes

- MEASURED, one lane so far: W held from (−0.99, 12.60) facing the court, walking: the walker stopped dead at (−1.00, 11.92), 0.20 m from rock 8's box (0.18 m tall).
- Running now (third writing): ten lanes in and out on my branch's build, three of them also running; a short set on older main after it.

## art (kept separate; not reached)

Inward view, S02 beside round 4 and the candidate, has been looked at once; the return view is being drawn again in the page's first capture state, since my R5 return pictures were drawn in `front.test`'s light. Nothing judged yet.

## what went worse, plainly

Two lane runs were thrown away, about 20 minutes: the first faced the wrong way; the second asked for turns finer than one mouse step and for starts finer than one key tick, and crawled. Both kept under `out/work/canyon_r6/keep/`. No fix made; no code changed.

## evidence, `agent/front-quality-r1-proof` at `3a9e14a2`, `proof/canyon_r6/`

| path | bytes | sha256 |
|---|---|---|
| `measures/footprint_rc_finished.txt` | 1975 | `17a30097776ae24d10a3cc7c6bed783218b142ed89ce9740b9c7e3ec2f17f953` |
| `measures/walker_zone_rc_finished.txt` | 1809 | `2b31fbd702dd6aa856bbb50417f0301dfe41c821f8c9e6ba01bf3c56e0449a07` |
| `records/scan_rc_finished.json` | 514196 | `c6e3d62a181161981378e4fc88b9af3c0462640030f6e2dd518cc6ed5cc639d0` |
| `records/lanes_rc_one_lane_second_try.json` | 1479 | `ffcd74449eb64e197bc672d82ff5fbf224b9c656dcbf00d4a8fc3d3d9d413782` |
