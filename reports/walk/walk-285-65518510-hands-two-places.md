# Order 285: tracked-hands walk of 65518510 at the two places of Order 284

Written 10:27 AM MT, Dec 29, 2026. Job 494xa, GPU and headset measurer. Measure only: nothing in the game was changed; the walk script was changed for this run only (tools/measure-494xa/make-places-285.mjs).

**Software headset session (Chromium with the iwer headset emulator, tracked-hands walk script, no controllers) on a cloud T4. Not a physical Quest. Real Quest 3: UNKNOWN.** No paid sound call. Nothing published. All figures MEASURED unless marked.

**Verdict: PASS. 25 of 25 steps, and all four actions answered the first standing pinch. One thing for a builder: no words stood for the mask from the dais front, and the unlock words run off the side of each eye's picture.**

- Tip: join/candidate-175-batch 65518510d4a17bfbb46d42cff1511c2bb4239a27, code hash 3714fecece3d (the build of MAIL 282 and 284); 1,225 of 1,225 files identical to the checkout on the cloud machine.
- Call fc-01MB1CXTY6AH0GFTWHFXX81VQG, sent 10:18:01 AM, ended 10:26:42 AM MT, limit 900 s (call ran 518.7 s). One walk.
- No cause, long-task or prompt probes, no GPU reader. Two stills of the page (both eyes), taken by the walk script before the pinch at each place.

| | Result |
|---|---|
| Steps passed | 25 of 25, walk completed |
| Set-backs | 0 |
| Page errors | 0 |
| Enter VR allowed | 23.7 s after the page opened |
| Wall torches | 16 of 16 |

Do not compare these figures with those of another call.

## Per action

| Action | Result | What the game answered | Words the player sees |
|---|---|---|---|
| Hall of Pillars: light the oil | PASS, first standing pinch, out of touch reach | light_pillars_oil: "Lit Hall of Pillars oil troughs" | "Pinch to light oil trough" (read from the still; whole in both eyes) |
| Burial: unlock | PASS, first standing pinch | unlock_sarcophagus: "Unlocked sarcophagus with tomb key" | "Pinch to unlock sarcophagus" (read from the still; cut at the side of each eye's picture) |
| Burial: lid | PASS, first standing pinch | push_sarcophagus_lid: "Pushed open sarcophagus lid" | One line of words stood at the usual side spot, 2.09 m away; its text was not read (no still of it). STATED from the code: "Pinch to push sarcophagus lid" |
| Burial: mask | PASS, first standing pinch, kept closed | lift_mask: "Lifted golden burial mask — escape begins" | None. No words stood in the scene before the pinch |

No pinch failed where the trigger worked in Order 284. The touch tries and the usual way were not needed at either place.

## Place 1: Hall of Pillars, far end of the right trough

- Where he stood: [1.6, -51.296] on the floor plan, 0.70 m short of the far end of the right trough and 0.95 m from that trough's centre line. 21.93 m from the usual spot [-1.6, -29.6].
- How he came: down the middle of the hall, then to the spot, so the hand with the lit torch hung on the side away from the trough. The oil was not lit when he arrived, nor just before the pinch. The torch was 1.01 m from the trough, outside the 0.65 m touch radius.
- The pinch: the empty hand held before the chest, pointing down the hall, pinched once and let go. That hand was 0.89 m from the trough. The game answered light_pillars_oil at the pinch; the letting go answered "No tool held".
- Words: one line stood above the trough beside him at [2.55, -2.25, -51.296], 0.95 m away, 0.71 m wide and 0.14 m high, whole in the view of both eyes, about 50 pixels high in a 640 x 720 eye picture. The still reads "Pinch to light oil trough".
- Still: still-285-pillars.png.

## Place 2: Burial Chamber, centre front of the dais

- Where he stood: [0, -108.63], on the dais top (walker height -3.0), held there by the sarcophagus. The spot asked for was [0, -108.67].
- Unlock: PASS at the first standing pinch (empty hand before the chest). 0.13 m from the usual spot [0, -108.5]. Words: one line at [0, -1.75, -108.85], 0.22 m ahead of him on the floor plan, 0.84 m wide. In view of both eyes but not whole in either: with the head turned to it, the left eye's picture shows "Pinch to unlock sarcophag" and the right eye's "nch to unlock sarcophagus". The line is wider than each eye's picture at that distance in this software headset. How much of it a real Quest 3 shows: UNKNOWN.
- Lid: PASS at the first standing pinch from the same spot, after a pause of 1.5 s; lid fully open. 2.09 m from the usual spot at the side [-1.312, -110.25]. Words: one line stood at that usual side spot [-1.312, -1.75, -110.25], 2.09 m from him. With the head turned to the sarcophagus it touched the view of both eyes but was not whole in either, about 31 pixels high. Its text was not read.
- Mask: PASS at the first standing pinch from the same spot, head turned to the mask, pinch kept closed; mask in the main hand, escape started, no wait for the escape route. 2.71 m from the usual spot [-1.312, -111.0]; 2.56 m from the mask. Words: none. The game's report listed no word sprite in the scene just before the pinch (lid fully open). From the dais front the player is told nothing about the mask, though the pinch lifts it.
- The oil channel was lit the usual way from the doorway, as the order named unlock, lid and mask only.
- Still: still-285-burial.png (before the unlock pinch).

## What this walk does not show

- The game's own message list (session report) was empty at each place; the action prompts are not in that list. The words above come from the list of word sprites in the same report (where, size, in which eye) and from the two stills (the text).
- A scripted hand: the pinch is a clean close and open of the emulator's hand. A real hand's pinch on a Quest 3: UNKNOWN.
- The mask pinch was made with the head turned to the mask. A pinch from that spot without looking at the mask was not tried.
- One walk, one script, one cloud machine (Tesla T4, GPU-25cc828a-a3b8-96a8-e1fa-c4044d7b0112).

## Files

- Tool: tools/measure-494xa/make-places-285.mjs (run on the cloud machine when DTE_PLACES_285=1; hook in tools/measure-494xa/job_run.py).
- Result and stills (not in git): out/work/494xa/gpu/gpu-fx-hand-285-can655.json, out/work/494xa/rw-can655-285/attach/.
