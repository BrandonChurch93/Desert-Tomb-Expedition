# Key room, round 18: S07 against ours (code head c7cc5240)

Each number: MEASURED (by code from the still or the scene), STATED (read or set by me), UNKNOWN. All below MEASURED unless marked.
S07 = `references/approved/Desert Tomb Expedition - SR1 07 Key Room - 2720x1530.png`. Ours = the film fit still, 2720x1530, the ruled doorway camera (p 0.307, -1.85, -65.683; look at -0.824, -1.85, -69.52; lens 71.06), unmarked. Round 17 = `keyroom_r17_fit.png`, round 18 = `keyroom_r18_fit.png` (sha256 `9c75d6d0bc8f714a93855556c12c98c3efe3d3a529db010c3ae805504f5ae221`).

Round 18 changed two things, in `src/world/keyroom/look.ts` only: the wheels' share of the fires and the back wall's share. Everything else is round 17's.

| item | S07 | round 17 | round 18 | reached |
|---|---|---|---|---|
| back wall L (`lab.py`'s box) | 48 | 58 | 49 | yes: 1 over |
| nearer wheel's own box, median L (`wheelface.py`) | 12.3 (both wheels' box) | 46.7 | 13.7 | yes: 1.4 over |
| niche box: near-black share | 41.0 % | 20.3 % | 39.2 % | nearer: 1.8 under |
| niche box: green share / L of the green | 3.0 % / 32.2 | 9.8 % / 49.4 | 9.1 % / 44.0 | no; the spikes hang before this box in our frame, so most of its green is the spikes', not the wheels' |
| right wall: L / fine contrast / joints share | 28.3 / 2.71 / 1.84 % | 29.9 / 2.83 / 2.61 % | 29.9 / 2.83 / 2.61 % | kept, the same |
| right wall L / hue / C | 28 / 58 / 26 | 30 / 61 / 26 | 30 / 61 / 26 | kept |
| floor far right L | 17.8 | 22.3 | 22.3 | kept |
| floor row L | 33.6, 39.3, 33.8, 38.8, 17.8 | 24.0, 29.3, 40.5, 39.2, 22.3 | 24.0, 28.9, 40.4, 39.2, 22.3 | kept (0.4 and 0.1 lower) |
| middle row L | 22.0, 29.1, 46.2, 48.4, 46.4 | 21.7, 32.6, 43.3, 34.7, 57.2 | 21.7, 27.5, 39.7, 33.8, 57.2 | second nearer; centre 3.6 worse |
| top row L | 8.1, 30.6, 19.8, 33.9, 35.0 | 12.3, 26.4, 30.1, 26.0, 26.5 | 12.3, 26.4, 30.1, 26.0, 26.5 | the same |
| Delta-E, 15 patches, fit | 0 | 8.62 | 8.71 | no: 0.09 worse (the centre patch) |
| Delta-E, 15 patches, the kit's test view | 0 | 12.99 | 13.45 | no: 0.46 worse |
| near-black (L under 8) | 11.77 % | 12.97 % | 13.69 % | no: 0.72 worse |
| whole frame L mean | 32.2 | 31.1 | 30.4 | no: 0.7 darker |
| spikes: lit half / shadow half L | 59.1 / 15.8 | 51.0 / 19.8 | 51.0 / 19.8 | the same |
| under the slab: L / near-black | 24.2 / 16.1 % | 21.0 / 24.6 % | 21.0 / 24.6 % | the same |
| film triangles / draws | limits 35,000 / 35 | 32,483 / 35 | 32,483 / 35 | within |
| walker's least clearance | at least -0.073 m | -0.073 | -0.073 | kept |
| `npm run walk` | | 43 PASS | 43 PASS, exit 0 | |

Said plainly: the wheels and the back wall are nearer S07; the frame as a whole is a little darker for it (Delta-E 0.09 worse, near-black 0.72 worse). The right wall and the floor's far right are untouched to the last digit.

## What was done

1. Wheels. Cause MEASURED: the recess's share of the two fires on the bronze (`bronzeRecessShare`) faded out from 0.14 m inside the recess to 0.02 m outside it; the nearer wheel (0.86 m across, turned 0.33 rad, its near rim at the recess's mouth) stood in the fade and drew gold. The fade now runs from 0.05 to 0.2 m outside the mouth (the slab's spikes begin 0.5 m out) and the share is 0.55 (0.6). Tried on the way, the nearer wheel's box, median L: share 0.5: 7 (the fade 0.07 m further in); 0.55: 13.9; 0.6: 24 (both at preview size). The wheels' light falls steeply under 0.6 (the two fires' share is taken from what the engine's lights give, and is cut at nothing); why so steeply: UNKNOWN.
2. Back wall: `backWallShare` 0.47 (0.8), left of the tall recess only. Tried 0.55: L 52.
3. Both are named approximations of shade in `look.ts`. No light is added, no fill light; nothing glows but fire.

## Not reached

- The wheels' colour: ours draw brown-bronze with green in the crust; S07's are greener. Not touched this round (the lead's word was overbright).
- The centre of the frame (the door's recess and the haze before it) is whitish and 6.5 L under S07; the right-mid patch 14.6 under. Not touched.
- Slab pictures between 0.7 m of drop and the floor: no engine view draws them; by code only (`reports/keyroom/round18-slab-travel.txt`).
- `npm test` on the code head: exit 1, 554 of 555; the one is `tools/still-fresh.test.mjs`, untouched, 1 pixel. Not re-run alone on this head; alone on round 17's head it passed (21:26 to 21:31).
