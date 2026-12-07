# Status 222 · How the column gold catches the torch

The playable columns retain their original gold. Tempered gold softened the white streak that appears as the eighth king comes into view. It narrowed the amber reflection compared with satin at all three angles, but still lit a larger area than the original in the two turning views. Neither trial was installed.

## Read the pictures

Start with **3906, midway through the turn**. Compare the gold immediately above the V-shaped carving: left is the original band, middle is satin and right is tempered. The carving itself has the same weathered finish in every panel. The last picture shows how the gold reads alongside the king.

- [3905 · Gold as the King Comes into View](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203905%20-%20Gallery%20-%20Gold%20as%20the%20King%20Comes%20into%20View%20-%201080x390.jpg) — matched crops at tick 288
- [3906 · Gold Midway through the Turn](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203906%20-%20Gallery%20-%20Gold%20Midway%20through%20the%20Turn%20-%201080x390.jpg) — matched crops at tick 305
- [3907 · Gold Facing the Eighth King](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203907%20-%20Gallery%20-%20Gold%20Facing%20the%20Eighth%20King%20-%201080x390.jpg) — matched crops at tick 355
- [3908 · The Eighth King and the Tempered Gold](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203908%20-%20Gallery%20-%20The%20Eighth%20King%20and%20the%20Tempered%20Gold%20-%20960x540.jpg) — full staged view

## A smaller glint is not always a narrower reflection

The table counts pixels on the gold bands of the two left columns (8 and 9) before JPEG compression. The brightness scale is 0–255. Above 32 measures the broad wash of light; above 50 isolates its brighter portion; above 100 isolates the strongest glints. Compare finishes within each pose, not raw counts across poses: a different amount of the shaft is visible as the player turns.

| Saved pose | Finish | Band pixels | Above 32 | Above 50 | Above 100 | Median brightness | 99th percentile |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Approach · 288 | Original | 20,871 | 1,761 | 1,057 | 463 | 8.67 | 152.42 |
|  | Satin | 20,871 | 5,731 | 1,618 | 2 | 17.64 | 68.66 |
|  | Tempered | 20,871 | 1,831 | 925 | 83 | 6.47 | 86.50 |
| Mid-turn · 305 | Original | 31,821 | 6,407 | 4,249 | 2,460 | 10.03 | 232.42 |
|  | Satin | 31,821 | 14,382 | 9,383 | 2,768 | 27.12 | 132.54 |
|  | Tempered | 31,821 | 8,021 | 5,547 | 2,369 | 9.46 | 171.92 |
| Facing the king · 355 | Original | 25,627 | 5,397 | 3,664 | 2,088 | 10.24 | 232.50 |
|  | Satin | 25,627 | 11,621 | 7,701 | 2,257 | 27.47 | 134.69 |
|  | Tempered | 25,627 | 6,690 | 4,709 | 1,971 | 9.60 | 173.35 |

At the first angle, tempered gold kept the broad reflection close to the original (1,831 versus 1,761 pixels) while reducing the bright core (83 versus 463 pixels). Mid-turn, the reflection covered 44.2% fewer pixels than satin but 25.2% more than the original. Facing the king, those differences were 42.4% fewer and 24.0% more. The first angle alone would have overstated the improvement.

## Controls and limits

This comparison used saved samples 115, 122 and 142 from the [earlier approach walk](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/main/reports/escape/gallery-ridge-status219), not a new walk. All three finishes used the same weathered carving. The satin finish had a roughness floor of 0.57 and a gold-color multiplier of 0.75; the tempered finish used 0.41 and 0.46. The first view reproduced the original-band and satin measurements of the [earlier carving and gilding test](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/main/reports/escape/gallery-band-status221).

| Tick | Carving pixels checked | Statue pixels checked | Changed in either mask | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| 288 | 23,735 | 25,346 | 0 | 8 | 60,680 |
| 305 | 31,005 | 19,249 | 0 | 10 | 64,968 |
| 355 | 24,953 | 17,927 | 0 | 11 | 64,998 |

The camera, projection, torch, exposure, geometry and draw counts matched across finishes at each pose. Switching back to the original returned exactly the same frame at all three poses. These stationary views do not establish full-route motion quality, frame rate or headset performance.

Next, soften the gallery sand ridge’s sides and its speckled edge. If another gold trial is warranted, test wear limited to patches of gold leaf rather than changing the whole band.

[Measurements and original image hashes](measurements.json) · [Capture runner](capture.cjs) · [Scene and pixel measurement](scene.js) · [Tempered material](finish.js)
