# Key room look, round 24, checkpoint 3

Clock 07:22 MT. Limit 08:30 MT.

Branches (pushed, ls-remote equal): jamb `agent/keyroom-integ-r24-jamb` 15c7861e; trial `agent/keyroom-integ-r24-posts` 0ade49b5; proofs `agent/keyroom-look-proofs-r24` 3476bba8 (`trial/`, `jamb/forward/`, `trial/against-jamb.txt`).

Trial, a comparison, NOT installed: the renderer's two key-room wall torches carry main's plain strength; the key room's own materials add the lift back themselves. Edits only in `src/world/keyroom/look.ts` and `index.ts`. No light added; stone, trap, exposure fixed.

MEASURED, 1360x765 preview, return approach, posts' lightness (post at -x / post at +x): main 70.5 / 57.6; jamb 77.5 / 85.7; trial 70.8 / 57.6.

Trial against jamb, pixels moved over 4 of 255 (MEASURED):
- forward, no hands: rest 2.44 %, leave 0.41 %, at door 9.36 % (the gallery seen through the doorway).
- forward, hands: rest 8.00 %, leave 7.56 %, at door 16.98 %.
- return: approach 23.06 %, threshold 14.06 %, look back 21.10 %.

Unsuccessful part: inside the room the walker's hand and tool darken (leave: moved pixels L 40.2 to 17.1), plain to the eye. They are not my unit's and take the renderer's light, as on main. Whether they equal main's: UNKNOWN, not drawn.

The post at -x stays near 70.8: the camp's sun share lies outside my folder.

Checks: typecheck 0 on both; key room unit tests 9 of 9 on the trial. Clean build, dist-check, `npm test`: not yet run on either.

Not reached yet: jamb's isolated set (drawing now), naming by ray what moved, gates.
