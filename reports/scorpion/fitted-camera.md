# Scorpion: match the sculpt camera to the film camera

The fitted comparison uses the end of film shot S09. It does not use the ordinary scorpion test camera. The two serve different purposes; placing the animal seven and a half metres away in both changes the picture.

| At the shared S09 endpoint | Measured from the scene |
| --- | --- |
| Eye and aim, metres | Eye `[0, -1.85, -88.5]`; aim `[0, -2.25, -96]` |
| Lens at 2720 × 1530 | 52° vertical; 81.855819° horizontal |
| Camera-to-aim distance along Z | 7.5 m |
| Camera-to-scorpion fight origin along Z | 10.3 m. The walker mark is 2.8 m in front of the animal. |

Round 21 clay was reported at 54° vertical. Both the shared and the artist's film-shot definitions actually say 52°. This establishes a discrepancy in the report, not which lens the saved sculpt camera used. The sculpt's own projected points must settle that. No camera, figure, placement, room or movement was changed to obtain these figures.

## Send numbers, not marks on an image

Run `node tools/scorpion-camera.mjs` to print the pose, the two fields of view and seven named world points with their expected normalized image coordinates. The tool reads the same endpoint function as the experience. The plinth points come from the layout; they span two depths. The raised point and floor point check vertical placement. Nothing is drawn on a picture.

Project those world coordinates through the actual offline camera that produced the still, after converting from the runtime's world axes into that scene's axes and applying the actual render aspect, sensor fit and shift. Do not copy the predicted coordinates. Use the original **single** render, not the letterboxed side-by-side comparison. Coordinates below are normalized from the **top left**; subtract a bottom-origin vertical coordinate from one before submitting it.

Write an observed JSON object with `width`, `height`, and `uv`: the latter maps each of the seven emitted names to its measured `[u,v]`. Run `node tools/scorpion-camera.mjs --check observed.json`. The output gives each error in full-frame pixels and the maximum. A mismatch in image size or inputs, or any error over half a pixel, returns a nonzero exit code. This checks only the camera projection, not the sculpt, lighting, animation, contact, or approval of the image.

## What the apparent size does and does not prove

For a flat slice perpendicular to the optical axis 7.90 m from the eye, the 52° lens sees 13.70 m across at 16:9. A 7.049 m span covers about 51.45%; an 84% span would require roughly 11.51 m at that depth, wider than the 8.80 m gallery. At 54°, the analogous slice is 14.31 m wide and the same span covers 49.25%, not 51.4%. These are conditional estimates. The actual claws have distinct heights and depths under a slightly pitched camera: project the two extremities of the actual mesh before claiming a frame-fill measurement. Neither a larger creature nor a new lens follows from the estimate.
