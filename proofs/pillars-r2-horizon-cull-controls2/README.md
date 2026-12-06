# Pillar Hall R2 — Additional Horizon Culling Controls

- Source commit (preserved untouched): `agent/pillars-r2-horizon-cull` @ `51739d5539e2592ad8f413f82775eef9dd31b924`
- Baseline: `origin/main` @ `0fa3eb60` (code `f066f2cefd7d`) vs culling-only `51739d55` (code `b1c0d199ed87`)
- Format: `1360x765` `quick`, `seed = 42`

| Control | Before (`0fa3eb60`) pixels sha256 | After (`51739d55`) pixels sha256 | Result |
| --- | --- | --- | --- |
| `front.test` (exterior tomb-front approach, S02) | `be6759d0f03bcaef1c4854a81b24ecc3c25a67594488d4cbcdad99d1fef06e30` | `be6759d0f03bcaef1c4854a81b24ecc3c25a67594488d4cbcdad99d1fef06e30` | Bit-exact identical; distant mesas & sky intact |
| `escape.s13b` (last outside escape view, S13b) | `98f1dc07c1f922d25b76b9c152e2a5d15b58595b1f77c00d090ed91a3e8d1ecc` | `98f1dc07c1f922d25b76b9c152e2a5d15b58595b1f77c00d090ed91a3e8d1ecc` | Bit-exact identical; exterior desert mesas, camp & sky intact |
| `ramp-return-open` (open-door return transition looking out from ramp `[0,0.3,-4.5] -> [0,1.5,8.0]`) | `ca3156cf0a49b0ece67f426f38e706ec1c4e97f72f06f622676f2592c8b950ab` | `ca3156cf0a49b0ece67f426f38e706ec1c4e97f72f06f622676f2592c8b950ab` | Bit-exact identical; zero vanished terrain |
| `pillars-roof-sky` (sky through roof opening `[0,-1.85,-36.5] -> [0,5.5,-40.0]`) | `bb94ac06e6f5d897a7ea3a88104593bd9d4f00b13a3fe49cfab227b4d3511c2b` | `bb94ac06e6f5d897a7ea3a88104593bd9d4f00b13a3fe49cfab227b4d3511c2b` | Bit-exact identical; roof sky opening intact |
