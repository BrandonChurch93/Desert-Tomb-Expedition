# Key Room: where the time goes after a refusal is lifted (answer to the lead, 4:12 AM item 3)

New runs on `df90b78e`, asks and finishes stamped; all MEASURED in software-drawn headless Chromium, dev server. The earlier logs carry no stamps, so 125.4, 77.1, 80.9 and 72.3 s cannot be split: UNKNOWN.

Seconds from the lift to ready: total = wait until the last refused file is asked again + download + anything else.
- `/assets/keyroom/`: 62.8 = 23.6 + 0.4 + 39.2 (wall maps asked at 3.7 s, exit slab at 23.6 s).
- `/assets/mechanisms/`: 69.4 = 17.2 + 0.6 + 51.6.
- Small scorpions: 60.3 = 21.1 + 0.04 + 39.2.

Gap between two asks of one file: 29.5 to 30.5 s.

Anything else: in the scorpion run the Key Room's load settled 0 ms after the last file finished; all 39.2 s came after, in the scene's show step (`blockoutCore.ts:1430-1433`, my reading). The same step with nothing refused: UNKNOWN.

Shared sand maps, on `df90b78e`: Dig Camp's front (494ot) now holds the first load on the same files. First load, no walking: loading screen up; 32.5 = 24.4 + 0.03 + 8.1.

One run did not recover: all of `/assets/shared/` refused from page load, my probe walking on under the loading screen; 430.8 s after the lift `camp_extras` and `bridge_keyroom` were still loading (Key Room load settled at 0.085 s). Cause UNKNOWN; whether a person's keys can do this: UNKNOWN.

Proofs: `agent/keyroom-play-proofs-r34` @ `6846fcdfcf677ff3e9222a9faf0b23095225a71e`, `r46/timing-*.log`, `shared-first-load.log`. No source edit; candidate unchanged.
