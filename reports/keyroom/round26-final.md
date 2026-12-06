# Key Room round 26: final

No source change. Work agent/keyroom-integ-r26-live 70d533e14215fb942df4745a0b604e59d4d06e24. Proofs agent/keyroom-look-proofs-r26 c22dbd49e58c343b1509be93b4f66c7ac4dad013. S07, kit/04-LOOK.md unchanged.

Starting state: shipped live page, rough tier, 1360x765, dev server. Engine take escape.walk at tick 19258, z -75.895, torch lit in inventory. No camp-to-burial run. Unit update run 31 times first: unnudged, the posts' material was absent for frames 0 to 6.

MEASURED (real W, S, mouse drag), live frame against same-instant redraw with posts' flag off:
- Forward: 2.987 to 16.221 %; clipped pixels 2069-5465, to 0.
- Back: 4.008, 10.925 %; 335 to 0.
- Free look right, left: 6.201-10.345 %; up to 8747, to 0.
- +x post L 82.6-85.7 to 49.6-56.3; close, 36.5-38.6.

Hands, one stand: live play shows no hand mesh, no torch mesh, flame light 0; the main-hand item hangs with no hand. Canned mount: meshes shown, light 17.6. Posts L: light +1.9/+1.3, mesh +0.3/+0.8, same state later +1.1: no change there. Correction: checkpoint 4 named flicker as cause; UNKNOWN.

Verdict: R25's reversible treatment holds moving. No further fix proposed. Kept unflattering: rough-tier posts are crude faceted blocks.

Gates: typecheck 0, clean build 0, dist-check PASS. npm test alone, twice: run 1, 653 of 654 (fresh-capture test timed out at 300 s; limit not raised); run 2, 654 of 654, that test 284.8 s.

Not reached: native speed (8 s a frame); walking with free look together; a moving original pass; hands stand near z -72.6; which live call runs the unit update.
