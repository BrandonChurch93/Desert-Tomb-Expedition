# Files of this test that are not in the repo

Every picture below shows the World Labs sample kitchen. No licence is stated for that sample, so pictures made from it stay off this public repo. They are kept on the manager's machine as test evidence. They were in this repo until Dec 2, 2026 and are still in its history. RESULTS.md gives every verdict, and out/correctness.json, out/speed.json and out/variation.json hold the numbers.

- out/kitchen_2m_1920x1080_pageA.jpg: the kitchen (2,000,000 splats) with the red test box in it, drawn by one fresh browser. Kept outside the repo.
- out/kitchen_2m_1920x1080_pageB.jpg: the same frame drawn by a second fresh browser. Kept outside the repo.
- out/kitchen_2m_1920x1080_pageA_again.jpg: the same page drawn a second time. Kept outside the repo.
- out/kitchen_2m_1920x1080_nobox.jpg: the kitchen without the box. Kept outside the repo.
- out/speed_kitchen_500k_1920x1080_last.jpg: the last frame of the speed run, 500,000 splats at 1920x1080. Kept outside the repo.
- out/speed_kitchen_500k_3840x2160_last.jpg: the last frame of the speed run, 500,000 splats at 3840x2160. Kept outside the repo.
- out/speed_kitchen_2m_1920x1080_last.jpg: the last frame of the speed run, 2,000,000 splats at 1920x1080. Kept outside the repo.
- out/speed_kitchen_2m_3840x2160_last.jpg: the last frame of the speed run, 2,000,000 splats at 3840x2160. Kept outside the repo.
- out/variation_maxStdDev3_last.jpg: the last frame of the run with the narrower splat cut-off. Kept outside the repo.
- out/variation_lod_last.jpg: the last frame of the run with level of detail on. Kept outside the repo.

Still in the repo: out/kitchen_2m_1920x1080_boxonly.jpg. It shows the red test box alone on black and nothing of the sample.

Also not in the repo:

- splats/: the sample splat files. Test material only. download.sh fetches them again.
- out/*.png: the full-size frames. They were deleted after the run.
- node_modules/: reinstall with `npm install`.
