# Order 325: one whole software-headset walk on ca43537d, with the scorpion strike line and the far-end oil-trough line

Verdict: the walk finished (25 of 25 places, Dig Camp to the escape, no set-back) and both prompt lines showed. The scorpion strike line changes from "Move closer and strike with the pry bar" to "Strike scorpion with pry bar (trigger or swing)" between 3.72 m and 3.37 m. The oil-trough line shows at the far end of the right trough from 1.76 m and from 1.05 m, and does not show from 2.06 m.

Written 7:39 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN.
Every figure is MEASURED in this one call unless it says STATED or UNKNOWN. No paid sound call. Nothing published or deployed. Nothing to main.

## What was run

- Build: join/candidate-175-batch at ca43537d3198f85acb23025ee98f5e03e353522e, as ordered. Built here (build exit 0); tree on the machine checked file by file, 1,225 of 1,225 the same. Page assets/index-CLOL7F7_.js, code hash 19ae47465d43. The remote branch had already moved on to 17b9ac4f8 (merge of the mirror-hint fix 322); that head was NOT walked.
- ONE call: fc-01MB2CJM6KGRZHMFHCWG13VGE8, sent 7:31:08 PM, back 7:34:51 PM MT, limit 900 s. Tesla T4, driver 620.70.10, host 336 GiB. No second call.
- Controllers for the whole walk and for both line checks. No tracked hands.
- Drive: the whole walk used for Orders 301 and 312, plus the two checks (mode main325 of tools/measure-494xa/make-places-296.mjs). The words of the floating world messages are read from the page by the probe (it notes each text the page draws to a message canvas, and reads which message stands visible in the scene); two stills confirm the words by eye.

## The walk

| Figure | Value |
|---|---|
| Places reached | 25 of 25 (Dig Camp to the escape), walk completed |
| Set-backs | 0 |
| Page errors | 0 |
| Walk time | 208.4 s (it holds the extra stands of the two checks) |
| Enter VR allowed at | 23.7 s on the page clock; the card read "Preparing the tomb, 7%" |
| Frames in the session | 8,006, median 16.9 ms, 95th percentile 61.3 ms |
| Frames over 250 / 500 / 1000 ms | 3 / 0 / 0 |
| Worst frame | 328.5 ms, at the canyon mouth at the very end of the escape |

The three frames over 250 ms: 257.4 ms at Tomb Front on the way in; 271.5 ms in the Hall of Pillars just after the oil was lit; 328.5 ms at the canyon mouth at the end of the escape.

## Line 1: Gallery of Kings, the scorpion strike line at the edge of reach

Controllers. The lit torch was in the left hand all the time. Distances are level distances from the wearer to the scorpion at that moment (the scorpion moves a little).

| Step | Pry bar | Distance to scorpion | Words standing in view |
|---|---|---|---|
| Stand "mid" | on the belt | 3.88 m | "Move closer and strike with the pry bar" |
| Stand "near" | on the belt | 3.75 m | "Move closer and strike with the pry bar" |
| Bar drawn from the belt into the right hand | in the hand | 3.72 m | "Move closer and strike with the pry bar" |
| One 0.3 m step on | in the hand | 3.37 m | "Strike scorpion with pry bar (trigger or swing)", wrapped onto two lines |
| Bar put back on the belt, same spot | on the belt | 3.37 m | "Squeeze belt for pry bar to strike scorpion" |

- So the line showed, and the edge of reach lies between 3.37 m and 3.72 m. STATED from reading the code: the limit is 3.5 m.
- Both messages stood about 1.25 m ahead of the wearer at eye level and inside both eye views, fully opaque.
- The fight that followed: 4 strikes, scorpion defeated, no set-back.
- STATED from the diff of fix 307 (5da10d49): its scorpion change is in src/walk/desktopEncounter.ts and concerns the desktop E key only. Nothing of it runs in a headset session, so this check shows the headset line as it stands, not a change made by 307.

## Line 2: Hall of Pillars, the oil-trough line at the far end of the right trough

Controllers, lit torch held in the left hand, troughs not yet lit. The right trough's centre line is at x 2.55 and its far end at z −52.0; all three stands are about 0.7 m short of that end.

| Stand | Distance to the trough's centre line | Words standing in view |
|---|---|---|
| Near end of the trough (z −35.5), for reference | 1.03 m | "Squeeze to light oil trough" |
| Far end, outer | 2.06 m | none |
| Far end, edge | 1.76 m | "Squeeze to light oil trough" |
| Far end, close | 1.05 m | "Squeeze to light oil trough" |

- At the last stand one press of the empty hand lit the troughs ("Lit Hall of Pillars oil troughs").
- The message stood over the trough at the point nearest the wearer, inside both eye views, fully opaque.
- STATED from the diff of fix 307: the reach to a trough was raised from 1.1 m to 1.85 m (src/walk/live-step.ts). 1.76 m is inside the new reach and outside the old one; 2.06 m is outside both. The measurement agrees with that.
- On a controller the game words this line "Squeeze to light oil trough"; the "E: Light oil trough" wording is the desktop one.

## Stills (both eyes, unmarked)

Sent to the Lead with the result mail: the scorpion line at 3.37 m, and the trough line at the far end from 1.76 m. The words in both can be read by eye and match the table. The trough line is small in the picture (0.78 m wide in the world at 1.76 m).

## What this does not show

- Tracked hands were not used; the hands wording of these lines was not checked in this walk.
- The mirror-count line of Order 322 is not in this head and was skipped as ordered.
- The frame counts are those of this one call on a cloud T4. They are not set against other calls here.
- Real Quest 3: UNKNOWN.

## Tools

- tools/measure-494xa/make-places-296.mjs: mode main325 (the two checks). The other modes generate the same drives as before (checked by hash).
- tools/measure-494xa/probe.mjs: promptsNow() reads the messages standing visible; a wrapped message is read with all its lines.
- tools/measure-494xa/prompts-selftest.mjs: tool test of the word reader.
- tools/measure-494xa/job_run.py: up to 20 stills come back from one call (was 14).
- tools/measure-494xa/helpers-296/walk325send.sh, r325.py: the one send and the reader.
