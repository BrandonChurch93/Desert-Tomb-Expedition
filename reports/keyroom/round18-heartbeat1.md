heartbeat 1, KEY ROOM, ROUND 18 (9:33 PM MT). Brief saved word for word.
Missing round 17 stills, byte for byte, on the picture-only branch `agent/keyroom-look-proofs-r17`, commit b25e9d6733d6b2aeaa1c5d6ba2cda83504f61f5e (orphan; ls-remote equal; each blob read back from the remote and hashed). No new render, no attachment. Paths under `proof/keyroom/round17/`, sha256:
keyroom_r17_fit.png 63ea4fd7574046f6dcfc5c267822109dd429287f1e9cb16d29a5e69f7255313e
pair_s07_round17_fit.png e8b3d7cb07ece6585258f54d12edd00335da6bc9ec587391c7934f26e3b1d5fe
pair_s07_round17_clay.png c82766deb24c28b08a78d834ce52ca7db74e8879ed9640f1461cfe370d6458c9
keyroom_r17_after.png 31f0992dff819d62f62c5696f63b59b72ce98e3594604944c8e4749d963742ae
keyroom_r17_rest.png 63facdd5cc7df8cf2fd5c5f8761f4b1b7d7eebc53c5c08cded0af800f1c3779d
Also there: keyroom_r17_clay_fit.png, pair_s07_round17_test_view.png, SHA256SUMS.txt, and under `diagnostic-override/` the door crop and its whole bridge still (door forced shut by a local line: a diagnostic override).
Re-create any: `git fetch origin agent/keyroom-look-proofs-r17 && git cat-file blob FETCH_HEAD:proof/keyroom/round17/<name> > <name> && sha256sum <name>`.
Originals stay in place under out/work/.
Freshness: both failed round 17 full runs, the failed and the passed run alone, kept under `reports/keyroom/round17-freshness/` (this commit). The unchanged test, alone, nothing else drawing: exit 0 (1 passed, 272.9 s). Now running: a helper with the test's own draws, repeated, writing each differing pixel's place; the test file is not touched.
Next: the landing recipe on main fde2f909 (main's key room is the old one: all of the look is unlanded), wheels and back wall, the slab through its travel.
