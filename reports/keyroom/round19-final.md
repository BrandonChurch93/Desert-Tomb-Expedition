# final: key room round 19 (00:08 MT)

Branches (pushed, ls-remote equal)

- `agent/keyroom-look`: code `a8c229ad` on round 18's `c7cc5240` (untouched). Apart: door travel `7993344a`, wheels `8d1fc24d`, holder `a8c229ad`. This report's commit is in the mail.
- `agent/keyroom-integ-r19` `308ee842`: integration only, main's `e96b6fb3` caller and test.
- `agent/keyroom-look-proofs-r19`: pictures.

Gates, look branch (MEASURED): typecheck 0, clean build 0, dist-check PASS, `npm test` alone 555 of 555. Integration: typecheck 0, clean build 0, caller's and unit's tests 15 of 15. Film 32,483 triangles, 35 draws; walker clearance -0.073 m.

Gameplay film, both standing cameras, nothing set by hand: mid-close (travel 0.5167), ceiling jam (tick 15973, drop 0.175 m, travel 0.994), mid-reopen (0.5111). Far door's box, mid-close against mid-reopen: mean difference 0.14 (fit), 0.24 (test) of 255.

Slab (MEASURED): doors drawn against solids, worst 1.395 m before, 0.002 m with `setDoorDrop`. Ceiling underside equals layout at rest, 0.7 m, lowest legal, after jam and reset; drawn top 0.680 m above layout's (round 9 ruling).

Look (STATED): wheels dark oxidized green (a 11.7 to 7.4); holder dark iron, dark shaft; spikes and walls equal round 18.

Not reached

- 0.7 m and lowest legal are UNREACHABLE in gameplay (route jams at 4.67 s; no key or jam action in live play; `src/walk/`, `src/core/`, not mine). Root cause not fixed.
- Fully shut at film size (preview only).
- Far door relief: plain pale slab, unchanged; S07's is dark with faint relief. Wants a ruling.
- Holder's foot lighter than S07's, cause UNKNOWN.
