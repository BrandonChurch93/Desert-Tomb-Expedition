Round 32 heartbeat 1, King 1, clock read 08:09:58 MT

Nothing installed; no global bake; unit stand-in. Branch agent/king1-round32.

MEASURED
- Installed king (round 25) against trial H3e, fists' seen area in the walk still (1360x765): chest fist 701 to 395 px, far fist 703 to 360. Pass frame 0: 1397 to 710, 1631 to 893. H3e's fists are much smaller.
- Tool pipeline/kings/king1/fistgaps_king1.py finds each gap between H3e's finger pieces and lowers only the occlusion channel there, inside the fists' four map squares. Three strengths (T1, Ta, Tb): 35028, 40044, 42515 texels changed, 0 outside the squares, 0 raised, other channels equal.
- Walk stills of all three against untreated H3e: wrists changed 0.0 L*, rest of frame 0 pixels over 3 L*. Chest fist pixels over 8 L* darker: 23.8, 37.9, 44.8 %.
- Tb FAILS on the far fist: pixels under L* 25 rise from 3.2 to 24.8 %. Kept.
- left_1 unchanged: 0.94, 1.75, 0.32, 0.68, 0.33, 2.6, 0.6, 0.02, 0.02, 0 (exposure to paintContrast).
- Free 832 MB, reserve 600. Room came from the npm download cache (294571219 bytes, re-fetch checked). One pass took 43 MB against 42 counted.

STATED
- Ta is my pick: gaps read darker when enlarged; at native size the change is small. T1 too weak.

UNKNOWN
- H3e passing views (clay drawing; gold, treated gold, treated clay queued). Live fps.

Proof: agent/king1-proofs-round32 = e17518c4755c3cc661326b098d0de161aaf4ded9, proofs/king1/round32/k1_r32_walk_gold_C_H3e_H3eTa.png, sha256 53b15f35569b2c0fbdd09f0ab3d39fb3b620f12e04e62ce8cdab4fd5fda63a89 (installed | H3e | H3e Ta).
