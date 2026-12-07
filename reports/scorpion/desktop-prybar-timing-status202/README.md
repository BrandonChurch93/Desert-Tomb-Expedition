# Desert Tomb Expedition - Status 202 - Pry Bar Contact at 30 fps

**Either sampling pattern at a steady 30 frames per second includes one pose where the pry bar touches the scorpion’s left claw.** That is a result from a saved, fixed-position test of the proposed wrist pose. It is not a recording of a hit, and the change is not installed in the playable expedition.

## What the timing shows

The swing began at simulation tick 312. The game is configured for 60 ticks per second and 30 captured frames per second. At that exact pace, each frame samples every second tick. Depending on when recording starts, it samples even ticks or odd ticks.

| Sampling pattern | Forward-contact tick sampled | Time after input | In-frame contact points |
| --- | ---: | ---: | ---: |
| Odd ticks | 329 | 283.3 ms | 18 |
| Even ticks | 330 | 300.0 ms | 33 |

MEASURED: The saved test scored one hit at tick 329. The 51 points are intersections between the two models across two poses, not separate hits or frames. They project just left of centre, 62–65% of the way down the frame. The models still overlapped during recovery on ticks 331–333, with no further damage. Level aim and the trial shifted 10 cm sideways both missed.

## What the player would see

UNKNOWN: The desktop game may advance several ticks before drawing once. For example, with the configured four-tick limit, a draw at 328 followed by one at 332 could skip both forward-contact poses, even though the game processed the hit. That is an allowed sequence, not an observed dropped frame.

The fixture used simplified textures, omitted room art and never started a renderer. No player-view still or normal-speed clip was captured. The projection cannot show whether a finger, the bar or the room blocks the contact, or whether the lighting and recoil make a hit look different from a miss.

Keep the passage to burial open. The next useful comparison is an ordinary desktop approach under the room lights: draw the bar, land a hit, miss deliberately and let the hand recover. Judge those actions at normal speed before changing the playable encounter.

## Reproduce the timing result

From the repository root, run:

```sh
node reports/scorpion/desktop-prybar-timing-status202/check-timing.mjs
```

The [checker](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-timing-status202/check-timing.mjs) verifies the [saved swing trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/0a0e723441f9ebef7c8f7e4952c4be53dfd42bb0/reports/scorpion/desktop-prybar-aim-status201/lift.json) and its recorded hashes for the [clock configuration](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/0a0e723441f9ebef7c8f7e4952c4be53dfd42bb0/config/showcase.json) and [desktop draw loop](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/0a0e723441f9ebef7c8f7e4952c4be53dfd42bb0/src/main.ts). It prints the [timing result](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-timing-status202/timing.json) without running the game or writing any assets. The earlier [aim comparison](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/0a0e723441f9ebef7c8f7e4952c4be53dfd42bb0/reports/scorpion/desktop-prybar-aim-status201/README.md) documents the fixed positions and miss distances.
