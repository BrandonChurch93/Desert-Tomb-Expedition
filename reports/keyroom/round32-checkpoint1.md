# Round 32 checkpoint 1: the far door from walking height

No source change. R31 candidate `ecfab669` and its proofs untouched. Text evidence: `agent/keyroom-look-proofs-r32` `290da8e1de0a7e0abd93236d2b16e3aa67013932`, `proof/keyroom/round32/summary.txt`, `probe-door.txt`.

A code measurement, not a picture (real handlers in node, 0 draws; eye 1.65 m; light arriving = intensity x falloff x facing; no shadow maps are drawn):
- Inward the walk holds the torch lit in a hand; the engine draws no flame light. Returning, the holder flame burns 40.30 m from the far door, range 16 m: its share there is 0.
- The door is lit by the key room's own wall torches (141.27 and 72.89, range 7.5 m): door side +x 24.6, side -x 5.2, head 12.6, sill 18.7.
- Deliberately carried (hands mount): the hand passes 0.3 m from the door faces; side -x 5.2 to 20.8 at the stop, to 62.0 in the turn (tick 16552).
- Set in `holder_keyroom` (session hand control's call): adds at most 0.6 at the door.
- Gallery floor beyond: 10.7 at 1 m, 4.8 at 2.5 m, 2.5 at 10 m (camp sun and sky, unshadowed underground); the torch adds under 6.1 within 2.5 m, 0 at 10 m.
- Inward, the walk's camera frames door side +x only, on the leg from the gears (ticks 16288 to 16540); after the turn (16552) only the gallery ahead.

Existing pictures (R24, R26) compared next. No new picture. This machine is unchanged since the 14:27 capture timeout; 454 MB free.
