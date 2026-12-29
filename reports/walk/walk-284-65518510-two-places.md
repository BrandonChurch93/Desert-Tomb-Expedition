# Order 284: headset-session walk of 65518510 with two places changed

Written 10:07 AM MT, Dec 29, 2026. Job 494xa, GPU and headset measurer. Measure only: nothing in the game was changed; the walk script was changed for this run only (tools/measure-494xa/make-places-284.mjs).

**Software headset session (Chromium with the iwer headset emulator, controllers walk script) on a cloud T4. Not a physical Quest. Real Quest 3: UNKNOWN.** No paid sound call. Nothing published. All figures MEASURED unless marked.

**Verdict: PASS. 25 of 25 steps, and both new places worked at the first standing press.**

- Tip: join/candidate-175-batch 65518510d4a17bfbb46d42cff1511c2bb4239a27, code hash 3714fecece3d (the build of MAIL 282); 1,225 of 1,225 files identical to the checkout on the cloud machine.
- Call fc-01MB1C3QB2YNXPBA5DDVR1XKTV, sent 10:03:45 AM, ended 10:07:05 AM MT, limit 900 s.
- No cause, long-task or prompt probes, no GPU reader. No still: no try failed.

| | Result |
|---|---|
| Steps passed | 25 of 25, walk completed |
| Set-backs | 0 |
| Page errors | 0 |
| Enter VR allowed | 23.2 s after the page opened |
| Wall torches | 16 of 16 |

## Place 1: Hall of Pillars, far end of the right trough

- Worked: YES, at the first try.
- Where he stood: [1.561, -51.237] on the floor plan, 0.76 m short of the far end of the right trough and 0.99 m from that trough's centre line. Distance from the usual spot [-1.6, -29.6]: 21.87 m. The usual spot is by the left trough at the doorway end.
- How: a standing press. Hands hanging, the trigger of the hand that carries the lit torch, pressed once. The game answered light_pillars_oil. The torch was 1.04 m from the trough, outside the 0.65 m touch radius, and the oil was not lit when he arrived or before the press, so it is the new reach that lit it and not the touch rule.
- The touch tries and the usual way were not needed. After it the mirrors and the door passed as before.

## Place 2: Burial Chamber, centre front of the dais

- Where he stood: [-0.002, -108.63], on the dais top (walker height -3.0), held there by the sarcophagus. The spot asked for was [0, -108.67].
- Unlock: worked YES, first standing press (trigger of the empty hand held before the chest; game answered unlock_sarcophagus). 0.13 m from the usual spot [0, -108.5].
- Lid: worked YES, first standing press from the same spot (push_sarcophagus_lid; lid fully open). 2.08 m from the usual spot at the side [-1.312, -110.25].
- Mask: worked YES, first standing press from the same spot, head turned to the mask (lift_mask; mask in the main hand, escape started, no wait for the escape route). 2.71 m from the usual spot [-1.312, -111.0]; 2.56 m from the mask itself.
- The oil channel was lit the usual way from the doorway, as the order named unlock, lid and mask only.

## What this walk does not show

- Which words the player sees at the two places was not read. The game's own message list (session report) was empty at each place just before each press; the action prompts are not in that list, and no prompt probe or still was asked for. Whether the prompt stands in view there: UNKNOWN from this walk.
- One walk, one script: a controller trigger, not tracked hands. Tracked hands at these places: UNKNOWN.
- The mask press was made with the head turned to the mask. A press from that spot without looking at the mask was not tried.
