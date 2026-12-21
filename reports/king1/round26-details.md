# King 1, round 26: details

Rows stay `stand-in`. Numbers below are copied by code from the logs in `reports/king1/round26-logs/`. Words: MEASURED = read by code from the mesh, the maps, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established. Times are Mountain Time, Sunday December 6, 2026. The working notes, in the order things happened, are `reports/king1/round26-notes.md`.

## What the round asked, and what was done

- Round 25's A, B and C and its finish diagnostics are kept: no commit of this round touches the mesh, a map, `left_1` or a round-25 file; `agent/king1-proofs-round25` still points at `0c9759e8`.
- `origin/main` was merged first (no rebase). The original was drawn anew after the merge, because the merged code changes the picture a little (head camera: 11.0% of pixels differ from round 25's still, mean 0.065 levels, largest 53), so round 25's stills are not mixed into this round's comparisons.
- A selective satin candidate on the frozen step-C mesh: temples, nose bridge, lips and chin only, peak roughness 0.45 (the face evidence of round 25), feathered to nothing at the region edges. Crowns, armour, stripes and painted inlays are not touched (shown below on the maps and on the stills).
- Compared with the original at fixed rig, lights and cameras: head, three-quarter and gallery cameras; a stronger 0.52 was rendered for comparison only.
- Three-quarter turn and fists shown in clay and in gold.
- Whether the face still reads as metal at the gallery camera: measured against clay and against the untouched body gold; then read against T-D and `kit/04-LOOK.md`.
- The hard line under the mouth: shape or material.
- One independent trial on the shared architecture as merged: the active mesh at the engine's own close view, and the eye and skin material as loaded.
- No new K7 bake, no write to shared main, no audio, no paid call. No geometry work; it is listed apart.
- The candidate is NOT installed. It is offered as a sheet on the proof branch and as a script on the work branch.

## Commits and refs

Work branch `agent/king1-robe-crown` (my own; never merged into `main` by me; no force push):
- `3fb56ef3` merge of `origin/main` at `426fe304` (first step; no rebase)
- `a7a99060` the candidate's script `pipeline/kings/king1/satin_king1.py` (no `bpy`; reads the mesh and maps, writes copies elsewhere), notes, first diagnostics
- notes, reports and logs: `2870aba5`, `76fac5b7`, `4e9a61b4`, `94426f97`, `b1f0a3e4`, `6d3f9eb8`, and this file's own commit
No commit of this round changes the mesh, a map, the manifest, `left_1` or any file the engine loads. The candidate is not installed.
Proof ref (pictures and the candidate sheet, never merged): `agent/king1-proofs-round26`. Earlier rounds' refs untouched: `agent/king1-proofs-round23` = `5a311a54`, `agent/king1-proofs-round24` = `51534774`, `agent/king1-proofs-round25` = `0c9759e8`.

## The candidate: what the script changes (MEASURED on the maps)

`pipeline/kings/king1/satin_king1.py <glb> <maps in> <maps out> [peak]` reads the frozen mesh (step C, glb sha256 314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a) and the installed maps and writes changed copies elsewhere; it writes nothing into `public/assets`. Only the roughness channel of the roughness sheet changes, only on the skin piece, only on metal texels, and only inside four soft-edged regions (temples, nose bridge, lips, chin). Its own log for the candidate (peak 0.45):

```
{
 "what": "pipeline/kings/king1/satin_king1.py",
 "peak_roughness": 0.45,
 "face_median_roughness8": 79.0,
 "lift8_at_peak": 35.75,
 "skin_piece_vertices": 14279,
 "head_triangles_laid": 7828,
 "head_texels_laid": 140911,
 "texels_changed": 37981,
 "changed_per_channel_R_G_B": [
  0,
  37981,
  0
 ],
 "largest_change8": 36,
 "not_metal_texels_in_the_places (left alone)": 121,
 "changed_texels_on_another_part (must be 0)": 0,
 "places": {
  "temples": {
   "texels over half weight": 5919,
   "texels touched": 9771,
   "roughness before median / p5 / p95": [
    0.302,
    0.271,
    0.435
   ],
   "roughness after median / p5 / p95": [
    0.431,
    0.376,
    0.569
   ]
  },
  "nose bridge": {
   "texels over half weight": 4473,
   "texels touched": 7994,
   "roughness before median / p5 / p95": [
    0.369,
    0.267,
    0.533
   ],
   "roughness after median / p5 / p95": [
    0.486,
    0.38,
    0.667
   ]
  },
  "lips": {
   "texels over half weight": 7826,
   "texels touched": 11956,
   "roughness before median / p5 / p95": [
    0.29,
    0.212,
    0.439
   ],
   "roughness after median / p5 / p95": [
    0.416,
    0.349,
    0.573
   ]
  },
  "chin": {
   "texels over half weight": 10730,
   "texels touched": 15844,
   "roughness before median / p5 / p95": [
    0.294,
    0.227,
    0.459
   ],
   "roughness after median / p5 / p95": [
    0.427,
    0.357,
    0.584
   ]
  }
 },
 "sha256": {
  "glb before": "314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a",
  "glb after": "314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a",
  "orm in": "4751237252aafaba9ddf6cbd71cf55e43bd0834e909d3b2596666d14c1d1025f",
  "orm out": "3194db8346900212e1f693d1448d9d2f6c2325ab4bf5b263f5220760100854b4",
  "albedo out": "a0848a6836a1c4ff84784f1c5fb3f13f0a0fb9dcae6a0581a80ab87488647685",
  "normal out": "f115a538230f7cadf7147ea3f7c95ee53fd5c937c23858f7eec80fcc9b29e8dc"
 }
}
```

For the stronger comparison (peak 0.52):
```
{
 "what": "pipeline/kings/king1/satin_king1.py",
 "peak_roughness": 0.52,
 "face_median_roughness8": 79.0,
 "lift8_at_peak": 53.599999999999994,
 "skin_piece_vertices": 14279,
 "head_triangles_laid": 7828,
 "head_texels_laid": 140911,
 "texels_changed": 38405,
 "changed_per_channel_R_G_B": [
  0,
  38405,
  0
 ],
 "largest_change8": 54,
 "not_metal_texels_in_the_places (left alone)": 121,
 "changed_texels_on_another_part (must be 0)": 0,
 "places": {
  "temples": {
   "texels over half weight": 5919,
   "texels touched": 9771,
   "roughness before median / p5 / p95": [
    0.302,
    0.271,
    0.435
   ],
   "roughness after median / p5 / p95": [
    0.502,
    0.42,
    0.631
   ]
  },
  "nose bridge": {
   "texels over half weight": 4473,
   "texels touched": 7994,
   "roughness before median / p5 / p95": [
    0.369,
    0.267,
    0.533
   ],
   "roughness after median / p5 / p95": [
    0.553,
    0.424,
    0.737
   ]
  },
  "lips": {
   "texels over half weight": 7826,
   "texels touched": 11956,
   "roughness before median / p5 / p95": [
    0.29,
    0.212,
    0.439
   ],
   "roughness after median / p5 / p95": [
    0.482,
    0.412,
    0.643
   ]
  },
  "chin": {
   "texels over half weight": 10730,
   "texels touched": 15844,
   "roughness before median / p5 / p95": [
    0.294,
    0.227,
    0.459
   ],
   "roughness after median / p5 / p95": [
    0.494,
    0.424,
    0.651
   ]
  }
 },
 "sha256": {
  "glb before": "314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a",
  "glb after": "314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a",
  "orm in": "4751237252aafaba9ddf6cbd71cf55e43bd0834e909d3b2596666d14c1d1025f",
  "orm out": "d3f57df7c41b7b1780a12c492ad818b4ba28c9a25340f907049e9380ff569454",
  "albedo out": "a0848a6836a1c4ff84784f1c5fb3f13f0a0fb9dcae6a0581a80ab87488647685",
  "normal out": "f115a538230f7cadf7147ea3f7c95ee53fd5c937c23858f7eec80fcc9b29e8dc"
 }
}
```

## Original against candidate against the stronger comparison, head camera (MEASURED)

Regions are boxes in the world laid into each still through its own camera record. L* = lightness; spread = 95th less 5th percentile; edge = mean L* step per pixel; hard% = pixels over 6 L* per pixel; moved = share of the gold's edge excess over clay that the state takes off. S45 = the candidate, S52 = the comparison.

```
between the brows (2640 pixels)
  state            L* spread   edge  hard%  moved
  clay           51.3   12.6   0.56   0.00       
  gold           59.6   51.6   2.74   7.80       
  S45            58.5   37.9   1.59   0.00   0.53
  S52            56.4   31.0   1.24   0.00   0.69
along the nose (9834 pixels)
  state            L* spread   edge  hard%  moved
  clay           51.5   11.4   0.66   0.00       
  gold           50.2   48.0   3.06  14.07       
  S45            51.0   42.0   2.36   5.63   0.29
  S52            50.7   38.7   2.00   3.84   0.44
under the mouth (6840 pixels)
  state            L* spread   edge  hard%  moved
  clay           56.8    7.6   0.27   0.00       
  gold           70.9   40.4   1.88   2.62       
  S45            70.5   29.4   1.25   0.18   0.39
  S52            68.0   21.6   0.92   0.00   0.60
lips (4896 pixels)
  state            L* spread   edge  hard%  moved
  clay           52.0   18.2   0.95   0.31       
  gold           53.0   58.3   4.13  25.27       
  S45            53.5   57.2   3.75  21.79   0.12
  S52            53.4   55.6   3.33  16.97   0.25
temples (lifted) (8184 pixels)
  state            L* spread   edge  hard%  moved
  clay           54.0   13.0   0.30   0.00       
  gold           49.9   54.4   1.52   6.56       
  S45            49.2   46.5   1.18   4.14   0.28
  S52            48.6   41.3   1.01   2.35   0.42
chin (lifted) (7920 pixels)
  state            L* spread   edge  hard%  moved
  clay           55.3   10.1   0.35   0.00       
  gold           64.5   57.7   2.06   2.61       
  S45            64.6   53.2   1.60   0.44   0.27
  S52            62.9   47.0   1.31   0.00   0.44
forehead (not lifted) (8184 pixels)
  state            L* spread   edge  hard%  moved
  clay           53.1    9.9   0.26   0.00       
  gold           60.7   40.4   1.71   5.29       
  S45            61.0   37.7   1.67   5.29   0.03
  S52            61.1   35.7   1.64   5.27   0.05
cheek to jaw (not lifted) (32736 pixels)
  state            L* spread   edge  hard%  moved
  clay           54.2   34.6   0.49   1.33       
  gold           53.8   64.7   1.35   1.74       
  S45            53.7   61.8   1.33   1.63   0.02
  S52            53.5   59.2   1.32   1.47   0.03
```

## Does the face still read as metal? Gallery camera, then head camera (MEASURED)

highlight = 99th over 50th percentile of linear light (a mirror-like metal holds small bright highlights far over its middle tone; clay does not); kept = share of the unchanged gold's highlight ratio over clay's that a state keeps.

```
view front, 2.56 mm to the pixel at the face
face (11352 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 46.3   53.0   60.9   62.0       1.45    31.2   0.86   0.01       
  original             28.7   55.0   82.7   91.1       3.43    44.9   4.29  24.12   1.00
  S45                  28.8   55.6   80.2   88.8       3.14    45.3   3.88  19.65   0.85
  S52                  28.8   55.3   78.6   87.8       3.08    45.6   3.65  17.43   0.82
temples (1056 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 47.2   53.6   61.0   63.1       1.47    29.6   0.65   0.00       
  original             27.7   54.0   74.4   78.4       2.45    39.1   2.88  14.96   1.00
  S45                  29.2   52.1   71.4   73.1       2.24    38.7   2.12  11.65   0.79
  S52                  30.0   51.0   68.1   70.3       2.14    39.4   1.82   7.86   0.68
nose bridge (774 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 45.3   49.6   53.9   56.2       1.33    30.0   1.14   0.00       
  original             32.2   44.2   67.0   74.9       3.43    42.8   4.56  28.55   1.00
  S45                  34.2   45.8   62.7   64.9       2.24    44.2   3.46  13.57   0.43
  S52                  35.1   45.9   58.8   60.7       1.90    44.5   2.86   5.43   0.27
lips (468 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 42.9   50.9   57.4   59.3       1.43    30.2   1.94   0.00       
  original             21.6   55.3   76.3   88.5       3.15    45.6   8.47  65.38   1.00
  S45                  21.5   54.3   74.1   84.3       2.90    46.2   7.73  58.97   0.85
  S52                  21.5   51.0   71.4   77.2       2.70    46.5   6.81  54.49   0.74
chin (920 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 50.0   55.1   60.2   61.0       1.27    33.6   0.83   0.00       
  original             45.6   67.2   85.7   92.0       2.19    48.8   4.45  25.43   1.00
  S45                  51.2   65.9   81.4   87.4       2.01    48.7   3.38  14.57   0.80
  S52                  51.7   63.4   75.7   81.4       1.84    48.7   2.61   8.26   0.62
cheeks (not lifted) (1400 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 46.8   53.7   61.7   62.1       1.41    30.0   0.44   0.00       
  original             32.4   53.1   74.7   76.6       2.40    43.5   2.35   2.36   1.00
  S45                  32.4   53.1   74.7   76.6       2.40    43.5   2.35   2.36   1.00
  S52                  32.4   53.2   74.7   76.6       2.40    43.5   2.35   2.36   1.00
forehead middle (not lifted) (560 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 49.7   53.3   58.1   58.5       1.24    33.9   0.35   0.00       
  original             47.7   72.0   88.4   90.0       1.75    49.0   2.91   8.04   1.00
  S45                  47.7   71.3   84.5   86.3       1.61    49.6   2.57   1.07   0.73
  S52                  47.7   70.9   82.7   84.6       1.55    49.9   2.48   1.25   0.61
neck and chest (not lifted) (6688 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 44.4   45.7   62.8   66.0       2.35    27.8   0.89   2.80       
  original             21.8   41.7   70.2   80.4       4.66    45.7   3.47  14.47   1.00
  S45                  21.8   41.7   70.2   80.4       4.66    45.7   3.47  14.47   1.00
  S52                  21.8   41.7   70.2   80.4       4.66    45.7   3.47  14.47   1.00
fists and forearms (not lifted) (33235 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 43.5   60.7   65.9   67.0       1.27    27.3   0.70   1.96       
  original             12.0   52.1   80.4   89.7       3.74    43.4   2.64   7.32   1.00
  S45                  12.0   52.1   80.4   89.7       3.74    43.4   2.64   7.32   1.00
  S52                  12.0   52.1   80.4   89.7       3.74    43.4   2.64   7.32   1.00
```
```
view head, 0.90 mm to the pixel at the face
face (90750 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 46.9   54.2   61.7   62.8       1.41    32.0   0.42   0.14       
  original             29.0   57.6   85.7   93.0       3.25    45.1   2.23   6.63   1.00
  S45                  29.2   58.2   82.8   89.3       2.85    45.6   1.99   4.84   0.78
  S52                  29.4   58.0   80.6   88.0       2.77    45.9   1.86   4.16   0.74
temples (8184 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 48.1   54.7   61.0   62.3       1.36    30.1   0.30   0.00       
  original             27.4   52.8   81.8   91.4       3.79    36.5   1.52   6.56   1.00
  S45                  28.4   51.8   74.9   82.2       3.04    38.1   1.18   4.14   0.69
  S52                  29.9   51.3   71.2   75.1       2.48    39.3   1.01   2.35   0.46
nose bridge (6100 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 46.1   51.5   56.8   57.8       1.31    31.2   0.63   0.00       
  original             32.7   49.2   77.7   85.7       3.79    44.4   3.01  13.69   1.00
  S45                  36.5   52.3   72.6   79.3       2.72    46.3   2.09   2.64   0.57
  S52                  37.9   52.4   68.7   73.9       2.28    46.9   1.62   0.57   0.39
lips (3800 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 42.3   53.5   58.8   60.3       1.32    32.1   1.07   0.39       
  original             24.6   56.7   85.7   90.7       3.16    44.6   4.75  30.03   1.00
  S45                  24.0   58.1   81.5   86.4       2.64    45.1   4.24  26.34   0.72
  S52                  23.6   58.1   76.2   81.1       2.26    46.3   3.71  20.95   0.51
chin (7392 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 49.5   55.6   59.5   60.0       1.19    34.2   0.35   0.00       
  original             34.6   64.9   91.7   93.7       2.49    47.2   2.07   2.64   1.00
  S45                  33.6   66.4   85.9   89.4       2.09    47.8   1.60   0.46   0.69
  S52                  33.6   64.8   80.1   83.6       1.87    48.3   1.30   0.00   0.52
cheeks (not lifted) (10890 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 49.7   55.1   62.8   63.1       1.38    31.5   0.18   0.00       
  original             37.4   65.8   80.5   81.8       1.71    46.5   1.36   0.07   1.00
  S45                  37.4   65.8   80.5   81.8       1.71    46.5   1.36   0.07   1.00
  S52                  37.4   65.8   80.5   81.8       1.71    46.5   1.36   0.07   1.00
forehead middle (not lifted) (4368 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 49.9   54.0   58.4   58.9       1.23    34.3   0.12   0.00       
  original             45.6   67.4   85.4   89.3       2.01    49.5   1.08   0.00   1.00
  S45                  46.1   67.9   79.7   84.3       1.71    50.1   0.95   0.00   0.62
  S52                  46.3   68.0   77.1   84.0       1.69    50.3   0.90   0.00   0.59
neck and chest (not lifted) (54718 pixels)
  state                  L5    L50    L95    L99  highlight  chroma   edge  hard%   kept
  clay                 43.9   46.1   62.9   65.6       2.27    27.8   0.41   2.53       
  original             20.5   43.0   72.0   81.0       4.45    47.7   2.55   7.67   1.00
  S45                  20.5   43.0   72.0   81.0       4.45    47.7   2.55   7.67   1.00
  S52                  20.5   43.0   72.0   81.0       4.45    47.7   2.55   7.67   1.00
```

Reading. MEASURED: at the gallery camera the candidate's face keeps 0.85 of the original gold's highlight ratio over clay (3.14 against 3.43; clay 1.45), its chroma is unchanged (45.3 against 44.9; clay 31.2), and the cheeks, neck and chest, fists and forearms are pixel-equal to the original. The nose bridge alone falls to 2.24 (keeps 0.43), still well over clay's 1.33. STATED (own crops at native size): the face reads as the same gold as the body at the head, three-quarter and gallery cameras; no border shows between lifted and untouched gold. At 0.52 the nose bridge (1.90) and the chin (1.84) begin to read as paler, flatter patches, and at the three-quarter camera the temple shows as a dull upright band beside the eye; 0.45 is the most I would offer.

## The engine's own gallery camera, `gallery.look` (MEASURED; the reading of the picture is STATED)

```
face: 2817 triangles facing the camera, 6314 pixels, rows 252..370 cols 242..332, 4.31 m away, 3.38 mm to the pixel
  clay         L*  15.2 / 25.3 / 37.4 / 48.0  highlight 3.71  chroma 0.0  edge 1.52  hard%  4.70
  original     L*  24.6 / 49.4 / 84.2 / 89.3  highlight 4.17  chroma 45.1  edge 4.54  hard% 24.80
  S45          L*  25.0 / 50.1 / 81.0 / 88.4  highlight 3.94  chroma 45.8  edge 4.21  hard% 21.27
head, band foot to chin: 4028 triangles facing the camera, 16316 pixels, rows 231..392 cols 180..332, 4.30 m away, 3.37 mm to the pixel
  clay         L*  15.6 / 28.4 / 56.7 / 62.1  highlight 5.43  chroma 0.0  edge 1.42  hard%  4.30
  original     L*  18.0 / 38.9 / 76.0 / 87.5  highlight 6.70  chroma 40.7  edge 3.39  hard% 16.77
  S45          L*  18.1 / 40.0 / 73.5 / 85.6  highlight 5.98  chroma 41.3  edge 3.17  hard% 14.27
neck and chest (not lifted): 340 triangles facing the camera, 3579 pixels, rows 370..457 cols 228..319, 4.28 m away, 3.35 mm to the pixel
  clay         L*  24.9 / 34.5 / 45.6 / 56.4  highlight 2.95  chroma 0.0  edge 1.13  hard%  5.14
  original     L*  23.0 / 41.9 / 61.2 / 66.0  highlight 2.84  chroma 42.7  edge 3.99  hard% 19.53
  S45          L*  23.0 / 41.9 / 61.2 / 66.0  highlight 2.84  chroma 42.7  edge 3.99  hard% 19.53
fists and forearms (not lifted): 2089 triangles facing the camera, 14150 pixels, rows 486..618 cols 192..428, 4.28 m away, 3.35 mm to the pixel
  clay         L*  12.7 / 29.3 / 65.5 / 70.4  highlight 6.93  chroma 0.0  edge 1.46  hard%  3.27
  original     L*  21.5 / 53.0 / 73.6 / 80.7  highlight 2.75  chroma 43.4  edge 2.39  hard%  6.15
  S45          L*  21.5 / 53.0 / 73.6 / 80.7  highlight 2.75  chroma 43.4  edge 2.39  hard%  6.15
face, S45 keeps 0.89 of the original gold's edge over clay's
head, band foot to chin, S45 keeps 0.89 of the original gold's edge over clay's
neck and chest (not lifted), S45 keeps 1.00 of the original gold's edge over clay's
fists and forearms (not lifted), S45 keeps 1.00 of the original gold's edge over clay's
S45 against original: inside the head's mask (3 pixels wider) 7198 of 18025 pixels differ, largest 53 levels, mean 3.34; outside it 416 of 4143575 differ, largest 21, over 2 levels: 25
```

Reading. The engine's own gallery camera `gallery.look` (the look-sample camera of `world/layout.json`: position 0, -2.014, -71.277; looking at 0, -0.918, -81.217; 61.84 degrees), drawn by the shared still tool `tools/still.mjs` at the film tier: the engine's clay view `gallery.look.clay`, the original, and the candidate's maps swapped in (put back by `git checkout`; codes 55835488e64d for the original, f0ffab597ad9 for the candidate). King 1 stands at the picture's left, seen from below at a three-quarter angle. MEASURED: the candidate's face keeps 0.89 of the gold's edge over clay's (clay 1.52, original 4.54, candidate 4.21), its light spread stays 56.0 against 59.6 (clay 22.2), its chroma 45.8 against 45.1; neck, chest, fists and forearms are equal to the original in every number. In this camera's torch light the clay's own highlight ratio is high (face 3.71; fists 6.93), so that ratio does not tell metal from clay here. STATED (own crops): the candidate's face reads as gold metal at this camera, with the cheek's bright highlight held; the change from the original is slight. Outside the head 416 of 4,143,575 pixels differ, 25 of them by more than 2 levels (largest 21), in thin upright strips far from King 1 (rows 701 to 894; columns 614 to 621, 888 to 890, 1829, 2098 to 2103), where the wall torches stand in the picture (STATED). UNKNOWN what they are; the two stills come from two builds, and this may be the same small unsteadiness the freshness check trips on.

## Everything outside the head, picture against picture (MEASURED)

```
front S45: inside the head box (rows 300-475, cols 1270-1450) 10087 pixels differ, largest 63 levels; outside it 127 of 4130100 differ, largest 1, over 2 levels: 0
front S52: inside the head box (rows 300-475, cols 1270-1450) 10770 pixels differ, largest 82 levels; outside it 273 of 4130100 differ, largest 1, over 2 levels: 0
head S45: inside the head box (rows 779-1290, cols 1060-1660) 74560 pixels differ, largest 79 levels; outside it 30 of 3855000 differ, largest 1, over 2 levels: 0
head S52: inside the head box (rows 779-1290, cols 1060-1660) 79157 pixels differ, largest 105 levels; outside it 47 of 3855000 differ, largest 1, over 2 levels: 0
```

## T-D's face by the same numbers (MEASURED; what it shows is STATED)

```
T-D             face         L* 5/50/95/99  29.9 / 53.7 / 94.4 / 97.5  highlight 4.32  chroma 40.1  edge 4.89  hard% 27.65  (7560 pixels)
T-D             nose bridge  L* 5/50/95/99  36.9 / 54.8 / 84.6 / 89.8  highlight 3.34  chroma 40.7  edge 3.03  hard% 11.43  (490 pixels)
T-D             lips         L* 5/50/95/99  28.7 / 63.7 / 95.8 / 97.2  highlight 2.87  chroma 41.9  edge 5.93  hard% 41.88  (308 pixels)
T-D             chin         L* 5/50/95/99  37.4 / 53.4 / 90.4 / 96.4  highlight 4.26  chroma 40.9  edge 6.27  hard% 43.59  (608 pixels)
clay            face         L* 5/50/95/99  46.3 / 52.9 / 60.9 / 62.0  highlight 1.45  chroma 31.2  edge 1.02  hard%  0.01  (7452 pixels)
clay            nose bridge  L* 5/50/95/99  45.3 / 49.6 / 53.7 / 55.3  highlight 1.28  chroma 29.9  edge 1.30  hard%  0.00  (490 pixels)
clay            lips         L* 5/50/95/99  43.4 / 51.2 / 57.6 / 59.0  highlight 1.39  chroma 30.6  edge 2.17  hard%  0.00  (290 pixels)
clay            chin         L* 5/50/95/99  49.9 / 55.1 / 59.9 / 60.9  highlight 1.27  chroma 33.5  edge 1.02  hard%  0.00  (608 pixels)
original        face         L* 5/50/95/99  28.7 / 54.8 / 82.7 / 91.1  highlight 3.47  chroma 44.8  edge 5.02  hard% 30.03  (7452 pixels)
original        nose bridge  L* 5/50/95/99  32.4 / 43.3 / 67.2 / 75.5  highlight 3.66  chroma 42.6  edge 5.26  hard% 34.49  (490 pixels)
original        lips         L* 5/50/95/99  25.1 / 54.5 / 77.2 / 88.9  highlight 3.30  chroma 46.0  edge 9.79  hard% 71.03  (290 pixels)
original        chin         L* 5/50/95/99  45.4 / 67.1 / 85.7 / 92.2  highlight 2.21  chroma 48.8  edge 5.41  hard% 33.72  (608 pixels)
candidate 0.45  face         L* 5/50/95/99  28.7 / 55.5 / 80.4 / 88.8  highlight 3.15  chroma 45.3  edge 4.56  hard% 25.87  (7452 pixels)
candidate 0.45  nose bridge  L* 5/50/95/99  34.3 / 45.5 / 62.9 / 64.6  highlight 2.26  chroma 44.1  edge 4.03  hard% 20.41  (490 pixels)
candidate 0.45  lips         L* 5/50/95/99  25.2 / 54.2 / 75.3 / 84.4  highlight 2.92  chroma 46.1  edge 8.96  hard% 68.28  (290 pixels)
candidate 0.45  chin         L* 5/50/95/99  51.3 / 65.9 / 81.5 / 87.1  highlight 2.00  chroma 48.6  edge 4.17  hard% 21.05  (608 pixels)
comparison 0.52 face         L* 5/50/95/99  28.7 / 55.2 / 78.4 / 87.7  highlight 3.09  chroma 45.5  edge 4.30  hard% 23.26  (7452 pixels)
comparison 0.52 nose bridge  L* 5/50/95/99  35.0 / 45.7 / 58.6 / 60.7  highlight 1.92  chroma 44.4  edge 3.34  hard% 11.84  (490 pixels)
comparison 0.52 lips         L* 5/50/95/99  25.2 / 52.3 / 71.7 / 78.0  highlight 2.61  chroma 46.3  edge 7.90  hard% 63.79  (290 pixels)
comparison 0.52 chin         L* 5/50/95/99  51.8 / 63.2 / 75.9 / 81.1  highlight 1.84  chroma 48.6  edge 3.24  hard% 12.99  (608 pixels)
```

Reading. T-D's first figure, scaled like for like (my gallery stills resampled to T-D's 3.15 mm to the pixel). MEASURED: T-D's face holds a higher highlight ratio than mine (4.32 against 3.47 original, 3.15 candidate); T-D's nose bridge 3.34 against my 3.66 original and 2.26 candidate; T-D's chin 4.26 against my 2.21 and 2.00. The whole-face edge is alike (T-D 4.89, mine 5.02 original, 4.56 candidate). STATED (T-D seen at size): its face is a brushed, fine-grained gold with broad, soft-edged highlights on round shapes and no thin glint lines. `kit/04-LOOK.md` asks for gold "hammered and polished ... with hard bright highlights" and lists gold that is "brown, dull or crinkled like foil" under never. Read together, T-D does not ask for a duller face: the candidate takes thin glints off the brow, nose ridge and chin, and it also moves the face a little further from T-D's highlight. What T-D has and mine lacks is round shape under the highlight, which is geometry. This is why the candidate is offered and not installed. UNKNOWN: T-D stands in its own light with the head turned a little, and its boxes are laid by proportion (band foot row 286, under the chin row 416), so the numbers compare the kind of finish and are not a target.

## The hard line under the mouth: shape or material (MEASURED; the cause is STATED)

```
view head: box rows 1072..1182 cols 1299..1421, 0.90 mm to the pixel
state                    height  spread    peak     p90   width   hard%   sign L above L below
clay                    -0.1188    2.18    1.70    2.84    4.50     0.0   0.95    50.6    56.3
original                -0.1206    2.42    9.41   15.76    2.70    71.3   0.82    46.7    70.2
S45                     -0.1197    2.30    8.49   15.49    2.70    68.0   0.83    51.0    71.3
S52                     -0.1197    2.22    7.23   12.99    3.60    63.9   0.84    51.4    69.5
  (height: of the line, metres; spread: how far the columns disagree on its height, mm; peak: mean over columns of the strongest step, L* per pixel; width: mm at half strength; sign: share of columns lighter below)
up-down step profile by height, r against clay: original 0.84 S45 0.91 S52 0.93
middle strip (20 mm either side), per 4 mm of height: front x; shading normal pitch (deg up from level); flat triangle pitch; mirror direction from this camera (deg up from level)
  y -0.104  x -3.5529  shading  +31.8  flat  +32.9  mirror  +60.6  (12 triangles)
  y -0.108  x -3.5513  shading   +5.4  flat   +7.8  mirror   +7.8  (12 triangles)
  y -0.112  x -3.5516  shading  -26.5  flat  -33.8  mirror  -56.0  (16 triangles)
  y -0.116  x -3.5512  shading  +36.0  flat  +47.6  mirror  +68.8  (16 triangles)
  y -0.120  x -3.5474  shading  +12.0  flat   +2.9  mirror  +20.9  (4 triangles)
  y -0.124  x -3.5489  shading   -3.0  flat   -4.8  mirror   -9.2  (4 triangles)
  y -0.128  x -3.5503  shading  -21.2  flat  -26.8  mirror  -45.7  (4 triangles)
  y -0.132  x -3.5521  shading  -25.5  flat  -31.4  mirror  -54.3  (4 triangles)
  y -0.136  x -3.5549  shading  -23.8  flat  -26.6  mirror  -51.0  (4 triangles)
  y -0.140  x -3.5568  shading  -18.9  flat  -22.6  mirror  -41.2  (4 triangles)
  y -0.144  x -3.5608  shading  -12.2  flat  -11.0  mirror  -27.9  (2 triangles)
  y -0.148  x -3.6562  shading  +79.2  flat  +76.6  mirror  +25.1  (6 triangles)
  y -0.152  x -3.6368  shading  +72.1  flat  +60.6  mirror  +39.2  (6 triangles)
  y -0.156  x -3.5575  shading   +4.3  flat   +7.1  mirror   +5.1  (4 triangles)
  y -0.160  x -3.5581  shading   +5.5  flat   +7.9  mirror   +7.4  (4 triangles)
  y -0.164  x -3.5556  shading   +5.4  flat   +7.8  mirror   +7.1  (6 triangles)
  y -0.168  x -3.5557  shading   +0.8  flat   +0.7  mirror   -2.1  (4 triangles)
  y -0.172  x -3.5573  shading   -1.9  flat   -3.4  mirror   -7.6  (4 triangles)
  y -0.176  x -3.5565  shading   -7.6  flat   -5.5  mirror  -19.0  (8 triangles)
  y -0.180  x -3.5565  shading  -16.4  flat  -17.0  mirror  -36.8  (4 triangles)
  y -0.184  x -3.5585  shading  -22.9  flat  -27.1  mirror  -49.7  (6 triangles)
  y -0.188  x -3.5619  shading  -26.6  flat  -28.9  mirror  -57.0  (6 triangles)
  y -0.192  x -3.5643  shading  -31.2  flat  -34.2  mirror  -66.4  (10 triangles)
  y -0.196  x -3.5680  shading  -41.9  flat  -36.3  mirror  -87.9  (12 triangles)
  y -0.200  x -3.5753  shading  -66.3  flat  -75.1  mirror  -43.4  (12 triangles)
  y -0.204  x -3.5941  shading  -71.8  flat  -80.8  mirror  -32.3  (8 triangles)
  y -0.208  x -3.6115  shading  -66.5  flat  -72.4  mirror  -42.9  (2 triangles)
  y -0.212  x -3.6233  shading  -59.7  flat  -64.5  mirror  -56.5  (4 triangles)
  y -0.220  x -3.6349  shading  -48.7  flat  -45.1  mirror  -78.3  (2 triangles)
fastest turn of the shading normal: 22.8 deg per mm between y -0.144 and -0.148 (pitch -12.2 to +79.2); mirror direction there -27.9 to +25.1
edges under the mouth whose two triangles meet at over 20 degrees: 44 of 564
   76.2 deg  y -0.1540  off middle -0.0000  x -3.6781  length 39.2 mm  edge-on or turned away  runs up-down
   50.9 deg  y -0.1230  off middle -0.0420  x -3.6519  length 60.6 mm  edge-on or turned away  runs across
   50.9 deg  y -0.1230  off middle +0.0420  x -3.6519  length 60.6 mm  edge-on or turned away  runs across
   47.3 deg  y -0.1189  off middle +0.0112  x -3.5484  length 10.6 mm  faces the camera  runs across
   47.2 deg  y -0.1189  off middle -0.0114  x -3.5484  length 10.5 mm  faces the camera  runs across
   46.3 deg  y -0.1192  off middle +0.0032  x -3.5454  length 6.8 mm  faces the camera  runs across
   46.3 deg  y -0.1192  off middle -0.0035  x -3.5455  length 6.7 mm  faces the camera  runs across
   37.7 deg  y -0.1501  off middle -0.0000  x -3.6391  length 40.7 mm  edge-on or turned away  runs up-down
   34.5 deg  y -0.1178  off middle +0.0198  x -3.5542  length 10.4 mm  faces the camera  runs across
   34.5 deg  y -0.1178  off middle -0.0199  x -3.5542  length 10.3 mm  faces the camera  runs across
   28.0 deg  y -0.1385  off middle -0.0001  x -3.5524  length 12.9 mm  faces the camera  runs up-down
   26.9 deg  y -0.1520  off middle -0.0055  x -3.6524  length 18.2 mm  edge-on or turned away  runs across
   26.9 deg  y -0.1520  off middle +0.0055  x -3.6524  length 18.2 mm  edge-on or turned away  runs across
   26.7 deg  y -0.1497  off middle -0.0000  x -3.5553  length 11.0 mm  faces the camera  runs up-down
   26.7 deg  y -0.1971  off middle -0.0296  x -3.5807  length 14.4 mm  faces the camera  runs across
   26.7 deg  y -0.1971  off middle +0.0296  x -3.5807  length 14.4 mm  faces the camera  runs across
   26.0 deg  y -0.1969  off middle +0.0053  x -3.5648  length 10.8 mm  faces the camera  runs across
   26.0 deg  y -0.1969  off middle -0.0053  x -3.5648  length 10.8 mm  faces the camera  runs across
   25.3 deg  y -0.1956  off middle -0.0000  x -3.5630  length 3.7 mm  faces the camera  runs up-down
   24.7 deg  y -0.1987  off middle +0.0180  x -3.5727  length 14.1 mm  faces the camera  runs across
   24.7 deg  y -0.1987  off middle -0.0180  x -3.5727  length 14.1 mm  faces the camera  runs across
   24.6 deg  y -0.1944  off middle -0.0402  x -3.5897  length 14.0 mm  faces the camera  runs across
   24.6 deg  y -0.1749  off middle -0.0000  x -3.5538  length 6.5 mm  faces the camera  runs up-down
   24.6 deg  y -0.1944  off middle +0.0402  x -3.5897  length 14.0 mm  faces the camera  runs across
   24.1 deg  y -0.1630  off middle -0.0000  x -3.5538  length 4.5 mm  faces the camera  runs up-down
   23.4 deg  y -0.1580  off middle -0.0000  x -3.5547  length 5.7 mm  faces the camera  runs up-down
   23.3 deg  y -0.1251  off middle -0.0058  x -3.5464  length 12.3 mm  faces the camera  runs across
   22.9 deg  y -0.1251  off middle +0.0056  x -3.5463  length 12.5 mm  faces the camera  runs across
   22.5 deg  y -0.1283  off middle -0.0001  x -3.5469  length 10.2 mm  faces the camera  runs up-down
   22.3 deg  y -0.1439  off middle +0.0064  x -3.5567  length 13.3 mm  faces the camera  runs across
   22.3 deg  y -0.1439  off middle -0.0065  x -3.5567  length 13.3 mm  faces the camera  runs across
   22.1 deg  y -0.1905  off middle -0.0502  x -3.5983  length 13.6 mm  faces the camera  runs across
   22.1 deg  y -0.1905  off middle +0.0502  x -3.5983  length 13.6 mm  faces the camera  runs across
   21.8 deg  y -0.1981  off middle -0.0000  x -3.5647  length 2.6 mm  faces the camera  runs up-down
   21.3 deg  y -0.1948  off middle +0.0121  x -3.5654  length 4.9 mm  faces the camera  runs up-down
   21.3 deg  y -0.1948  off middle -0.0121  x -3.5654  length 4.9 mm  faces the camera  runs up-down
   21.1 deg  y -0.1913  off middle +0.0124  x -3.5633  length 5.4 mm  faces the camera  runs up-down
   21.1 deg  y -0.1913  off middle -0.0124  x -3.5633  length 5.3 mm  faces the camera  runs up-down
   21.1 deg  y -0.1912  off middle -0.0000  x -3.5604  length 6.5 mm  faces the camera  runs up-down
   20.7 deg  y -0.1465  off middle -0.0141  x -3.6665  length 41.2 mm  edge-on or turned away  runs across
   20.7 deg  y -0.1465  off middle +0.0141  x -3.6665  length 41.2 mm  edge-on or turned away  runs across
   20.4 deg  y -0.1222  off middle -0.0381  x -3.5736  length 6.4 mm  faces the camera  runs up-down
   20.3 deg  y -0.1862  off middle -0.0000  x -3.5570  length 5.7 mm  faces the camera  runs up-down
   20.3 deg  y -0.1222  off middle +0.0381  x -3.5736  length 6.4 mm  faces the camera  runs up-down
```

Reading. MEASURED: the line is a thin light rim just under the lips' parting. It is there in clay at the same height (-0.1188 m; gold -0.1206; candidate -0.1197), where its strongest step is 1.70 L* per pixel; the original gold makes it 9.41, the candidate 8.49, the 0.52 comparison 7.23. Round 25's stills of the same mesh gave 6.57 with the whole face at roughness 0.45, 4.82 at 0.60 and 8.87 with the normal relief off. On the mesh, four edges at height -0.119 (3 and 11 mm either side of the middle, 7 to 11 mm long, running across the face) fold by 46 to 47 degrees, with two more of 34.5 degrees at 20 mm either side; the shading normal swings from 26.5 degrees down at -0.112 to 36 degrees up at -0.116, within 4 mm. STATED: the cause is shape (the closed parting fold made in round 25's step C). The gold does not make the line, it makes it about 5.5 times harder than clay shows it, because a mirror-like surface turns a 4 mm swing of the normal into a jump from dark to bright. No finish in the tried range removes it: roughness 0.60 over the whole face still left 4.82, and that much already read as brass. The remedy is a later, separate geometry step. (The rows at -0.148 and -0.152 in the table are the hidden inside of the mouth, seen edge-on.)

## Fists in clay and in gold (MEASURED)

```
fists box by code: 89 points, world y -0.857..-0.714 z -0.064..0.183; rows 762..1113 cols 892..1522; 0.39 mm to the pixel
  clay     L*  53.1 /  61.0 /  65.6  highlight 1.23  edge 0.10  hard% 0.00
  gold     L*  22.6 /  54.8 /  82.2  highlight 3.29  edge 0.60  hard% 0.68
```

## The independent trial on the shared architecture as merged (MEASURED)

One trial, separate from my own still tool: `probe26.mjs` starts the engine as merged, asks for the engine's own view `gallery.king1.close` at the film tier (16 samples, code 55835488e64d) and reads the drawn scene. The full record is `round26-logs/probe26.json` (and `probe26.txt`); the still's record is `round26-logs/k1_r26p_close.json`; the picture is on the proof branch.
- Active mesh: one `bay1_king_left1` in the drawn scene, shown all the way to the root (`gallery_bay_left_1_built` / `area_7_gallery` / `desert-tomb-blockout`). Six meshes; point and triangle counts as the file; positions byte for byte those of the glb on disk; identity matrix. No other mesh with finite bounds lies in his volume (three camp meshes with empty bounds are listed by the test only). `userData.standin` true, part `gallery.gold-kings-eight-designs`.
- Material as loaded: ONE material, `bay1_king_left1_mat` (MeshStandardMaterial, colour ffffff, roughness 1, metalness 1, normal scale 0.595, environment intensity 1.45, environment map present, no light map). Albedo sRGB, normal and roughness sheets linear, 4096 squared; the three loaded sheets are pixel for pixel the committed files. The tune on it equals `left_1`; the shared satin values on it are metalness 0.86, mirrorFillGain 0.32, cavityRoughness 0.3; the program key ends `king_gold_v3 ... roughnessFloor_0.32_mirrorFill_0.68_kneeStart_0.33_kneeCeiling_2.6_cavityFloor_0.6_grainRoughness_0.02_grainColour_0.02_paintContrast_0_r8`. Two programs were compiled for it, each used once.
- Eyes: two eye-ball pieces (182 points each) inside the gold part, on the same material. Their texels: albedo (183, 154, 82), flat normal, roughness 0.35, metal 0.90. No iris and no white is painted: the eyes are plain gold.
- Skin, roughness as loaded at picked points: cheek 0.29, between the brows 0.33, nose ridge 0.26, lower lip 0.20, chin 0.21, temple 0.31, eyelid 0.30, neck 0.38; metal 0.90 (one forehead point 0.76). The shader then holds roughness at no less than the floor 0.32.

## Later geometry work, kept apart from the finish (proposals; none done this round)

None of this was done. Each would be its own commit, shown in clay before gold, with the finish held fixed.
1. The lip rim under the parting: spread the 46 to 47 degree fold at height -0.119 over more edges, so the gold has no single mirror line there (MEASURED cause, above).
2. The nose tip and the nostril wings: hard marks stay there under the candidate (STATED from the stills; their shape was not measured this round, UNKNOWN).
3. The cheek's plane edge that shows at the three-quarter camera (STATED from the stills).
4. The forearms and fists: wide flat planes in clay (MEASURED edge 0.10) that the gold turns into banded reflections (0.60).
5. The jaw-to-neck line (STATED from the stills).
No thinner neck and no new costume is proposed.

## Render budget (each film still counted before it was started)

Rule used: free disk less 40 MB for each still must stay at or over a 1,500 MB reserve, or the session is not started; a watcher stops the job under 1,000 MB. One render job at a time. For the last three stills (the engine's gallery camera) the allowance was 25 MB a still: the largest dip per still measured in round 25, and this round's sessions dipped by 11 to 15 MB a still, build included. Lowest free disk seen in the round: 1,551 MB.
```
00:03:45 clay started (head,head34,hands,front): free 1713 MB, peak allowed 40 MB x 4 stills, left at the worst 1553 MB (reserve 1500 MB)
00:10:26 clay ended: free 1690 MB
00:10:26 gold started (head,head34,hands,front): free 1690 MB, peak allowed 40 MB x 4 stills, left at the worst 1530 MB (reserve 1500 MB)
00:17:05 gold ended: free 1662 MB
00:17:08 probe started: free 1662 MB, peak allowed 40 MB x 1 stills, left at the worst 1622 MB (reserve 1500 MB)
00:19:26 probe ended: free 1646 MB
00:19:26 S45 started: free 1646 MB, peak allowed 40 MB x 3 stills, left at the worst 1526 MB (reserve 1500 MB)
00:24:06 S45 ended: free 1620 MB
00:24:10 S52 started: free 1620 MB, peak allowed 40 MB x 3 stills, left at the worst 1500 MB (reserve 1500 MB)
00:28:48 S52 ended: free 1583 MB
00:41:10 look started: free 1568 MB, peak allowed 25 MB x 2 stills, left at the worst 1518 MB (reserve 1500 MB)
00:44:35 original ended: free 1563 MB
00:47:58 S45 ended: free 1557 MB
00:48:14 look clay started: free 1557 MB, peak allowed 25 MB x 1 still, left at the worst 1532 MB (reserve 1500 MB)
00:50:04 look clay ended: free 1556 MB
```

## Proof pictures and the candidate sheet (branch `agent/king1-proofs-round26`, never merged)

Ref `agent/king1-proofs-round26` = `5670b6cbaf6ef4ebf2c5901ace7f45d1dcf6dc08` (also the tip of `agent/king1-proofs`; read back from the remote). Pictures are native 2720 x 1530 strips or bands of the stills, side by side, unmarked. Each line: path, bytes, sha256 read back from git at that commit, and what it shows.

```
proofs/king1/round26/candidate_peak045/king_left1_orm.png  3081523 bytes  3194db8346900212e1f693d1448d9d2f6c2325ab4bf5b263f5220760100854b4  the candidate roughness sheet itself (not installed)
proofs/king1/round26/candidate_peak045/satin_log.json  1929 bytes  6d6d542049d69709a2eebd2ca023f97c0807c13ac1c90ab6ce962180831e1237  the script's own log for that sheet
proofs/king1/round26/k1_r26_engine_close_view_loaded_mesh.png  5263693 bytes  0478741594bdc0469fdf26cc8200a7ee4a70a76536063d3a4f7d7635cc8da8a2  the independent trial: the engine's own close view of the loaded mesh
proofs/king1/round26/k1_r26_engine_gallery_camera_clay_original_candidate.png  2047167 bytes  25a57d28aa38600dee2cd985afc5372940f5f7e371fa182c850e3b20c21e91d5  the engine's own gallery camera (gallery.look): clay, original, candidate
proofs/king1/round26/k1_r26_gallery_clay_original_candidate.png  2092340 bytes  9ea51c95ae3ce5d2f0b441c0860691c7af4b7cb976028a27d6a8d99f84810885  my fixed front camera (whole figure): clay, original gold, candidate
proofs/king1/round26/k1_r26_gallery_original_peak045_peak052.png  1834025 bytes  89fc30ee1d1ec1ac23c6244a16a99d05b369c2c2a460378818e3e01467588c4c  my fixed front camera: original, 0.45, 0.52
proofs/king1/round26/k1_r26_head34_clay_original_candidate.png  1935404 bytes  e2d02f80ebb938d6b62a24e036fb083d46f2e7ee444b676bbb77930567a4b4b7  three-quarter camera: clay, original gold, candidate
proofs/king1/round26/k1_r26_head34_original_peak045_peak052.png  1628037 bytes  e5d1a97a91e49b1d09e250c75272b7cf6680bcb4cdd68512f5ad64d8937d97ee  three-quarter camera: original, 0.45, 0.52
proofs/king1/round26/k1_r26_head_clay_original_candidate.png  1929265 bytes  6e62a7f8c4c3b581dab79e6215b98d73c6170bb060ffe5ea6bafd24339c3963f  head camera: clay, original gold, candidate (peak 0.45)
proofs/king1/round26/k1_r26_head_original_peak045_peak052.png  1633055 bytes  8508ae8ede7ecad58645fb62f4039dfc8441263c5a9e46bba38826552a55fa9f  head camera: original, candidate 0.45, comparison 0.52
proofs/king1/round26/k1_r26_original_fists_clay_gold.png  2064038 bytes  3d8ea51407778bc7334e318845d8b5d5cbba6935849b37724aed2e3c933feeb7  the fists, clay and gold (hands camera)
proofs/king1/round26/k1_r26_original_head_head34_clay_gold.png  2889118 bytes  d53495b09dab50930dc375f5cafb3681164800717a0c8f0edfbc7c1f8644eacf  the original after the merge: head and three-quarter, clay over gold
```

## Gates

Run on the work branch at `4e9a61b4` (the tree of every later commit differs only under `reports/king1/`). No gate was run while a render session had maps swapped in.

| gate | when | result | log |
|---|---|---|---|
| `npm run typecheck` | 12:30 AM | exit 0 | gate_r26_typecheck.log |
| `npm run dist-check` | 12:30 AM | exit 0 | gate_r26_distcheck.log |
| `npx vitest run tools/still-fresh.test.mjs` | 12:30 AM, beside my own measure jobs and a push | FAILED: "expected 1 to be +0", line 42 (one pixel) | gate_r26_fresh_loaded.log |
| the same, nothing of mine running | 12:33 AM | FAILED: "expected 1 to be +0", line 42 (one pixel), 113 s | gate_r26_fresh_alone1.log |
| the same, nothing of mine running | 12:35 AM | 1 passed, 207 s | gate_r26_fresh_alone2.log |

- MEASURED: the freshness check failed twice and held once on the same tree. The machine's load average stood near 2.5 of 4 cores with nothing of mine running.
- MEASURED: since the merge commit `3fb56ef3`, my commits change `pipeline/kings/king1/satin_king1.py` (not loaded by the engine) and files under `reports/king1/`; no file the engine loads.
- Round 24 measured the same behaviour: the file alone on a quiet machine holds, beside a busy machine it fails by one pixel at line 42. Round 25's tip held (1 passed, 207 s).
- UNKNOWN: whether the two failures come from the machine's load or from the code merged from `main` this round. The test file is not mine to change and was not changed.
- The whole suite was not run (UNKNOWN).
(Logs named here lie under `out/work/king1/`, which git ignores; their summaries are in `round26-logs/gate_r26_summary.log`, `gate_r26_fresh_alone1.sum`, `gate_r26_fresh_alone2.sum`.)

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

## Open and UNKNOWN

- Whether the candidate is wanted at all: UNKNOWN; it is the lead's and Brandon's call. T-D's face holds more highlight than mine, so I do not recommend going past 0.45, and I did not install it.
- How the candidate looks in motion and under the walker's torch: UNKNOWN (stills only, fixed light).
- The cause of the hard marks at the nose tip, nostril wings, eye corners and the three-quarter cheek edge: not measured this round, UNKNOWN.
- T-D's own light and lens are not known; the T-D numbers compare the kind of finish only.
- The eyes are plain gold with no iris painted (MEASURED). Whether they should be inlaid is not settled here.
- The whole test suite was not run this round: UNKNOWN. Only the three gates above.
- The S52 session was started with its worst case exactly at the 1,500 MB reserve (no margin over it); the lowest free disk seen in that session was 1,577 MB, and in the whole round 1,551 MB.
- The freshness check failed twice and held once on the same tree (see Gates): cause UNKNOWN.
- The 25 far pixels that differ between the two builds at the engine's gallery camera: UNKNOWN what they are.
