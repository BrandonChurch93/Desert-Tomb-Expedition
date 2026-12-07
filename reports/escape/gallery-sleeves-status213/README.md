# Explorer sleeves in gallery torchlight

In the earlier frame, the illuminated floor is visible through the back of the left canvas sleeve. Skin projects beyond the right sleeve at the near edge of the frame. In the revised frame both sleeves continue out of view. The result is specific to this camera and pose. It is not evidence that either sleeve holds up during a pickup, turn, strike or escape.

## What changed

The hand loader fits the two existing canvas meshes. Vertices at or in front of the 15 cm wrist-side boundary stay fixed. The rear rim moves from 22 to 38 cm along the local wrist-to-elbow axis. UVs extend with the cloth, and normals follow the longitudinal stretch. No triangles, materials, joints or skin weights were added; neither tool mount changed. The fit is applied once per geometry.

## How the pictures were compared

WIP 3871 pairs the saved 960×540 frame with one new 960×540 frame. WIP 3872 is a 2× enlargement of the same left-sleeve region in each half; the two pictures are unmarked. Earlier is left, revised is right. The earlier pixels were recovered from the Status 212 gallery comparison and checked against its original decoded JPEG.

The capture reuses the previous staged gallery, loaded hands, mounted tools, camera and lighting. Sample 59, tick 148, 1.65 m eye height, 55° field of view and 17.092826 cd torch intensity matched. No browser or resource errors were recorded in the completed capture. Of the 307,200 pixels in the upper 320 rows, none changed by more than eight 8-bit levels in any RGB channel. Below that line, 18,765 pixels changed on the left and 11,515 on the right at the same threshold. These counts describe the images, not a visual score.

## Verification and limits

Nineteen targeted tests passed across sleeve fitting, hands, near-light response and carried-torch placement; scoped TypeScript checking passed. The sleeve tests cover the locked wrist and crease region, retained geometry indices and skinning attributes, transformed normals, fabric scale, updated bounds and repeated application. The complete scene, gameplay and final-film motion were not tested here.

See `comparison.json` for the numerical evidence and hashes and `media/` for the two comparisons. To repeat from a full checkout, use `node reports/escape/gallery-sleeves-status213/capture.cjs <new-dir>/media` from the repository root with its Node dependencies, Playwright Chromium and ImageMagick. Specify the Chromium executable with `CHROME` if necessary. The input gallery comparison must be present; provide `TORCH_CONTROL` for an explicit match against the original JPEG.
