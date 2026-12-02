# Recipes: hero mesh test, 1 December 2026

Every picture and mesh in this folder, with the exact prompt and settings used to make it. Times are the sandbox clock (UTC, 2 December 03:23 to 03:40).

## Shared settings for all isolated pictures

- Tool: generate_image, model nano_banana_pro (Nano Banana Pro), aspect ratio 1:1, output 2048x2048 PNG. This tool is billed through Perplexity Computer; it is not a free public demo.
- No seed is exposed by the tool, so a rerun will not give the same pixels.
- Reference pictures above about 7.5 MB were refused with "Media input exceeds the size limit" (7.2 MB PNG accepted, 7.67 MB and 7.70 MB PNG refused). Fix used: `convert in.png -quality 95 out.jpg`, same pixel size.
- Originals were copied into inputs/ and never edited.

## Isolated pictures

### isolated/king-34.png

- What: King statue, three-quarter view. USED as the model input.
- Reference picture(s), in order: inputs/king-approved.png (scene picture SR3 08 Gallery of Kings C, PNG, 7.2 MB)
- Result check: Good. Matches the far-left king. The collar is plain gold ribbing; design study DS K1 shows a blue and gold striped collar. A faint soft floor tone remains near the base.
- Prompt:

```text
Using image 1 as the design reference, show ONLY the single standing king statue at the far left front of that picture (the nearest statue on the left wall). Keep exactly the same design: a rigid, formal, larger-than-life statue of a standing king, polished gilded gold skin, serene face with closed mouth, tall golden crown made of three upright plumes rising from a turquoise beaded headband, broad gold collar, bare gold chest and arms, both forearms crossed in front of the chest, each hand holding a short staff topped with a flat round gold disc (two paddle-shaped sceptres), a long tight ankle-length wrap skirt painted in bold horizontal chevron zigzag bands alternating deep ultramarine blue and gold, bare gold feet side by side. The statue stands on a thin plain rectangular sandstone base slab. No cobwebs, no column, no wall, no torch, no sand. Present it as a single isolated object for 3D reconstruction: the whole object fully inside the frame with a margin all round, nothing cropped, centred, seen from a three-quarter front view (camera about 30 degrees to the object's left-front, at slightly above mid height). Perfectly plain flat mid-grey background (#808080), no floor line, no ground, no cast shadow, no contact shadow, no dust, no fog, no light rays, no other objects, no text. Soft, even, shadowless diffuse studio light from all directions, like an overcast-sky product photo, so the surface shows its own colours with no dramatic highlights and no dark side. Photorealistic, sharp focus over the whole object, high detail. Square image.
```

### isolated/king-turnaround.png

- What: King statue, four views in one sheet (front, back, left, right). Made, not used (quota).
- Reference picture(s), in order: isolated/king-34.png
- Result check: Good agreement between views. Cut into isolated/king-mv-front.png, -back, -left, -right (1000x1000 each, 12 px trimmed from each panel edge).
- Prompt:

```text
Image 1 is the object (a gilded gold standing king statue with a three-plume crown, turquoise headband, crossed arms holding two disc-topped sceptres, a blue and gold chevron wrap skirt, on a thin sandstone base slab). Make an orthographic character-turnaround reference sheet of exactly this same object, same design, same proportions, same colours and material, in a 2 by 2 grid of four equal square panels on one perfectly plain flat mid-grey background (#808080) with no panel borders, no labels and no text. Top-left panel: straight FRONT view. Top-right panel: straight BACK view (seen from directly behind). Bottom-left panel: LEFT side profile view (the object's front faces the left edge of the picture). Bottom-right panel: RIGHT side profile view (the object's front faces the right edge of the picture). In every panel the camera is level with the middle of the object, the object is upright, complete, centred in its panel, drawn at the same scale and the same height in all four panels, with a clear margin, and never crossing into a neighbouring panel. The back view shows the plain gold back, the back of the crown and collar, and the chevron bands continuing round the skirt. The four views must agree with each other in every detail, as four photographs of one physical object on a turntable. Soft even shadowless diffuse studio light, no cast shadows, no floor. Photorealistic, sharp. Square image.
```

### isolated/idol-34.png

- What: Jade idol, three-quarter view. Ready, not used (quota).
- Reference picture(s), in order: inputs/idol-approved.png (scene picture SR3 12b Idol Close) converted to JPEG quality 95 at full 2720x1530
- Result check: Form matches the scene picture (curled figure, face hidden, ring disc on the head, crest on top). Paler than the brief's 'darker mottled green'. Roots removed; lower legs, feet and base are invented by the image model.
- Prompt:

```text
Using image 1 as the design reference, show ONLY the carved jade idol from that picture, removed from the tree: no roots, no moss, no bark, no vines, no plants. Keep exactly the same design: a small stylised crouching human figure carved from one block of stone, knees drawn up to the chest, arms folded around the knees, large smooth rounded head bowed forward with a flat raised ridge crest on top and one carved concentric double-ring disc on the side of the head, simple blocky faceted limbs, no facial features. Keep exactly the same material: weathered matte pale green jade mottled with darker green, grey and rust-brown veins and patches, fine pitting, slightly worn edges. Complete the parts that the roots hide in the reference in the same simple carved style (lower legs, feet, a small integral base). Present it as a single isolated object for 3D reconstruction: the whole object fully inside the frame with a margin all round, nothing cropped, centred, seen from a three-quarter front view (camera about 30 degrees to the object's left-front, at slightly above mid height). Perfectly plain flat mid-grey background (#808080), no floor line, no ground, no cast shadow, no contact shadow, no dust, no fog, no light rays, no other objects, no text. Soft, even, shadowless diffuse studio light from all directions, like an overcast-sky product photo, so the surface shows its own colours with no dramatic highlights and no dark side. Photorealistic, sharp focus over the whole object, high detail. Square image.
```

### isolated/idol-turnaround.png

- What: Jade idol, four views. FLAWED, do not use as is.
- Reference picture(s), in order: isolated/idol-34.png
- Result check: The right view repeats the left view instead of mirroring it. The single crest became two small horns. Cut into isolated/idol-mv-*.png anyway.
- Prompt:

```text
Image 1 is a small carved jade idol: a stylised crouching figure, knees drawn up, arms folded over the knees, large smooth bowed head with a ridge crest on top and a carved concentric ring disc on the side of the head, weathered mottled pale green jade with dark green, grey and rust-brown veins. Make an orthographic turnaround reference sheet of exactly this same object, same design, same proportions, same colours and material, in a 2 by 2 grid of four equal square panels on one perfectly plain flat mid-grey background (#808080), no panel borders, no labels, no text, no floor, no shadows. Top-left panel: straight FRONT view (the bowed head and knees face the camera). Top-right panel: straight BACK view from directly behind (the rounded back and the back of the head). Bottom-left panel: LEFT side profile view, the figure faces the left edge of the picture. Bottom-right panel: RIGHT side profile view, the figure faces the right edge of the picture. In every panel the camera is level with the middle of the object, the object is upright, complete, centred in its panel, at the same scale, with a clear margin. The four views must agree in every detail, as four photographs of one physical object on a turntable; the ring disc appears on both sides of the head. Soft even shadowless diffuse studio light. Photorealistic, sharp. Square image.
```

### isolated/scorpion-34.png

- What: Giant scorpion, first try from the scene picture. REJECTED.
- Reference picture(s), in order: inputs/scorpion-approved.png (scene picture SR3 09 Scorpion A) converted to JPEG quality 95 at full 2720x1530
- Result check: Tail blurred by depth of field, orange floor glow at the bottom, background not plain grey, one claw overlaps the legs.
- Prompt:

```text
Using image 1 as the design reference, show ONLY the giant scorpion from that picture, with no statues, no columns, no room and no dust. Keep exactly the same creature design and material: a massive emperor-scorpion monster with heavy glossy black-brown armoured chitin plates with fine pitted texture and faint dark red-brown tints on the edges, a broad domed segmented carapace, two enormous thick crab-like pincer claws held wide apart and slightly open, heavy segmented claw arms, eight thick jointed armoured legs with pointed tips, visible mouthparts (chelicerae) at the front, and a thick five-segment tail arched high up and forward over the back ending in a large bulb with a curved sharp stinger. Neutral standing pose with the body lifted off the ground: all eight legs spread evenly and clearly separated from each other with visible gaps, both claws fully visible and not overlapping the legs, the whole tail visible. Camera slightly above the creature looking down about 25 degrees so the back, all legs and both claws read clearly. Present it as a single isolated object for 3D reconstruction: the whole object fully inside the frame with a margin all round, nothing cropped, centred, seen from a three-quarter front view (camera about 30 degrees to the object's left-front, at slightly above mid height). Perfectly plain flat mid-grey background (#808080), no floor line, no ground, no cast shadow, no contact shadow, no dust, no fog, no light rays, no other objects, no text. Soft, even, shadowless diffuse studio light from all directions, like an overcast-sky product photo, so the surface shows its own colours with no dramatic highlights and no dark side. Photorealistic, sharp focus over the whole object, high detail. Square image.
```

### isolated/scorpion-34-v2.png

- What: Giant scorpion, second try, edited from design study DS S1. Ready, not used (quota).
- Reference picture(s), in order: inputs/scorpion-ds-s1-above.png (design study DS S1) converted to JPEG quality 95 at full 2720x1530
- Result check: Good. Plain grey, sharp, all eight legs and both claws separate, whole tail visible.
- Prompt:

```text
Edit image 1. Keep the giant black scorpion exactly as it is: same creature, same pose, same camera angle (three-quarter front view from above), same proportions, same glossy black-brown pitted chitin armour with dark red-brown claw tips, same dusty specks. Remove everything else: no stone floor, no wall, no orange glow, no ground shadow, no contact shadow, no dust on the ground. Place the scorpion alone, centred, complete and uncropped with a clear margin all round (both claws, all eight legs with their pointed tips, and the whole arched tail with the stinger fully inside the frame), on a perfectly plain flat uniform mid-grey background (#808080) with no gradient and no horizon. Relight it with soft, even, shadowless diffuse studio light from all directions (overcast product-photo look) so there are no strong specular highlights, no orange rim light and no dark side, while the armour still reads as dark glossy chitin. Everything in sharp focus from the nearest claw to the tail tip, no depth-of-field blur. All eight legs clearly separated from each other and from the claws with visible gaps. Photorealistic. Square image.
```

### isolated/scorpion-turnaround.png

- What: Giant scorpion, four views from design studies DS S3 and DS S1. Usable with care, not used (quota).
- Reference picture(s), in order: inputs/scorpion-ds-s3-headon.png (design study DS S3) converted to JPEG quality 95 at full 2720x1530; inputs/scorpion-ds-s1-above.png (design study DS S1) converted to JPEG quality 95 at full 2720x1530
- Result check: Faint black panel lines and soft ground shadows remain. Claw shape in the back view does not match the front view exactly. Cut into isolated/scorpion-mv-*.png.
- Prompt:

```text
Image 1 shows a giant black scorpion head-on and image 2 shows the same scorpion from above; they are the design reference. Make an orthographic turnaround reference sheet of exactly this same scorpion, same design, same proportions, same glossy black-brown pitted chitin armour with dark red-brown claw tips and stinger, in one identical neutral pose in all panels: body lifted off the ground, both huge pincer claws held forward and wide apart and slightly open, all eight jointed legs spread evenly and clearly separated with visible gaps, the five-segment tail arched high up and forward over the back with the bulb and curved stinger. A 2 by 2 grid of four equal square panels on one perfectly plain flat mid-grey background (#808080), no panel borders, no labels, no text, no floor, no shadows. Top-left panel: straight FRONT view, head-on, camera level with the body. Top-right panel: straight BACK view from directly behind, camera level with the body. Bottom-left panel: LEFT side profile view, camera level, the head and claws point to the left edge of the picture. Bottom-right panel: RIGHT side profile view, camera level, the head and claws point to the right edge of the picture. In every panel the scorpion is complete, centred in its panel, at the same scale, with a clear margin, and never crossing into a neighbouring panel. The four views must agree in every detail, as four photographs of one physical model on a turntable. Soft even shadowless diffuse studio light, everything in sharp focus. Photorealistic. Square image.
```

## Cut views

- isolated/<subject>-mv-front.png, -back.png, -left.png, -right.png: quadrants of the turnaround sheets (top-left front, top-right back, bottom-left left, bottom-right right), 12 px trimmed per edge, 1000x1000. Script: inline Pillow crop, see README.

- isolated/king-trellis2-preprocessed.png: the king picture after the TRELLIS.2 Space's own background removal step (/preprocess_image, runs without GPU), 914x914 RGBA. The cut-out is clean.

## Mesh

### meshes/king-hunyuan21-shape.glb

- Service: Hugging Face Space tencent/Hunyuan3D-2.1, anonymous, gradio_client 2.7.2, no token.
- Endpoint: /shape_generation (shape only; this endpoint has no texture step).
- Input: isolated/king-34.png
- Settings: steps 50, guidance_scale 5.0, seed 1234, randomize_seed false, octree_resolution 512 (the maximum), check_box_rembg true, num_chunks 8000.
- Model reported by the Space: shapegen tencent/Hunyuan3D-2.1/hunyuan3d-dit-v2-1.
- Time reported by the Space: background removal 1.1 s, shape generation 66.2 s, export 0.2 s, total 67.5 s. Wall time of the call 73.5 s.
- Script: work/run_hy_shape.py (the first run used the same call inline). Log: work/log-king-hunyuan21-shape.json.

## Renders

- Renderer: three.js r187 in Playwright headless Chromium with SwiftShader software rendering, 1920x1080, JPEG quality 92. Files: work/render/page.html, work/render/render.mjs, work/render/king.json.
- Mesh has no normals; vertices were merged and smooth normals computed. Mesh scaled so the statue with base is 3.0 m tall (assumption), base on the floor.
- Clay material: grey 0x8f8f8f, roughness 0.7, metalness 0. Tone mapping ACES filmic.
- Studio: RoomEnvironment at 0.55 intensity plus one white directional key light (2.2) with shadow, grey background, lens 35 degrees vertical. Views at 30, 120, 210 and 300 degrees around, 6 degrees up.
- Close 1 m, eye level: camera at 1.6 m height, about 1.0 m in front of the statue's front surface, lens 50 degrees, looking up at the chest. Close 1 m, face: camera at 2.45 m height, about 1.0 m from the face, lens 40 degrees. Close, feet: camera 0.75 m high.
- Dark room: black background, stone-coloured floor and back wall 0.6 m behind, ambient 0.06, one warm point light (0xffa24a, inverse-square falloff) with soft shadow maps. Wide shot: light 14 units at (0.95, 2.0, 0.9) m. Close shot: light 5 units at (-0.55, 2.35, 1.35) m.
- No textured renders exist because no textured mesh exists. Every render is a clay render.

## Comparison sheets

- Built with work/sheet.py from work/sheet-king.json, work/sheet-scorpion.json, work/sheet-idol.json. 3840x2160, JPEG quality 92.
