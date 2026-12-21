# Candidate: the Blade Bridge dust motes as a made card and a baked map (Ruling 538mi item 5)

King 1's builder, Dec 21, 2026 (Mountain Time). Branch `candidate/bridge-dust-motes-538mi`, on the trough flames candidate `b039f5ac` (494mk), which stands on the re-stacked stack `342ba107` (494lo). It also holds King 7's Entry Ramp motes candidate `candidate/ramp-dust-motes-538mi-494kn @ 1e027e38`, merged in without conflict, because it reads the card with King 7's reader. King 7's candidate had no merge code when this was cut: this one must be joined after it, or with it.

## What was there

`bridge_dust_motes` (unit "bridge", area 5) had no part row. One mote was a card made in code (`createSoftMoteGeometry(0.0062)`, a `THREE.PlaneGeometry`) and its round falloff was worked out in the bridge's own mote shader. It is drawn only while a fire bowl is lit, and then it was 1 flagged mesh drawn (MEASURED in report r61: named from the staged eye with the fires lit).

## What changed

- `pipeline/bridge/build_dust_motes.py` (new, no Blender): writes ONE card (`public/assets/bridge_keyroom/bridge_dust_mote_card.glb`, 1,160 B, 4 points, 2 triangles) and its falloff map (`public/assets/bridge_keyroom/bridge_dust_mote.png`, 1,942 B, 64 by 64). It uses the card and file writers of King 7's `pipeline/ramp/build_dust_motes.py`, loaded by path, and the bridge's own numbers. Two runs gave the same bytes (MEASURED).
- `src/world/bridge/dustMotesLoader.ts` (new): reads the two files with King 7's `loadMadeMoteCard` as it stands, puts the card and the map on the instanced mesh, and writes the row id on it. It does not use King 7's `adoptMadeMoteCard`: the bridge's motes fade as they come within 4.4 m of the eye and are gone at 1.6 m, and that depends on the eye, so that one line stays in the shader. The places, the motion and the number of motes per detail (48, 64, 96) stay in the app.
- `src/world/bridge/index.ts` (hook lines): the import; one entry in the room's load list; its files added to the room's list of things to free. The room waits for the two reads to end like its other maps, and is ready whether they load or are refused.
- `parts/PARTS.json`: new row `bridge.dust-motes` (built, mesh). `ASSETS.md`: one entry naming both files.
- `src/world/bridge/dustMotesLoader.test.ts` (new, 6 tests). `tools/bridge-standin-rows.mjs`: now judges the motes too, and has `--motes-refused`.

Not changed: when the motes show, any light, any other room. The loader has no `.visible` write and touches no light.

## MEASURED

In unit tests: the file's four points, UVs and triangles equal the code's card, bit for bit; every one of the 4,096 texels of the map equals the shader's falloff (0 different); the shader lines the map was made from are read from the source, so a change to them fails the test; after the swap the motes read as built, their count, opacity and blending are as before, and the colour is raised once.

In the built page, seed 7:

| Mode, detail | State | Row | Meshes | Drawn | Flagged | Flagged and drawn |
|---|---|---|---|---|---|---|
| capture; rough, preview, film (each the same) | fires out | `bridge.dust-motes` | 1 | 0 | 0 | 0 |
| capture; rough, preview, film (each the same) | fires lit (`bridge.test`) | `bridge.dust-motes` | 1 | 1 | 0 | 0 |
| live, rough | room's shell held back (not yet loaded) | `bridge_dust_motes` (no row yet) | 1 | 0 | 1 | 0 |
| live, rough | after load | `bridge.dust-motes` | 1 | 0 | 0 | 0 |
| live, rough | shell refused (ready false, failed true) | `bridge_dust_motes` | 1 | 0 | 1 | 0 |

At each detail, with the fires lit, `standinsInView()` names no flagged mesh of the unit "bridge" from the staged eye and from four eyes in the room (before this candidate it named `bridge_dust_motes`, 1 mesh). The shaft and the ledges read as in report r61: 0 flagged and drawn in every state.

With only the two mote files refused (a failed download of these two; rough detail; capture mode; the page asked 4 times, each refused): fires out 1 / 0 / 1 / 0; fires lit 1 mesh, drawn 1, flagged 1, flagged and drawn 1, and `standinsInView()` names `bridge_dust_motes` with 1 mesh from all five eyes. This is the room as it was before this candidate. It follows the lead's Ruling 538mt for the trough flames (relayed by the judge at 4:11 PM): the fallback stays drawn and flagged. No re-ask is built.

## What a download costs

Two files, 3,102 B together, asked for when the Blade Bridge room loads (behind the tomb door; 0 B in the first download).

## Tests (MEASURED)

- By folder (`src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core src/perform src/world/mechanisms src/world/bridge src/world/bridge_keyroom src/world/keyroom src/hands src/capture src/world/treasury src/world/escape src/world/burial src/world/gallery src/world/ramp parts`): 214 files, 1,118 of 1,118.
- Type check: 0 errors. Start gate: 14 PASS, 0 FAIL.
- `node tools/bridge-standin-rows.mjs --tier rough,preview,film --before-load --count-refused --motes-refused`: ends with 0.
- The whole-repo run is off for this builder; the joiner runs it at merge.

## UNKNOWN

- How the motes look: no picture was opened and no look trial was run. The map has 64 by 64 values of 8 bits where the shader worked each point out, so a small difference in a mote's edge is possible.
- The number of shader programs on the page was not read. The made card has its own program key, so it is at most 1 more.
- The headset.
- The mote files in live play with the fires lit were not read on the page (the live readings above are with the fires out); the lit readings are in capture mode.

## Other motes of my rooms

The Hall of Pillars motes (`pillars_dust_motes`) take their card from a made file once the hall has loaded (`dust_mote_unit`, `src/world/pillars/index.ts`), and `standinsInView()` did not name them in the hall readings of report r62. Not changed here.
