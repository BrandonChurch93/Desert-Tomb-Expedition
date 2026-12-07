# Locked lid, carried mask and escape — Status 203

The [last ordinary desktop walk](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/616a05bd128125a8e0d75119d0dd5c38c29bbaef/reports/escape/desktop-gallery-to-escape-e33bd2e/README.md) took the mask from roughly 3.05 metres away, through the locked lid. The mask was not visibly carried and the escape did not start. The [candidate patch](./burial-live.patch) addresses that fault in a test checkout; it is not installed in the playable build.

## What the candidate changes

Ordinary pickup now excludes the mask only while it is inside the sarcophagus. A dropped mask or an unrelated tool still on the ground can be picked up. In the chamber, the held lit torch ignites the oil, the carried key unlocks the lock, and separate desktop actions free the hands and push the lid. Before the lid finishes moving, reaching for the mask fails. Afterward the player must aim and lift with a free main hand. This starts the escape once, even if the mask is later dropped and recovered. Nothing in the patch makes scorpion defeat a prerequisite.

## Verification

| Suite | Result | What it checks |
| --- | --- | --- |
| Burial interactions | 4/4 passed | Former distance and close-up locked pickup; ordered opening; early and misdirected reach; hand and input choice; drop and recovery |
| Desktop controls | 6/6 passed | Includes turning the view by dragging without triggering a pickup |
| Treasury | 9/9 passed | Chest and jewel interactions |
| Scripted simulation | 21/21 passed | Includes the deterministic route and escape gates |
| TypeScript | Exit 0 | No-emit type check |

The burial tests place the player at the oil, lock, lid edge and mask; they do not walk the spaces between those points. Controller checks use simulated hands, not headset hardware. Neither these results nor the gallery clip prove visible mask carry or an ordinary escape. The next play check is one uninterrupted approach with the torch and key, opening the lid, carrying the mask and following the escape cues.

## Reproduce

Start from a disposable checkout of `34f2805865899ceeb62ba966ebf72e6fbb6bc48e` with the project dependencies installed. Save the patch outside that checkout and run from its root, substituting its actual path:

```sh
git apply --check /path/to/burial-live.patch
git apply /path/to/burial-live.patch
npm test -- src/walk/burial-live.test.ts src/ui/desktop-controls.test.ts src/walk/treasury-chest.test.ts src/walk/simulation.test.ts
npm run typecheck
```

Patch SHA-256: `9bf5269c51ed8fca9de0e1a5cf171112f7095a6ed85e7bf3446286702076ad4d`. Applying the patch to an index seeded from the base reproduced the tested source tree, `2924690eab4edb4c3583921d9a9497100faf7b3a`. Only the patch and this report are retained here.
