# King 1 (plinth left 1): recipe

Written Dec 21, 2026 (Mountain Time) by King 1's builder. Every figure is MEASURED on that day unless marked.

## What this folder rebuilds

The ten files of `public/assets/gallery/bay1/` that this branch changes against main `c51b3389`:
the model, the three maps, the five fire sheets and `sheets.json`. The five fire tables (`fires_*_king1.json`)
are main's own, unchanged. `manifest.json` holds the new sizes and hashes.

## The two commands

Start: the files of `public/assets/gallery/bay1/` as they are on main (`c51b3389`; the same bytes as main at
`0e3b5d5b`, the commit the scripts name). That model is the Blender build recorded in `ASSETS.md`
(branch `agent/blender-gallery-bay1`, commit `a57f55ec`, STATED there); its generated chevron sheet
`king_left1_chevron_inlay_gen.png` and that sheet's recipe stay on that branch (addendum 004, rule 13).

```
python3 pipeline/kings/king1/shape_king1.py <base dir> <work dir>
python3 pipeline/kings/king1/paint_king1.py <base dir> <work dir> <out dir>
```

- `<base dir>`: a copy of main's `public/assets/gallery/bay1/`.
- `<work dir>`: empty; takes the form and its tables.
- `<out dir>`: holds an empty `maps/` folder; takes the ten files.
- Tools: Python 3.14.8, numpy 2.5.5, scipy 1.18.1, Pillow 13.0.0. No Blender, no picture generator, no network.
- Time: 11 s for the first command, about one minute for the second. Memory in use on the machine at the highest reading taken: 3.7 GB (1.0 GB before the run).

## Proof

Run on Dec 21, 2026 from main's files: all ten files came out byte for byte as they lie on this branch.

| File | sha256 |
| --- | --- |
| `king_left1.glb` (66,456 triangles, 2,808,912 bytes) | `314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a` |
| `maps/king_left1_albedo.png` | `a0848a6836a1c4ff84784f1c5fb3f13f0a0fb9dcae6a0581a80ab87488647685` |
| `maps/king_left1_normal.png` | `f115a538230f7cadf7147ea3f7c95ee53fd5c937c23858f7eec80fcc9b29e8dc` |
| `maps/king_left1_orm.png` | `4751237252aafaba9ddf6cbd71cf55e43bd0834e909d3b2596666d14c1d1025f` |
| `fires_left2_king1.png` | `3f7c94cee67811253968ed9e9a1680ef24cdb03bb4c5aeab9684584ede8132bc` |
| `fires_left3_king1.png` | `afc2fec0719685b83725c1d32f8afa00e08d2cae9be9c1ffd8054c06bb51cb06` |
| `fires_left4_king1.png` | `ff8ae5fc97669d6f28ae83b434eeae5ca05e5e82b7d1c9b42cc422497e54a802` |
| `fires_right2_king1.png` | `244189955b14ea9e30d931e7e8c1eb0b6af7d9fc22c23e8a99c083b6f55d359a` |
| `fires_right3_king1.png` | `81d076ccd7a6c58c8c9695769970c874e8401a1e9f990866c94ad37027c58248` |
| `sheets.json` | `af521800e4cf7e7828a5f0d201166c7e0ece8ba1e6e231830eddb4cb8ef13e7c` |

## The other scripts here

- `k1lib.py`: the shared reader and writer of the model file.
- `measure_td.py`, `measure_king1.py`: ratios read by code from the design sheet T-D and from the model. They draw nothing.
- `satin_king1.py`, `lipchin_king1.py`, `upperlip_king1.py`, `fists_king1.py`, `fingers_king1.py`, `fistgold_king1.py`,
  `fistform_king1.py`, `fistmaps_king1.py`, `handbuild_king1.py`, `fistgaps_king1.py`: trials of rounds 26 to 32.
  None is installed; none takes part in the two commands above.

## Not here

The trial map sets of round 30 (`trial30/`) stay on branch `agent/king1-round34` at `1b0c49c2`.
