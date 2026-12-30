# Order 329, Walk B: whole software-headset walks of fbbee4ad and 17b9ac4f in one call, side by side

Verdict: both builds finished the whole walk (25 of 25 places, no stop, no set-back, no page error, no failed request). fbbee4ad (17b9ac4f plus the warm-up-before-VR fix ced48d5d) has far fewer long frames: 10 frames over 100 ms against 114, and 6 shader-link calls in the walk against 237. It has one frame over 500 ms that 17b9ac4f does not have (624.5 ms in the Key Room, just before the step into the Gallery), and Enter VR is allowed 30 s later (54.2 s against 24.1 s). The three frames over 500 ms of Walk A did not come back when 17b9ac4f was walked again here.

Written 8:42 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN.
Every figure is MEASURED unless it says STATED or UNKNOWN. No paid sound call. Nothing published or deployed. Nothing to main. /home/user/workspace/playlive not touched.
Walk A (17b9ac4f alone, an earlier call) is in walk-329-whole-17b9ac4f-mirror-count.md.

## What was run

- New head: origin/join/candidate-175-batch at fbbee4adf030f1e88bb87beb5cb465bea615a6a8, named by the Joiner's mail of 8:27 PM MT. It is 17b9ac4f plus ced48d5d (both are ancestors); against 17b9ac4f it changes src/core/engine.ts, src/main.ts, src/scene/roomWarmup.ts and adds a test. No gallery prompt fix is in it.
- Built here (build exit 0); the tree on the machine checked file by file, 1,225 of 1,225 the same. Page assets/index-BU1n_aCB.js. 17b9ac4f is the tree of Walk A (page assets/index-D3b_k03U.js).
- ONE call: fc-01MB2FXN5RKQPQR8JYKH8JH9YS, sent 8:29:35 PM, back 8:37:11 PM MT, limit 1,500 s. Tesla T4, driver 620.70.10, host 336 GiB. fbbee4ad was walked first, then 17b9ac4f, each in a fresh browser, on the same machine.
- Same script as Walk A (mode main329), controllers for the whole walk, capture 1280 x 720 (both eyes side by side, 640 x 720 an eye). The card was read once a second while Enter VR was not yet allowed.

## The two walks

| Figure | fbbee4ad | 17b9ac4f |
|---|---|---|
| Places reached | 25 of 25, completed | 25 of 25, completed |
| Hard stops / set-backs | 0 / 0 | 0 / 0 |
| Page errors | 0 | 0 |
| Failed requests / HTTP errors | 0 / 0 (793 files) | 0 / 0 (796 files) |
| Total time of the walk | 226.2 s | 210.1 s |
| Headset session | 171.3 s | 184.1 s |
| Enter VR allowed, page clock | 54.2 s | 24.1 s |
| Wait at the card for it | 31.7 s | none (allowed when first looked) |
| Frames in the session | 8,145 | 8,105 |
| Median / 95th percentile frame | 16.9 / 55.9 ms | 16.9 / 60.2 ms |
| Frames over 100 / 250 / 500 / 1000 ms | 10 / 4 / 1 / 0 | 114 / 5 / 0 / 0 |
| Sum of the frames over 100 ms | 2,532 ms | 16,387 ms |
| Worst frame | 624.5 ms, Key Room, 0.4 s before the step into the Gallery | 437.9 ms, Dig Camp arrival |
| Shader-link calls during the walk | 6 | 237 |
| Shader-link calls before Enter VR | 425 | 158 |
| Last file fetched | at the start of the session (the four sound packs, within 0.3 s of it) | about 51 s into the session |
| Mirror-count line with 3 of 4 turned | shows, reads | shows, reads |

Frames over 250 ms:

- fbbee4ad: 439.9 ms at the Tomb Front door seal (11.7 s into the session); 357.9 ms (69.4 s) and 624.5 ms (72.0 s) in the Key Room after the doors were unlocked; 324.0 ms as the session ended at the canyon mouth (the page's own work in it 5.3 ms).
- 17b9ac4f: 437.9, 259.0 and 375.4 ms at the Dig Camp arrival (2.5 to 4.5 s); 258.2 ms in the Burial Chamber (145.9 s); 324.0 ms as the session ended (own work 6.7 ms).

Frames over 100 ms by place:

- fbbee4ad: Gallery of Kings 3, Key Room 2, Tomb Front 1, Hall of Pillars 1, Burial Chamber 1, escape 2.
- 17b9ac4f: Hall of Pillars 34, Dig Camp 29, Gallery of Kings 17, Entry Ramp 15, Tomb Front 13, Burial Chamber 2, escape 4.

The 439.9 ms frame at the Tomb Front door seal on fbbee4ad is in the same place as the 408.7 ms frame Order 327 found on ced48d5d (another call). 17b9ac4f has no frame over 250 ms there in this call.

The game's own session report, read from the page at the end, agrees in kind: on fbbee4ad the slowest frame is 631.0 ms in the Key Room and 451.4 ms at the Tomb Front; on 17b9ac4f the slowest in the Key Room is 74.4 ms.

## The mirror-count line

On both builds the three lines stood after turns 1, 2 and 3 with the same words as in Walk A, 1.25 m ahead at eye level, whole in both eye views, one line, 40 pixels high in each eye. With three of four turned: "Mirrors turned: 3 of 4. One is still dark." It reads at 1280 x 720. The still of that line on fbbee4ad is the same picture, byte for byte, as the one of Walk A on 17b9ac4f.

The two line checks of Order 325 (oil trough, scorpion) gave the same words on both builds as in Order 325.

## The wait before Enter VR on fbbee4ad

The card's line, read once a second (page clock):

| Page clock | Line on the card |
|---|---|
| 23.6 s | Preparing the tomb, 7% |
| 24.6 s | 13% |
| 25.8 s | 20% |
| 26.8 s | 26% |
| 27.8 s | 39% |
| 29.3 s | 52% |
| 33.7 s | 69% |
| 35.2 s | 77% |
| 37.0 s | 82% |
| 39.3 s | 83% |
| 42.8 s | 85% |
| 43.8 s, 45.8 s | 86% |
| 48.1 s | 87% |
| 49.1 s, 50.1 s, 52.2 s, 53.2 s | 100% |
| 54.2 s | Enter VR allowed; the line is gone |

- The reads are not evenly spaced because the page was busy; some reads came 2 to 4 s apart.
- "Preparing the tomb, 100%" stood with Enter VR not yet allowed for 5.2 s, from the first read of 100% (49.1 s) to the moment it was allowed (54.2 s). The read one second earlier was 87%, so the true figure lies between 5.2 and 6.2 s.
- Three page stills were taken during the wait, at 9.3, 19.1 and 24.2 s of the wait. The mid-wait one (19.1 s of 31.7 s) shows the card bottom right with "Preparing the tomb, 84%" and the Enter VR button below it; the read taken right after that still gave 85%.
- The button's "disabled" property read false all through the wait. STATED from the code (src/ui/xr-prepare-card.ts): for a browser driven by automation the page never disables the button, so that it cannot lock up a test. On a headset the button is disabled until the page allows it. "Allowed" in this report is the page's own flag (window.__enterVrAllowed), which the walk waited for before pressing.
- On 17b9ac4f Enter VR was already allowed at the first look (24.1 s, card "Preparing the tomb, 13%").

## The long frames: what the logs show in the 2 s before (Lead's add-on of 8:37 PM)

What was recorded in these calls: for every frame its length, the page's own work in it, the number of shader-link calls and the time spent inside shader calls; the game's state at every change; the words drawn; the moments stills were taken; and when each file finished arriving. No profile was on in either call, so texture and model uploads and the functions that ran were not recorded: UNKNOWN for every frame below.

Walk B had one frame over 500 ms.

| Frame | 2 s before it | Other |
|---|---|---|
| fbbee4ad, 624.5 ms, Key Room, ends 72.0 s into the session | 79 frames, median 17.1 ms, none over 100 ms; 1 link call; 0 ms in shader calls; no file arriving (all were in by the start of the session); no still; no state change | The page's own work fills it (623.6 ms). It ends 0.4 s before the wearer steps into the Gallery. A 357.9 ms frame ended 2.0 s before it began. The 8 frames after it are 26 to 35 ms. On 17b9ac4f the same stretch (doors unlocked to the Gallery) has a longest frame of 59.8 ms in this call and 64.4 ms in Walk A. |

Cause: UNKNOWN. It is at the last doorway before the Gallery, and no shader link is in it.

The three frames of Walk A (17b9ac4f, the earlier call), from that call's logs:

| Frame | 2 s before it | Other |
|---|---|---|
| 639.0 ms, Hall of Pillars, ends 54.4 s | 62 frames, median 24.5 ms; four frames of 105.8 to 178.8 ms; 4 link calls | The last 42 files of the escape (5.9 MB) finished arriving 1 to 3 s before it began (the two clocks are known against each other only to 1.8 s). No still, no state change; "Squeeze to turn mirror" had first been drawn 3.2 s before it began. |
| 1,097.1 ms, Hall of Pillars, ends 56.3 s | 34 frames; the 639.0 ms frame and a 324.0 ms frame with 2 link calls; 5 link calls in all | The same files had finished 2 to 4 s before it began. No still, no state change. |
| 665.8 ms, Gallery of Kings, ends 134.3 s | 72 frames, median 22.7 ms; one frame of 146.1 ms; 4 link calls | 2.5 s after the scorpion fell. No file arriving (the last had come 80 s earlier), no still. |

- In Walk B the same build fetched the same escape files at the same point of the walk (they finished about 51 s into the session), and the longest frame in the 8 s after was 161.2 ms. So the logs show the files arriving before the two Hall of Pillars frames of Walk A, but they do not show that this made the frames. Cause: UNKNOWN.
- In the 5 s after the scorpion fell, the longest frame in Walk B was 89.9 ms on 17b9ac4f and 86.3 ms on fbbee4ad. Cause of the 665.8 ms frame of Walk A: UNKNOWN.
- On fbbee4ad the stretch from the oil being lit to the first mirror-count line had no frame over 100 ms (longest 55.4 ms) and no link call; on 17b9ac4f in this call it had 17 frames over 100 ms (longest 243.0 ms) and 30 link calls.
- One walk of each build does not say how often any of these frames comes. A walk with the profile on would name the functions; it is not run without the Lead's word.

## Stills

Sent to the Lead with the result mail: the card mid-wait on fbbee4ad (a picture of the page, not a headset view); both eyes with the "3 of 4" line on fbbee4ad.

## Tools

tools/measure-494xa/helpers-296/b329.py reads, for each frame over 500 ms, what the logs show in the 2 s before it. The rest is as in the Walk A report.
