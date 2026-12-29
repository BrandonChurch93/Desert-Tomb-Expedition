# Order 296: two headset walks and the four stuck spots, build 8e0b7a3f

Written 2:08 PM MST, Dec 29 (Mountain Time). Job 494xa, measure only: nothing in the game was changed.

**This is a software headset session (the Quest 3 emulator in a browser) on a cloud GPU (Tesla T4). It is not a physical Quest. Everything about a real Quest 3 is UNKNOWN.**

Every figure below is MEASURED (I ran it and read the number) unless it is marked STATED or UNKNOWN. Words on screen were read by eye from single both-eye stills.

## Verdict

- Both walks FINISHED, camp to the canyon mouth, 25 of 25 steps each, 0 set-backs, 0 page errors, no frame over 1 s.
- Spot 1 (Pillars right oil trough): line shows and the press lights the oil, near part and far end. WORKS.
- Spot 2 (scorpion, pry bar left in the gears): the line says where the bar is, word for word; "switch to pry bar" never appeared. One thing to know: after a press on the scorpion (answered "Missing: prybar") the words in front of the walker read "Squeeze to pick up your pry bar." and the gears line was not in that picture.
- Spot 3 (scorpion, pry bar carried): "Move closer and strike with the pry bar" at 3.66 to 3.96 m; the belt prompt at 3.30 m (controllers) and 3.17 m (hands); the strikes beat the scorpion. WORKS.
- Spot 4 (sarcophagus): with the key the unlock line shows and one press unlocks. WORKS. **Without the key: NOT SEEN in the headset.** My two tries could not bring the walker to the sarcophagus without the key (see below); the line itself is UNKNOWN in the headset.

## Build

- Repository BrandonChurch93/Desert-Tomb-Expedition, branch join/candidate-175-batch, head 8e0b7a3fdb2a027fd46a1f4cbc74cbf1048b4c31 (unchanged when I started, read 1:50 PM).
- Built by me from that commit: code hash 575868320fdb, 1,225 of 1,225 files identical to the checkout's build, page code assets/index-DmS0sltx.js in every call.
- Seven cloud calls, one T4 each, all apps stopped. Numbers are never compared across calls.

| Call | What | Result |
|---|---|---|
| fc-01MB1S4GKAWCZ7MSWGJTNRNH37 | controllers walk | finished 25/25 |
| fc-01MB1S5X08FZ2WHS8QB34XVTWX | hands walk | finished 25/25 |
| fc-01MB1S5V0W6DCW2EBTNKEF71YM | side test, bar left in gears (controllers) | 18/18, ended at the scorpion as planned |
| fc-01MB1SGR7WETHB6GCNSW4CE8AY | side test, close to the scorpion (controllers) | 18/18, ended when the scorpion was beaten, as planned |
| fc-01MB1SGQTW40W266W885NTVH5J | side test, close to the scorpion (hands) | 18/18, same |
| fc-01MB1S5V7BKD9989BAXMNCZ7Y5 | side test, key never taken (controllers) | STOPPED at the Key Room far door |
| fc-01MB1SNR3JM018W34406D3DK18 | its one retry, key taken then let go (controllers) | STOPPED at the key: it went straight to the satchel |

The two "close" side tests were added by me because in both walks the scorpion backed away from the lit torch and my two stands ended at 3.66 to 3.96 m, outside the 3.5 m line. They are short runs that end at the scorpion.

## The two walks

| | Controllers | Hands only |
|---|---|---|
| Finished | yes, 25/25 steps, canyon mouth | yes, 25/25 steps, canyon mouth |
| Walk time | 190.0 s | 606.3 s |
| Enter VR allowed after | 24.4 s | 23.4 s |
| Set-backs | 0 | 0 |
| Page errors | 0 | 0 |
| Frames over 1 s (freezes) | 0 | 0 |
| Frames over 500 ms | 1 | 5 |
| Frames over 250 ms | 4 | 7 |
| Worst frame | 843.5 ms, Hall of Pillars, on the way in | 779.2 ms, Gallery of Kings, on the way in |
| Game's own session report, frames over 1 s | 0 in every area | 0 in every area |
| Game's own slowest | 841.7 ms, Hall of Pillars | 778.0 ms, Gallery of Kings |
| Console | 0 errors, 2 warnings, 1 log | 0 errors, 2 warnings, 1 log |
| Loads finished | 797 files, 110,135,987 bytes | 797 files, 110,135,987 bytes |

Where the frames over 250 ms were:

- Controllers: Hall of Pillars 2 on the way in (843.5 ms the worst), Gallery of Kings 1 on the way in (288.0 ms), Dig Camp 1 at the end of the escape (315.7 ms).
- Hands: Dig Camp 1 on the way in (255.9 ms), Gallery of Kings 1 on the way in (779.2 ms); on the escape Gallery of Kings 3 (752.1 ms the worst), Hall of Pillars 1 (579.6 ms), Dig Camp 1 (374.4 ms).

Failed requests: my tool counts loads that finished, not loads that failed, so a direct count is UNKNOWN. What I can say: the console had 0 error lines in every call (a failed load prints one there) and both walks finished the same 797 files and 110,135,987 bytes.

The two console warnings are the same in each call: one "glGenerateMipmap: Texture format does not support mipmap generation" and one "Can't change size while VR device is presenting".

## The four spots

### 1. Hall of Pillars, right oil trough

- Controllers, near part, standing at [1.53, -35.48], lit torch 1.07 m from the trough: words "Squeeze to light oil trough", whole in both eyes, 47 px high. One standing press answered "Lit Hall of Pillars oil troughs".
- Hands, near part, at [1.60, -35.50], torch 1.01 m away: words "Pinch to light oil trough", whole in both eyes, 50 px high (no press here, so the far end could be tried unlit).
- Hands, far end, at [1.60, -51.31], 0.69 m from the trough's far end, torch 1.01 m away: words "Pinch to light oil trough", whole in both eyes. One standing pinch answered "Lit Hall of Pillars oil troughs".
- The headset wording is "Squeeze to light oil trough" / "Pinch to light oil trough", not the bare "Light oil trough".

### 2. Scorpion with the pry bar left in the Key Room gears (one side test, controllers)

- Pry bar at the gear recess, Key Room doors locked open, walker goes on without it.
- At 3.87 m and at 3.78 m from the scorpion the words read: "Your pry bar is in the Key Room gears. Go back and take it; the doors stay open." Two lines, whole in both eyes.
- A standing press and the usual strike were both answered "strike_scorpion_blocked: Missing: prybar"; the scorpion was not beaten; 0 set-backs.
- After that press, at 3.52 m, the words in front of the walker read "Squeeze to pick up your pry bar." and the gears line was not in the picture. How long that lasts is UNKNOWN (one still).
- "switch to pry bar" appeared in none of the three stills.

### 3. Scorpion with the pry bar carried (on the belt, lit torch in the other hand)

| Run | Distance at the still | Words read |
|---|---|---|
| Controllers walk | 3.88 m | Move closer and strike with the pry bar |
| Controllers walk | 3.80 m | Move closer and strike with the pry bar |
| Hands walk | 3.82 m | Move closer and strike with the pry bar |
| Hands walk | 3.66 m | Move closer and strike with the pry bar |
| Controllers side test | 3.30 m | Squeeze belt for pry bar to strike scorpion |
| Hands side test | 3.96 m, 3.93 m | Move closer line (sprite of the same size; not read by eye) |
| Hands side test | 3.17 m | Pinch belt for pry bar to strike scorpion |

- The action works: 4 strikes beat the scorpion in each of the four runs, 0 set-backs in the fight.
- The scorpion backs away as the walker comes on (from z -98.8 to about -103.0 in the hands side test), which is why the first stands stayed outside 3.5 m.
- Not pictured: the line with the bar already in the hand ("Strike scorpion with pry bar"), and any distance beyond 3.96 m.

### 4. Sarcophagus

- With the tomb key (both walks), standing at the dais front [0, -108.6]: controllers "Squeeze to unlock sarcophagus", hands "Pinch to unlock sarcophagus", whole in both eyes, 39 px high. One standing press answered "Unlocked sarcophagus with tomb key". Lid and mask followed and the walk went on.
- Without the key: NOT SEEN.
  - Try 1 (key never taken): the walker stopped at the Key Room far door at [0, -69.8]. That door stays shut until the gears are jammed, and the trap starts only when the key is taken, so the sarcophagus cannot be reached that way.
  - Try 2, the one retry (key taken, then the hand opened out to the side to drop it): the key went straight to the satchel when taken; opening the hand answered "No tool held". Stopped there.
  - The build's own test file for this line (src/world/burial/daisFrontCue.test.ts, 7 tests) passes when run on this sandbox's processor. That is the game's logic only, not a headset picture.
  - STATED, from reading the source: the line is shown when the key is not on the walker. On the plain route I found no way for that to happen.

## Stills (single both-eye pictures, 1280 x 720)

1. 296-1-pillars-right-trough-far-end-hands.png
2. 296-2-scorpion-bar-in-gears-3p87m-controllers.png
3. 296-3-scorpion-bar-carried-3p30m-controllers.png
4. 296-4-sarcophagus-unlock-with-key-hands.png

## Not done, on purpose

No paid sound call of any kind, nothing published or deployed, nothing pushed to main, no repository setting changed. Tools: tools/measure-494xa/make-places-296.mjs and the hook in job_run.py.
