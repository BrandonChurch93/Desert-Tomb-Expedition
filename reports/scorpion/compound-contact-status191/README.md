# Where the player meets the gallery scorpion

Keep the separate body-part outlines as a candidate for the game’s movement code. They matched the model on the saved blocked-or-clear checks and preserved an open route. This is a geometry result, not a playable fix or a visual score.

## What was measured

The earlier centred box stopped the player in empty space at the sides but missed a claw. The [fixture](fixture.json) preserves four old stopping points, two side lanes and their measured surface gaps. The [probe](probe.ts) checks the hero model’s hash, places its 20 geometries on 34 rig meshes, and uses the game’s ordinary emergence step and scene synchronisation. It clips each triangle to the player’s height band (−3.35 to −1.85 m) and projects it onto the floor. The reference checks each clipped triangle; the candidate uses one convex outline per occupied body part. Both use a 0.20 m player radius. A negative signed gap means contact, not penetration depth.

At emergence, 12,239 of 15,996 triangles meet the height band. The 30 separate outlines have 600 vertices in total. The room was checked separately, excluding the old scorpion box. No obstacle was placed across the burial doorway.

## Results

| Test | Result |
| --- | --- |
| Four old stops and two lanes, in each of three poses | All 18 blocked-or-clear classifications agreed: ordinary emergence and strike ticks 12 and 24. The old side stops were in empty space by 0.13241 m and 0.30579 m at emergence. |
| Nine approaches in the emerged pose | Seven hit the same first part at the same travelled distance to five decimal places; two stayed open. No early stop or surface gap at first contact exceeded the 0.02 m tolerance. |
| Front, rear and diagonal approaches | All three met a lower leg. The lateral approaches first touched a tail segment on one side and a jaw on the other. The room did not cause these stops. |
| Left lane, in and out | Both methods measured 0.53241 m to the creature; the nearest room obstacle left 0.35 m. |
| Right lane, in and out | A claw forearm blocked each direction. First contact was 2.16613 m from the start going in and 0.66613 m coming back. |
| Right lane in two fixed strike poses | Blocked at tick 12. At tick 24 it cleared the triangles by 0.33986 m and the outlines by 0.32198 m. No player timed this opening. |
| Forced defeated state | Zero active shapes. The centre route cleared the creature, with 2.45 m to room geometry. No hit was earned. |
| Game’s setback reset | All 30 outlines returned to their original rest coordinates. Rest centre occupied; former fight centre clear by 2.75242 m; zero hits, not emerged, not defeated. |

The full [measurements](results.json) include coordinates, part names and clearances. The classifications matching does not mean all distances do: at the old front stop at strike tick 24 the candidate’s signed gap was −0.07669 m and the model’s was −0.02953 m. The two-centimetre tolerance applies to the emerged first-contact tests, not to all positions or poses.

## Next check

Use the game’s movement code to test ordinary approaches, oblique contact and sliding on the separate shapes. Confirm that the player cannot pass through a leg or claw and that a genuinely clear flank stays open. This test did not exercise player controls, measure frame rate, earn a defeat or modify the playable build.

## Reproduce

From the repository root with its locked dependencies present, use the commands here to reproduce the measurements without opening a browser. Generated output stays in the ignored work directory.

```sh
set -eu
report=reports/scorpion/compound-contact-status191
work=out/work/scorpion-compound-contact-check
mkdir -p "$work"
node_modules/.bin/esbuild "$report/probe.ts" --bundle --platform=node --format=esm \
  "--alias:game=$PWD/src" "--alias:three=$PWD/node_modules/three" \
  --loader:.woff2=text "--outfile=$work/probe.mjs" --log-level=warning
node "$work/probe.mjs" "$report/fixture.json" public/assets/creatures/scorpion/scorpion.glb > "$work/results.json"
node -e 'const r = require("./" + process.argv[1]); if (!r.evaluation.passed || r.gameplayVerified) process.exit(1); console.log(r.evaluation)' "$work/results.json"
cmp "$report/results.json" "$work/results.json"
```
