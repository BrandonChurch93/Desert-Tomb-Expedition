# Round 30: the stale torch-holder flame, traced and fixed

Branch `agent/keyroom-holder-flame-r30`, commit `047993e70f9a8197bb224f4fea32038e28c3d941`, on Round 29's head
`1e5c610e8a1557eb1666361f453aabb5b1855e2f` (`agent/keyroom-integ-r27-carry`, left as it was). Node only: nothing drawn,
no build, no render. Every reading below is MEASURED through the real Engine handlers (`frame`, `step`, `drawLive`,
`still`, `reset`, `setHandsMounted`) with 0 GPU draws, unless marked otherwise.

## Cause (read from `src/core/engine.ts`, `syncCarriedTorchAndHands`)

The torch's own flame light (`torch_carried_light`, a child of the torch root; as built `#ffae54`, range 16 m,
decay 1.65) is written by the engine only.

1. With the torch neither mounted nor in a holder (the camp, the inward carry, most stills) the engine set
   `visible = false; intensity = 0`. Nothing set `visible = true` again when the torch later stood in a holder:
   `torchAsset.update` writes the intensity only. So the light stayed hidden from then on.
2. With the hands mounted the engine wrote the carried look onto the same light (`#ff9838`, 11.5 m, decay 2.0)
   and never wrote the built values back.

The light therefore showed what the last drawing left on it, not who holds the torch now.

## Fix (engine-fix.diff, 18 lines, that function and one field only)

- The built colour, range and decay are read once, before anything writes to the light.
- After the three existing branches: torch in a holder and not a mounted carry -> colour, range, decay as built,
  `visible = torch.lit`. Its strength stays the torch's own flicker, set where the tools are synced.
- Not touched: the stand-in light, the mounts, the cameras, the carried torch with no mount.

## Controls (red-old-code.log against green-handler.log, the same test file)

Old engine: 8 of 17 fail. Fixed engine: 17 of 17. The 9 that pass on both are Round 29's own readings.

| control | old engine | fixed engine |
| --- | --- | --- |
| cold page, frame 0 and frame 450 | light on, as built | the same |
| walk by `step()` to the holder, before the lift | light hidden | on, as built, at the torch |
| walked page: after the lift, take frames 0, 450, 183 | hidden | equal to a cold page, field for field |
| earlier camp drawing, `still('keyroom.test')`, a seek between | hidden | equal to a cold page |
| earlier `setHandsMounted(true)`, then off | `#ff9838`, 11.5 m, 2.0 left on the holder light | as built; equal to a cold page |
| earlier `still('hands.test')`, mount off | carried look left | holder light as built (the stand-in light stays on: see open) |
| holder after `reset()` | hidden in the next take frame | off at the camp, on in the next take frame |
| torch put out in the holder | not reached: the test stops earlier, on what the controls above left (UNKNOWN; the old code never wrote visibility in a holder) | off; on again with the take's next frame |
| hands after `reset()` | carried look left | no hand, no mount, light as built |

Normal inward step (key room going in, tick 15693): inventory torch `other_hand`, lit; no mount, no hand drawn,
torch mesh not drawn, flame light off. Unchanged by this fix and asserted as it stands.

## Open, not masked

- The mask and the carried torch that no hand shows: the mask mesh is drawn in no hand; the inward torch is neither
  drawn nor lit. No mount is forced and no inspection light is put on.
- The stand-in light at the eye stays on in take frames after `still('hands.test')`, `gallery.look` or
  `burial.mask.close` (Round 29's record). Not changed.
- The return-to-live mount edge (Round 29's record). Not changed.

## Through the handler, and what only pixels can say

Read through the real frame handler: inventory, holder id, mesh parent, visibility and world position, hands
visibility, the light object's `visible`, intensity, colour, range, decay and position, the GPU draw count (0).

UNKNOWN without pixels: that the holder light brightens the drawn picture, its tone and shadows, the baked
surroundings, whether the drawn image culls the light, and any shader rebuild when the count of lights changes.
