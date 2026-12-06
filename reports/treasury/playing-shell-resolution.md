# Treasury shell at walking distance

The playable treasury uses a smaller copy of each shell map. The original 2048-square inputs still serve preview and film; the neighbouring pillar hall keeps its own original maps. The room geometry, figure, lighting, interactable chest and fallback materials are unchanged. This is a room-level budget check, not an art approval or an estimate of whole-game GPU use.

## What changed

The budget-only route originated on `agent/treasury-r10-budget` at `4337495d094e51d8131173d07752454867edca4f`. The lead fitted the maps independently against the installed robed figure on main at `b48adca2`. No art-branch shaders, precomputed darkening or jar contacts were imported. The shell switches all three maps as a group. A missing map leaves the previous complete set visible; a failed first load leaves the procedural room intact.

Regenerate only the playable derivatives with `python3 tools/treasury-shell-maps.py`. Colour is averaged after conversion from sRGB to linear light; normals are decoded, averaged and normalized; the occlusion, roughness and metalness channels are treated as data. Output sizes in the table are square texture edges, not file sizes. The full-size inputs were not resaved.

## Loaded-room evidence

| Same two rooms, camera and torch | Colour / normal / material | Visible base bytes | Visible bytes including mipmaps |
| --- | --- | ---: | ---: |
| Original playable shell | 2048 / 2048 / 2048 | 54,263,808 | 72,351,720 |
| First trial | 1024 / 1024 / 512 | 13,369,344 | 17,825,768 |
| Fitted playable shell | 1024 / 512 / 256 | 9,437,184 | 12,582,888 |
| Film shell | 2048 / 2048 / 2048 | 54,263,808 | 72,351,720 |

MEASURED in a WebGL browser at 960 × 540: the fitted walking view has 30,951 visible room triangles and 19 material batches. To stress the retained fallbacks we explicitly uploaded every backup-room texture before the shell loaded. After a round trip through film and back, the room referenced 27 distinct, live WebGL texture handles. Their RGBA8 dimensions and mip chains account for 15,728,604 bytes, including hidden materials, against the 16,000,000-byte playable target. The preloaded fallback set accounted for 8,388,576 bytes before the shell arrived. This counts room texture payloads, not driver allocations, an instantaneous switching peak, other rooms, or framebuffers. The unchanged film set with hidden materials accounts for 75,497,436 bytes.

Two independent loads (starting play and starting film) opened the vaulted chest, took the jewel, moved into the neighbouring hall and returned. The chest remained open and empty; switching detail away and back reproduced the return frame pixel for pixel. On the full-size film maps all eight before/after inspection frames matched exactly; the unchanged neighbouring view matched in play too. The play chest background need not be identical: it includes the changed shell. At player height the play comparison differs by a mean 0.77 of 255 RGB levels; this is a measured image difference, not a quality score.

At the matched player view, the bright and dark shapes of the sculpture, wheel and wall symbols are retained. The relief just behind the crown looks softer in the fitted version. The room is still much more uniformly amber than the approved treasury; this change does not address the missing shadow depth or the repetitive wall motifs.

## Reproduce

Run `node tools/treasury-exhibit-check.mjs out/work/treasury-play-check --figures --installed --revisit --warm-fallback` with the project's Chromium executable set in `DTE_CHROMIUM`. The unmarked PNGs, room measurements and action records are written to the named ignored directory. Recheck the recorded measurements without another render using `node tools/treasury-exhibit-check.mjs out/work/treasury-play-check --verify-existing`. For the before pictures repeat against the historical original; for the intermediate comparison use the same generator at 1024 / 1024 / 512.
