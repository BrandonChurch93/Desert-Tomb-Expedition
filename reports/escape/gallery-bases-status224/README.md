# Sand at the first two statue bases

Keep the installed sand. In the middle panel, the large clusters make a saw-tooth edge against the paving. It is especially clear at the joint running up from the lower left of the right-base picture. The rightmost panel breaks up that edge without covering the joint. From the aisle, the fine trial and the installed material still look alike; both show a broad sweep of parallel streaks. There is not enough here to justify replacing the installed material.

## What to look at

| Work in progress | View |
| --- | --- |
| 3913 · Sand at the First Left Base | Detail at the diagonal paving joint. The three panels show installed sand, large clusters, then fine patches with loose grains. |
| 3914 · Sand at the First Right Base | Same order, opposite side of the aisle. Compare the coarse edge in the middle with the softer fringe on the right. |
| 3915 · The Two Entrance Bases by Torchlight | Player-height view of the fine trial with both near plinths in place. The aisle stays legible in the foreground; the far hall falls into darkness. |
| 3916 · Moving Torch at Both Entrance Bases | Same three versions side by side throughout. The first two seconds show the left base, the last two the right. Each camera stays fixed while the light moves. |

## Conditions and evidence

This is a material test, not a new playthrough. The first left and right plinths use their gallery placements at x = −3.45 and +3.45 m, y = −3.15 m, z = −75.40 m; their rotations are 0° and 180°. The floor and the bank mesh share the origin (0, −3.50, −87.35) m. These are the entrance banks, not the escape mound. The kings, stone, floor and camera match across versions. The test uses the carried torch’s light position and brightness functions, with the wall fires off; the kings use the gallery fire shader before their gold finish.

At the full 864 × 486 inspection view, the following counts use a change of more than two levels in any RGB channel. The extra rows distinguish a real sand change from drift between captures or an accidentally empty view. They are capture checks, not a visual score.

| Check | Left base | Right base |
| --- | ---: | ---: |
| Pixels affected when the stone base was hidden | 45,538 | 44,458 |
| Changed pixels on an immediate repeat of the installed view, at any level | 0 | 0 |
| Installed versus fine: changed pixels inside the visible sand band | 8,328 | 11,785 |
| Installed versus fine: changed pixels outside that band | 0 | 0 |
| Installed versus fine inside the delivered crop | 8,144 | 11,207 |

The output verifier decoded the PNGs and JPEG and confirmed the two close-ups depict different sides. It counted 96 frames in the 1440 × 270 H.264 clip at 24 fps (4.00 s), with no audio stream, and found motion in all three panels in each half. All three stills and frames 10, 37, 59 and 86 from the encoded video were inspected. The stationary base changes from a lit face to a dark side as the torch passes. The middle panel retains its conspicuous cut edge. The fine fringe is easier to distinguish in the stills than during the sweep.

No runtime material, statue finish, escape mound or deployment changed. Retain the fine version for an ordinary player-controlled pass with wall fires on. Move the next graphics pass to the floor contact and rendering cost of the fallen king and rubble rather than repeating this isolated sweep.

## Recheck without rendering

From the repository root, run `node reports/escape/gallery-bases-status224/verify.cjs` with FFmpeg and ffprobe available. It reads the saved originals and measurements, and neither starts the game nor writes media. The exact test setup is in `capture.cjs`, `scene.js` and `edge.js`; per-view placement, lighting and differences are in `measurements.json`.
