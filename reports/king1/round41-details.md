# King 1, round 41: details

sha256 of the files of this round and of what they read. Made 13:52 MT (clock read). `<tree>` is the repository.

## Written this round (reports/king1/)

- `round41-hb1.md` 1438 bytes, sha256 e4b2974c6283ed8f6e00def387be2c216d7c77188a3b965c664660b157f90516
- `round41-notes.md` 9250 bytes, sha256 623463fc854e335182030c3b17601b93fb8ad05084b7797260452fe62c76d52d
- `round41-fists/fists41.py` 20547 bytes, sha256 0960186db4c3843a3fb439deb61026498c8cef608b8f5edcd7339f381f2850de
- `round41-fists/fists41_main.json` 54222 bytes, sha256 ddbc1a32a676f8fa7e559aae934ccc045ac1cfc99d3aea345e2b966e9d4940ba
- `round41-fists/table41.txt` 6203 bytes, sha256 e43e2f2929516bd094a3d6739672436103293080e72430e8525286744c3b07ed

## Read, not changed

- model, main's installed `public/assets/gallery/bay1/king_left1.glb` (git blob 9acc3a6a, read from origin/main into scratch): 2264724 bytes, sha256 cf3fb0c01caa720451f59969c950c00b16bd026d5e7b0b6f69a6b0edac79effd
- sheet `fires_left2_king1.png` (origin/main): 828872 bytes, sha256 39b028196e8d97f763325fb89054e1e53285344d00aa9aa6d9efd76db0f6a789
- sheet `fires_left3_king1.png` (origin/main): 746615 bytes, sha256 b5749d70685b3c3e76aca996b8887fa0e4472ea08dc98571f98a26c336f575c1
- sheet `fires_left4_king1.png` (origin/main): 711987 bytes, sha256 7a287342911c344ff2687db5467b8239096e1c000285d4a05f23bf2767643e9b
- sheet `fires_right2_king1.png` (origin/main): 809194 bytes, sha256 a334f4e4f1fa241c927eae2f152c5bbc927ae9508ce293c17c7f1d4ff4d30ff6
- sheet `fires_right3_king1.png` (origin/main): 839997 bytes, sha256 76750b39ec8e212839c98622bd68583ce3da3391d22afbfd20a93a28d3b84848
- `sheets.json` (origin/main): 1371 bytes, sha256 6a0ab737a7f5a65792e74b0bd5965da1c61e6cc1043d8ae890b00175af4b7ce9
- `fires_left2_king1.json` (origin/main): 714 bytes, sha256 fe25385036d8965a832fe4314fdad1ae19cabc9653771757812405bd3159d854
- `maps/king_left1_albedo.png` (origin/main, git blob a0371bfa): 4835028 bytes, sha256 14e45ec9ab9881d38f83798cade3c21498d678b83b22bdaa3be36d00e6c818df
- `maps/king_left1_orm.png` (origin/main, git blob b02a2ccd): 3984348 bytes, sha256 2e3ecff5da9f5216b24ad18f1d2c30338528b60a8a3986d280648c6921544c41
- `world/layout.json` (this tree): 186532 bytes, sha256 fdea3955bcf55985610412e52e3affc91f98e8cb96579e3e20d25ab2d31a906e
- `config/look.json` (this tree): 11246 bytes, sha256 7e3b342142c4c3391432fab4a14130410a709630f58e5a4491a354a432818fec
- `reports/king1/round37-hands/hands_king_left1.json` (this tree): 3105 bytes, sha256 2d67c735231420b03b74a613a517a29547c36ec204215602bc5763ff4bf11882
- `src/world/gallery/lighting.ts` (this tree): 35077 bytes, sha256 aef7327059630f5ca45ea36ada50859885cdf7258d7e02add1e0dae06385235d
- `src/world/gallery/kings/surface.ts` (this tree): 14801 bytes, sha256 9d15d068e44383207c373af46b5805fdc2da55610971328f1ee94ae15902eb3e
- `src/world/gallery/torches.ts` (this tree): 7055 bytes, sha256 68dd6541d7e86060a66615bdc60c8b4e57386e1dfdb9188c6a02f7b72ae2d332
- `src/world/gallery/polish.ts` (this tree): 60120 bytes, sha256 e663282e98dde36628da9b7ce7ad522153da2c5f4ca188ffb750d65f8600fa42
- `src/world/gallery/bay1/loader.ts` (this tree): 16067 bytes, sha256 8babe7e405bea0f436711f597b37e9e6ad383afc60f2a8ff5753d58d3e7bce7f
- `src/core/engine.ts` (this tree): 120899 bytes, sha256 45fd5e3b4dc442386ec25bdc4183c77e60f1a3210397f1921aecd11746d045ab
- `kit/04-LOOK.md` (this tree): 29620 bytes, sha256 5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d

## How it was run

```
PYTHONDONTWRITEBYTECODE=1 python3 reports/king1/round41-fists/fists41.py <scratch>/king_left1.glb reports/king1/round37-hands/hands_king_left1.json <scratch maps> <scratch sheets> <tree> <scratch>/fists41.json
```

Exit 0, twice (the second after adding the own-capture scale; every figure of the first reproduced). No picture opened or made. Not run: typecheck, tests, build, render, bake.

## Not changed

`src/`, `public/`, `config/`, `pipeline/`, `surface.ts` (`left_1` as in the notes), references, Status 174 pictures. Branch `agent/king1-round34` only.
