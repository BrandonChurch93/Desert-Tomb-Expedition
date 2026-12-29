# Order 224: KTX2 for the rest of the Gallery (30 maps)

Made Tue Dec 29, 2026 (Mountain Time) by the Gallery Hall builder. Tool: `node tools/build-playable-ktx2.mjs --only=224`
(Khronos toktx v4.4.2). The pilot's 39 maps were not rebuilt.

## What was coded

| Coder | Maps |
| --- | --- |
| UASTC (quality 2, rdo 1.5, zcmp 18) | normals: end_wall, floor, pillar, torch, torch_holder, wall_side; albedo: pillar, wall_side (the painted walls), cobweb; ORM: ceiling, pillar, wall_side, king_left1, king2 to king8; the hung webs' threads (cobweb_drapes_albedo, 2048 x 1024) |
| ETC1S (clevel 2, qlevel 220) | ORM: beam, plinth, sand, end_wall, floor, torch; albedo: end_wall, floor, torch |

ETC1S was kept where it measured 32 dB or more against the picture the page loads today; it broke pillar_orm (21.6 dB),
ceiling_orm (29.5 dB), wall_side_orm (31.4 dB) and the kings' ORM (20 to 32 dB), so those are UASTC.

## Numbers

MEASURED on the builder's box (software browser, Quest 3 emulator session, live play, tier rough), base fa3d0b2a:

| | before | after |
| --- | --- | --- |
| All textures on the card, standing mid-Gallery | 622.3 MiB | 579.7 MiB |
| All textures on the card, second Gallery stop | 729.4 MiB | 679.7 MiB |
| The Gallery maps of this order that were on the card (28 of 30) | 59.0 MiB | 14.7 MiB |
| Bytes of the files the page asked for on that walk | 72,274,080 | 77,005,212 |
| of which Gallery files | 27,549,255 | 32,280,387 |
| public/assets-playable/gallery | 25,996,788 B | 32,516,035 B (30 new files, 6,519,247 B) |
| play-only dist | 117,774,397 B | 124,293,644 B |

The after run also had 1.7 MiB of other areas' effect pictures on the card sooner (the upload-ahead queue got further),
which is why the whole-card drop (42.6 MiB) is smaller than the maps' own (44.3 MiB).

On the batch tip bb5862ed with this order merged: 398.1 MiB mid-Gallery, 576.2 MiB at the second stop (MEASURED);
the tip without this order was not run (UNKNOWN).

STATED, not measured here: the software browser transcodes both coders to BC7 (8 bits a pixel). On a Quest, UASTC is
expected to become ASTC 4x4 (8 bits) and ETC1S ETC2 (4 bits for RGB), so the headset's saving on the nine ETC1S maps
should be larger than the table shows. The headset's real ceiling is UNKNOWN.

## Look

Stills at 1280 x 720, live play, torches lit, before and after from the same cameras (king3's gold at 1 m, king4's gold
torso at 1 m, a pillar and its torch at 1 m, the painted wall, the floor at 1 m, the hall wide). MEASURED: 36.4 to 44.6 dB
between before and after; mean brightness the same to 0.1 of 255 in all six; nothing seen to differ at 3x zoom.

## Left as they were, and why

- The four baked-light sheets (lightmaps/pack_0..3, 16.0 MiB) and the kings' fire sheets (about 9 MiB): RGBM light.
  UASTC put 823 lit texels of pack_1 off by more than 0.1 of full light; the fire sheets also go through their own
  uploader (kings/fireUpload.ts), not the texture loader.
- cobweb_drapes_film (2.7 MiB): one channel on the card already.
- floor_mist_density (1.9 MiB): 1024 x 488, not a multiple of 4, no mipmaps.
- kings/shared/rubble_stone_albedo (1.4 MiB): its loader asks the card to make mipmaps, which a compressed picture refuses.
- Pictures made in code (about 4.4 MiB) and the reflection capture's targets (the Bridge builder's code).
- The Gallery's 36 model files hold no pictures, so none was repacked.
