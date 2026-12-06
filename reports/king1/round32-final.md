Round 32 final, King 1, clock read 09:08:51 MT

Nothing installed; no global bake; unit stand-in. left_1 unchanged: 0.94, 1.75, 0.32, 0.68, 0.33, 2.6, 0.6, 0.02, 0.02, 0.

MEASURED
- H3e's fists show about half the installed ones' area (walk, chest 701 to 395 px); chest fist 11 to 16 L* lighter.
- Treatment (fistgaps_king1.py) lowers only occlusion in the fists' own four map squares, by each gap's width; elsewhere 0 texels, at most 2 pixels over 3 L*.
- Tc (stronger) has every view: walk, front, whole take, gold and clay. Td (gentler) is my fit: walk gold and clay, front, take frames 06 to 17 only.
- Walk, chest fist line measure: untreated 0.166, Td 0.299, Tc 0.396.
- FAILURES. Far fist gains nothing: line falls (Td 0.129 to 0.084); Tc darkens it (15.6 % under L* 25; Td 6.0 %). In passing the chest line falls (0.536 to Td 0.382, Tc 0.333). Tb blackens the far fist; Ta, T1 darken block seams. Td's whole take refused for room (640 MB free, reserve 600).
- Gates exit 0, 0, 0 (typecheck, dist-check, still-fresh). Free 620 MB.

STATED
- At the front still both read as lines on pale flat fists, Td nearer T-D's soft creases; neither gives T-D's rounded fingers. At walking size the gain is small.

UNKNOWN
- Live fps. Installed king's clay pass (not drawn).

Proof: agent/king1-proofs-round32 = 0b2d877c312a78c69911697e0bc4cae92482f438 (proofs/king1/round32/, 13 files). Checksums: reports/king1/round32-details.md, sha256 52e476a3317badfe0bd4d33f61df3d9d75736d2f932256fb87e93a28c6bb56f9.
