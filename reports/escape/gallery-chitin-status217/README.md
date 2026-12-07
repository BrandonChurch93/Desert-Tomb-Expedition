# Status 217: Scorpion shell under the carried torch

Keep the revised finish for the next graphics pass. From the front, the torch picks out the domed head and small eyes between the claws. At first contact, the dark pry bar stands out against the lighter shell. The side view exposes the tradeoff: the nearest claw looks more like smooth bronze than chitin and overlaps the bar. After the fall, the foreground pincer has volume but the back plates and far legs still lose their outlines against the room. This is a working improvement, not visual approval.

## Matched pictures

Earlier finish on the left, revised finish on the right. Each unmarked pair is 1920 × 540. The camera, simulation tick, joint matrices, torch, hit state and pry bar match across its two halves. The old front-view JPEG matched the previous report’s approach JPEG before the comparison was assembled.

| View | Simulation tick | Very dark changed pixels, earlier → revised | Bright red-channel changed pixels, earlier → revised |
| --- | ---: | ---: | ---: |
| [3885 · Facing the Scorpion](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203885%20-%20Gallery%20-%20Facing%20the%20Scorpion%20-%201920x540.jpg) | 694 | 163,039 → 111,545 | 2,034 → 2,246 |
| [3886 · Pry Bar at First Contact](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203886%20-%20Gallery%20-%20Pry%20Bar%20at%20First%20Contact%20-%201920x540.jpg) | 710 | 157,142 → 111,473 | 1,534 → 1,519 |
| [3887 · Approaching from the Side](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203887%20-%20Gallery%20-%20Approaching%20from%20the%20Side%20-%201920x540.jpg) | 868 | 109,691 → 84,394 | 842 → 1,208 |
| [3888 · Fallen Shell in Torchlight](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203888%20-%20Gallery%20-%20Fallen%20Shell%20in%20Torchlight%20-%201920x540.jpg) | 1,301 | 59,009 → 53,554 | 116 → 0 |

These counts cover only pixels whose RGB values changed, measured before JPEG encoding. Very dark means weighted display luminance below 18/255. A bright red channel means red at least 245/255, not necessarily clipped. Very dark pixels decreased in all four comparisons. High red-channel values increased in the front and side approach views: the revised finish did not reduce glare everywhere.

## What changed

The detailed model still uses its baked color, normal and packed surface maps. The shell is nonmetallic and non-emissive. Its linear color gain is 2.6/2.5/2.4; normal strength is 0.90. It uses a refractive index of 1.49, specular intensity 0.78, clearcoat 0.22, clearcoat roughness 0.32 and a remap of its existing roughness sample to 0.29–0.87. No new texture, geometry, light, input or hit rule was added to the experience.

## How the encounter was tested

The fixture starts in one staged gallery bay at a player eye height of 1.65 m. The driver used the desktop keyboard and mouse to pick up the bar, back away and miss, approach from the front, strike, move 2.04 m to the side, turn and strike three more times. The first contact hit the carapace at tick 709. The next three hit the right front leg at ticks 877, 924 and 970. The fallen body was recorded at tick 1,301. The driver did not assign the hit count or pose.

The [input trace](input-trace.json) records inputs, contacts, poses, per-picture measurements and image checksums. The test isolated the camera-relative carried torch for each draw; the fixture’s inspection lamps were off. No browser faults were recorded. This is not a test of camp ignition, the visible left-hand torch grip, the uninterrupted escape or a physical headset.

TypeScript passed. Seventeen current checks passed: five creature, two loader, six desktop-control and four fall checks. Older duplicate fixture suites are not included. The fallback and detailed rigs each had zero missing claw connections in 160 sampled joint measurements. These tests do not grade the artwork.

To reproduce from the project root with its dependencies, assets and Chromium available, run `node reports/escape/gallery-chitin-status217/capture.cjs out/work/shell-comparison-new`. Use a fresh output directory and a short temporary-directory path for Chromium. The next visual test is the grip, claw highlights and fallen outline during a normal-speed turn, without lifting the room exposure.
