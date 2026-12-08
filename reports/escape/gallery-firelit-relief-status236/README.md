# Fallen king in wall firelight: material comparison

The revised finish makes the nose and cheek easier to pick out without brightening the hall. It does not make the crossed arms distinct enough from the chest. Keep the revision as a trial and leave the column installed in the playable expedition.

## What the pictures show

Both pictures are unmarked and show two native 960×540 frames joined side by side. The earlier, grain-finished king is on the left; the revised king is on the right. Neither half shows the installed column.

| Picture | Observation by eye |
| --- | --- |
| [3955 — from the aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203955%20-%20Gallery%20-%20Fallen%20King%20from%20the%20Aisle%20-%20Earlier%20and%20Revised%20Finish%20-%201920x540.jpg) | The feet and long folded robe read first in both panels. On the right, the nose and cheek are easier to distinguish against the headdress. The two arms are still hard to trace across the chest. |
| [3956 — beside the turn](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203956%20-%20Gallery%20-%20Fallen%20King%20beside%20the%20Turn%20-%20Earlier%20and%20Revised%20Finish%20-%201920x540.jpg) | Light paving shows between the torso and legs in both panels, with two loose chips nearby. The revised face stands out more here than from the aisle. The break still reads from the gap, not from distinctly pale stone or visible grain. |

## What changed on the model

The [revised GLB](firelit-king.glb) derives from the [Status 233 grain-finished model](../gallery-grain-status233/fractured-king.glb). The [material script](finish.cjs) adjusts vertex colour on the two fracture faces, face and headdress, crossed arms, neck and beard. It moves only the latter three groups to existing less-metallic finish swatches; the fracture retains its own stone swatch. More of the underlying colour shows on upward-facing surfaces.

The [byte-level check](material-check.json) verifies that 32,061 bytes changed, all within the allowed RGB values and swatch coordinates. No vertex moved. Normals, alpha, eyes and brows, feet, the rest of the robe, both embedded images and the waist grain coordinates are byte-identical. Both versions use the same 5,802 triangles. Nothing about collision or the installed scene was changed.

## Matched conditions and measured response

The [capture driver](capture.cjs) and [scene](scene.js) use the same end-bay camera stations as [Status 235](../gallery-walklight-status235/measurements.json). Eye height was 1.65 m, vertical field of view 70°, exposure 1.12, seed 1922 and tick 180. The driver matched both camera matrices, prop placement, floor, exposure, positions and intensities of wall fires 6, 7, 14 and 15, and the packed firelight map to the earlier setup. It used the project colour grade with no carried torch or inspection light.

| View | Pixels changed before JPEG encoding, out of 518,400 | Pixels with a change of at least 8 in one RGB channel |
| --- | ---: | ---: |
| Aisle | 4,561 (0.88%) | 3,468 |
| Beside the turn | 9,050 (1.75%) | 7,877 |

The [measurements](measurements.json) show that every changed pixel fell within the projected bounds of the edited regions, allowing two pixels for rasterisation. No browser, shader or asset-load error was reported. These counts locate a material response; they do not measure recognisability or award a quality score.

This is a fixed inspection of the end bay, with four nearby statues and reduced gallery surface textures. It omits reflections from dynamic probes, cast shadows, far statues, carried gear and the moving escape effects. It is not a recorded escape, a clearance test, a film preview or proof of visibility in ordinary play. The outstanding route test starts at camp, takes the mask and returns through this turn under player control without a seeded restart.

## Reproducing the comparison

Use a checkout containing the production assets, the baseline model and the Status 235 measurements. Use its Node dependencies, libvips and a WebGL-capable Chromium. In a split checkout, set `DTE_ROOT` to the source checkout, `RIG_PUBLIC` to a second public-assets directory if needed, and `NODE_PATH` to the dependencies. Set `CHROME` to the Chromium executable if it differs from the driver default.

To verify the material recipe without touching these originals, run `node finish.cjs /path/to/empty-model-directory` from this report folder. To capture the committed model in a new destination, set `TMPDIR` to a short writable directory and put `XDG_CONFIG_HOME`, `XDG_CACHE_HOME` and `XDG_RUNTIME_DIR` under it, then run `node capture.cjs /path/to/empty-comparison-directory`. Never rerun into the saved evidence; the driver will not overwrite a completed comparison.
