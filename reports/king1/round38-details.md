# King 1, round 38: details

Branch `agent/king1-round34`. Only `reports/king1/` changed; gates not run.

```
bdc26f08cb4f87ed863d250c3ea46a8844ebd20e312d3fd69f7b7402877f8e10  reports/king1/round38-notes.md
82ec0f2d63b9afbf36931536ed88a1074dbd9249be3aa9edecd52c31586b24b5  reports/king1/round38-hb1.md
de30767f8fcefaa955df8db8501248bead509aae9afd3423a776c10f76cd0f24  reports/king1/round38-loader/loader_decisions.r38.ts
6da5ed8fd20f48e2aaf21f1fe2bc25e45b6ba990e478501461a49bfa37ce8c9d  reports/king1/round38-loader/vitest.r38.config.ts
429706d66cbc129c849452eab259c752ce8302cc16640412ca8adf912161c181  reports/king1/round38-loader/loader_decisions.json
ce1847146f8554c7dffbbd9512be2fd1ab8fd93e2ea9fa472e778ab3146ad1f8  reports/king1/round38-loader/vitest_run.log
1d585b188c2cda613fa3563414bb29fb96cc1a0e099c6758cb606fcad31e807d  reports/king1/round38-loader/loader_decisions_branch.json
455eeaf492796f47a3e5e9f4e5470886c04c70df4c443f37ba94178b5c451134  reports/king1/round38-loader/vitest_run_branch.log
76d78109796dfd9aa3c0a606897e9e19d5b68edcadb2370daaec30b737b40654  reports/king1/round38-loader/arch_uv38.py
9e7991ee1d240869b15417bdc1aee4e189b2a6a312d1edc28490e734086d5e71  reports/king1/round38-loader/arch_uv38.json
```

- `loader_decisions.r38.ts`: the test. Named `*.r38.ts` so the repo's own `npm test` never picks it up. `vitest.r38.config.ts`: the repo's vite settings with this one file included.
- `loader_decisions.json`: the full record on main's files (every address asked, its answer and sha256; what was taken; the paper and its digest). `vitest_run.log`: that run.
- `loader_decisions_branch.json`, `vitest_run_branch.log`: the same on my branch's tree, for the record.
- `arch_uv38.py`, `arch_uv38.json`: the hands' second UV against the model the architecture sheets were baked on. Needs the two models in memory-backed scratch; for the record only.

Identities, MEASURED:
- Loader `src/world/gallery/bay1/loader.ts`: git blob 02156b1db47806df697e01af71897c06bf03a06a on main and on my branch.
- Main at the run: a1b436a35f793bcec802e45eb71f2e1cb3a56ad8.
- Model on main: sha256 cf3fb0c01caa720451f59969c950c00b16bd026d5e7b0b6f69a6b0edac79effd. At 9dd1e3a: 875b58af6cdf586d7878dca840305de0590d00c6988233d63a22e910054ec28e. At e3f9fe8: 3c6642b0412419eb3c789eac0f6db2d913242ce44ee198e2f5aaad722c01e181.
- Bay sheets on main, sha256 of the bytes served: fires_left2_king1.png 39b028196e8d97f763325fb89054e1e53285344d00aa9aa6d9efd76db0f6a789, fires_left3_king1.png b5749d70685b3c3e76aca996b8887fa0e4472ea08dc98571f98a26c336f575c1, fires_left4_king1.png 7a287342911c344ff2687db5467b8239096e1c000285d4a05f23bf2767643e9b, fires_right2_king1.png a334f4e4f1fa241c927eae2f152c5bbc927ae9508ce293c17c7f1d4ff4d30ff6, fires_right3_king1.png 76750b39ec8e212839c98622bd68583ce3da3391d22afbfd20a93a28d3b84848.
