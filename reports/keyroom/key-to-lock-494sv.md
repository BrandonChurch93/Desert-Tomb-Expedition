# Job 494sv: tomb key from the pedestal to the sarcophagus lock, three ways

Base: 104th merge `4f1b5007` (MEASURED on origin). Every figure below is MEASURED; seconds are game ticks over 60.

No way stops. Set-backs: 0 in every leg, every way. Door holds: 0 ticks.

|Leg|Desktop|Controllers|Tracked hands|
|-|-|-|-|
|1 Key Room exit|5.60 s, 336|3.83 s, 230|9.55 s, 573|
|2 Gallery|44.03 s, 2642|26.53 s, 1592|31.43 s, 1886|
|3 Burial doorway|1.85 s, 111|1.73 s, 104|3.50 s, 210|
|4 lock turned|3.10 s, 186|2.75 s, 165|7.90 s, 474|
|Sum|54.58 s, 3275|34.85 s, 2091|52.38 s, 3143|

Starts: desktop walked whole from the Dig Camp by key presses sent by the browser driver, nothing set. Controllers and hands (emulator, iwer 2.9.2): camp tools taken by hand, then SEEDED, walker placed at [0, -63.5] before the pedestal; pedestal to lock nothing set.

How each way did it:
- Gallery: four blows fell the scorpion (trigger; empty pinch; desktop 15 E presses, 1057 ticks stepping to it).
- Oil: desktop E; emulator ways lit it unpressed, torch hand within 0.85 m of a trough (`oilTouchLight.ts:14`).
- Lock: desktop E (`live-step.ts:1162`); emulator ways the held key touched to the lock (`live-step.ts:1861`).
- Hands swung briskly; a walking swing gave about 0.45 m/s, that run stopped by me.

Gates: unit tests not run (no source changed). Not reached: real Quest 3 UNKNOWN. Four audio 404s are Sound's. No source edited; no shared file.

Proofs: `agent/keyroom-play-proofs-r34 @ e0fc60721f88537510f9d1b8f8484b670afbffd3`, `r51/lock1`, `lock2`, `lock3` logs and both tools.
