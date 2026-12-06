# King 1, round 37: details

Read-only handoff of round 36's hand membership. Nothing sampled again, rendered, baked, installed or changed.

## Files (branch `agent/king1-round34`)

```
2d67c735231420b03b74a613a517a29547c36ec204215602bc5763ff4bf11882  hands_king_left1.json
c6908030f66d652c9b9e3e49dc1663a7849b930870839c0a5605e02310745f09  decode_hands.py
c69338ac69f37870c47e237fec13c7ab4b4dd5cd96722619e3630c83e3aa20cb  export37.py
25d72aec0b833c3febb1b1f37e7ca1081d8d17fc596693b11170b11caf7c23f8  verify_against_round36.json
9a9964d670cb7380e53f2dc607f6735fd1b547c2651516f0625fdf3d7b593d85  decode_output.txt
```

- `reports/king1/round37-hands/hands_king_left1.json`: the proof file (3105 bytes). The model's identity, and each set as rising index ranges into primitive 0 (far hand 2,906 vertices in 24 ranges; near hand 2,921 in 26), with digests.
- `reports/king1/round37-hands/decode_hands.py`: the decoder, Python 3 standard library only. It checks the model's bytes, sha256 and git blob, expands the ranges, checks the digests and derives each hand's triangles. It writes nothing.
- `export37.py`: how the file was written (needs my ignored `geom.npz`; for the record only). `verify_against_round36.json`, `decode_output.txt`: the checks below.

To reproduce with only main and the two files:

```
git show origin/main:public/assets/gallery/bay1/king_left1.glb | python3 decode_hands.py hands_king_left1.json -
```

## Checks, MEASURED

- The decoder, run with the standard library alone on the bytes piped from `origin/main` (a1b436a35f793bcec802e45eb71f2e1cb3a56ad8): every check held.
- The decoded lists equal round 36's sets index for index (0 indices in one and not the other), for both hands. They give back round 36's recorded figures: 2,906 and 2,921 vertices, 3,069 and 3,064 triangles wholly inside, 66 and 67 rim triangles, the same boxes and centres.
- The sets taken by exact float32 second UV, with no key, equal round 36's keyed match.
- A copy with one range start moved by one fails 5 checks; my work branch's model (2,808,912 bytes) fails at once.

## The model's recorded sha256 against the bytes from main

Bytes from `origin/main:public/assets/gallery/bay1/king_left1.glb`: sha256 cf3fb0c01caa720451f59969c950c00b16bd026d5e7b0b6f69a6b0edac79effd, 2,264,724 bytes, git blob 9acc3a6a23abad469be03cc9f9b29e53fd22a702. MEASURED.

- `public/assets/gallery/bay1/manifest.json` (main): has no field named `modelSha256`. Its model entry says `sha256` cf3fb0c0…effd and `bytes` 2264724. Equal to the bytes.
- `public/assets/gallery/bay1/sheets.json` (main): `modelSha256` cf3fb0c0…effd. Equal to the bytes.
- `public/assets/gallery/architecture/king1/sheets.json`, its five `fires_*_king1.json` and `model.json` (main): `modelSha256` 875b58af6cdf586d7878dca840305de0590d00c6988233d63a22e910054ec28e, model "at 9dd1e3a", 2,210,628 bytes, 34,566 vertices. DIFFERENT from the bytes on main. MEASURED: it is the sha256 of the model as it stood at commit 9dd1e3a.
- Which sheets are taken, STATED from `src/world/gallery/bay1/loader.ts` on main (not run): bay1's own `sheets.json` first; the architecture folder's only as a fallback, and only if its `model` text holds `e3f9fe8`, which it does not. So round 36 read the sheets the loader names first. UNKNOWN: what a running build loads; I checked no live or hosted file.

Not a determination of wrist boundaries: the sets are my pipeline's convention, handed over as they were.
