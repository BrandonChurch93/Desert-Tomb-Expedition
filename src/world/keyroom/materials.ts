// Shared PBR material palette for Area 6 (The key room / Spiked Ceiling).
// Matches config/look.json recipes and kit/04-LOOK.md; all textures from createKeyroomTextureAtlas.

import * as THREE from 'three';
import { softenDustSheetMaterial } from '../shared/softWebs';
import { softenMoteMaterial } from '../shared/softMotes';
import { createTorchPlumeMaterials } from '../shared/softFlames';
import type { KeyroomTextureAtlas } from './textures';
import { KEYROOM_LOOK, KEYROOM_LOOK_COBWEB_LINEAR, KEYROOM_LOOK_FIRE_LINEAR } from './look';

/**
 * The room's motes and hanging dust are drawn for a walker in or at the room: each fades with its distance from
 * the eye (KEYROOM_LOOK.moteFadeM) and is gone past the far figure, so none shows as a bright speck through the
 * doorway from the bridge (the lead's note in look round 4). The soft round mote of shared/softMotes.ts is kept.
 */
function fadeWithDistance<T extends THREE.Material>(material: T, key: string): T {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer): void => {
    before.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>\n\tdiffuseColor.a *= 1.0 - smoothstep(${KEYROOM_LOOK.moteFadeM[0].toFixed(2)}, ${KEYROOM_LOOK.moteFadeM[1].toFixed(2)}, 1.0 / gl_FragCoord.w);`,
    );
  };
  material.customProgramCacheKey = (): string => key;
  return material;
}

export interface KeyroomMaterials {
  readonly sandstoneFloor: THREE.MeshStandardMaterial;
  readonly sandstoneWall: THREE.MeshStandardMaterial;
  readonly sandstoneSlab: THREE.MeshStandardMaterial;
  readonly sandstonePedestal: THREE.MeshStandardMaterial;
  readonly fixedCeiling: THREE.MeshStandardMaterial;
  readonly dropDoor: THREE.MeshStandardMaterial;
  readonly entryGilt: THREE.MeshStandardMaterial;
  readonly entryGiltRelief: THREE.MeshStandardMaterial;
  readonly verdigrisBronze: THREE.MeshStandardMaterial;
  readonly keyBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly blackGrease: THREE.MeshStandardMaterial;
  readonly torchWood: THREE.MeshStandardMaterial;
  readonly bracketBronze: THREE.MeshStandardMaterial;
  readonly rubbleAndSand: THREE.MeshStandardMaterial;
  readonly cobweb: THREE.MeshStandardMaterial;
  readonly webThread: THREE.MeshStandardMaterial;
  readonly wallJoint: THREE.MeshStandardMaterial;
  readonly spikeBronze: THREE.MeshStandardMaterial;
  readonly lightShaft: THREE.MeshBasicMaterial;
  readonly dustSheet: THREE.MeshBasicMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly doorHaze: THREE.MeshBasicMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly dispose: () => void;
}

export function createKeyroomMaterials(atlas: KeyroomTextureAtlas): KeyroomMaterials {
  const sandstoneFloor = new THREE.MeshStandardMaterial({
    name: 'keyroom_sandstone_floor',
    map: atlas.flagstoneFloor.map,
    roughnessMap: atlas.flagstoneFloor.roughnessMap,
    bumpMap: atlas.flagstoneFloor.bumpMap,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.02,
  });

  const sandstoneWall = new THREE.MeshStandardMaterial({
    name: 'keyroom_sandstone_wall',
    map: atlas.sandstoneBlock.map,
    roughnessMap: atlas.sandstoneBlock.roughnessMap,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.055,
    roughness: 0.88,
    metalness: 0.02,
  });

  const sandstoneSlab = new THREE.MeshStandardMaterial({
    name: 'keyroom_sandstone_slab',
    map: atlas.sandstoneBlock.map,
    roughnessMap: atlas.sandstoneBlock.roughnessMap,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.07,
    color: 0xd9c6ab,
    roughness: 0.92,
    metalness: 0.02,
  });

  const sandstonePedestal = new THREE.MeshStandardMaterial({
    name: 'keyroom_sandstone_pedestal',
    map: atlas.sandstoneBlock.map,
    roughnessMap: atlas.sandstoneBlock.roughnessMap,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.06,
    color: 0xe2cfb4,
    roughness: 0.9,
    metalness: 0.02,
  });

  const fixedCeiling = new THREE.MeshStandardMaterial({
    name: 'keyroom_fixed_ceiling',
    map: atlas.sandstoneBlock.map,
    roughnessMap: atlas.sandstoneBlock.roughnessMap,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.05,
    color: 0x5c4c3a,
    roughness: 0.95,
    metalness: 0.02,
  });

  const dropDoor = new THREE.MeshStandardMaterial({
    name: 'keyroom_drop_door',
    map: atlas.sandstoneBlock.map,
    roughnessMap: atlas.sandstoneBlock.roughnessMap,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.065,
    color: 0xc2ab8d,
    roughness: 0.9,
    metalness: 0.03,
  });

  const verdigrisBronze = new THREE.MeshStandardMaterial({
    name: 'keyroom_verdigris_bronze',
    map: atlas.verdigrisBronze.map,
    roughnessMap: atlas.verdigrisBronze.roughnessMap,
    bumpMap: atlas.verdigrisBronze.bumpMap,
    bumpScale: 0.032,
    color: KEYROOM_LOOK.patinaTint,
    // verdigris is a crust, not bare metal (look.ts)
    roughness: KEYROOM_LOOK.patinaRoughness,
    metalness: KEYROOM_LOOK.patinaMetalness,
  });

  const keyBronze = new THREE.MeshStandardMaterial({
    name: 'keyroom_key_bronze',
    map: atlas.verdigrisBronze.map,
    roughnessMap: atlas.verdigrisBronze.roughnessMap,
    bumpMap: atlas.verdigrisBronze.bumpMap,
    bumpScale: 0.025,
    color: 0x8cc7a6,
    roughness: KEYROOM_LOOK.patinaRoughness,
    metalness: KEYROOM_LOOK.patinaMetalness,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'keyroom_forged_iron',
    map: atlas.forgedIron.map,
    roughnessMap: atlas.forgedIron.roughnessMap,
    bumpMap: atlas.forgedIron.bumpMap,
    bumpScale: 0.03,
    roughness: 0.56,
    metalness: 0.84,
  });

  // Look round 7 (S07: the torches' brackets and bowls are dark bronze): the iron's maps under a bronze colour
  const bracketBronze = forgedIron.clone();
  bracketBronze.name = 'keyroom_bracket_bronze';
  // look round 11: bracket, shaft and bound head are one mesh; their colours are in the vertices (KEYROOM_LOOK.torchIronLinear and on)
  bracketBronze.color.setRGB(1, 1, 1);
  bracketBronze.vertexColors = true;
  // look round 8: the iron's dark sheet left the cone black beside its own flame; plain bronze colour
  bracketBronze.map = null;
  bracketBronze.roughness = 0.86;
  bracketBronze.metalness = 0.12;

  // Look round 11 (the lead's ruling): the way in toward the bridge, warm aged gilded bronze, after the bridge's own
  // hammered gold (src/world/bridge/materials.ts: 0xb28e3c, roughness 0.36, metalness 0.90; not touched). Less of
  // the metal's mirror here: the passage has no reflection capture, and bare metal would draw black between glints.
  const entryGilt = new THREE.MeshStandardMaterial({
    name: 'keyroom_entry_gilt',
    color: KEYROOM_LOOK.entryGiltColor,
    roughness: 0.46,
    metalness: 0.4,
    // it lies on the corridors kit's stone lining and lip: drawn before them where the two meet
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // look round 17: the entry slab's relief toward the bridge: the same gilt, its recesses darker by vertex shade
  const entryGiltRelief = entryGilt.clone();
  entryGiltRelief.name = 'keyroom_entry_gilt_relief';
  entryGiltRelief.vertexColors = true;

  const blackGrease = new THREE.MeshStandardMaterial({
    name: 'keyroom_black_grease',
    color: 0x14110e,
    roughness: 0.85,
    metalness: 0.0,
  });

  const torchWood = new THREE.MeshStandardMaterial({
    name: 'keyroom_torch_wood',
    map: atlas.torchWood.map,
    roughnessMap: atlas.torchWood.roughnessMap,
    bumpMap: atlas.torchWood.bumpMap,
    bumpScale: 0.035,
    roughness: 0.88,
    metalness: 0.02,
  });
  // look round 7 (S07; kit: a bronze cone with a bowl top): the shaft dark, bronze-brown, not bright wood
  torchWood.color.setRGB(0.3, 0.2, 0.11);

  const rubbleAndSand = new THREE.MeshStandardMaterial({
    name: 'keyroom_rubble_and_sand',
    color: KEYROOM_LOOK.sandColor,
    roughness: 0.94,
    metalness: 0.0,
  });
  // look round 17 (broken stone in heaps; in the pale sand's colour the lumps drew cream-white, in the walls' and the
  // pedestal's stone gold, brighter than all round them: they lie clear of the walls' soot and shares): the walls' stone as it draws in shade
  rubbleAndSand.color.setRGB(0.042, 0.028, 0.016); // (0.19, 0.125, 0.07 still drew cream under the fires)

  // Look round 7 (S07: webs as soft grey sheets in the corners): a thin grey film, densest at the corner it hangs
  // from, with fine spokes and rings in it and a torn rim that fades to nothing before the sheet's edge.
  const cobweb = new THREE.MeshStandardMaterial({
    name: 'keyroom_cobweb',
    color: KEYROOM_LOOK.webSheetColor,
    roughness: 1,
    metalness: 0.0,
    transparent: true,
    opacity: KEYROOM_LOOK.webSheetOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  cobweb.userData.softWeb = true;
  cobweb.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWebUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWebUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWebUv;')
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        #include <map_fragment>
        vec2 webD = (vWebUv - 0.5) * 2.0;
        float webR = length(webD);
        float webA = atan(webD.y, webD.x);
        float webSpokeAt = webA * (26.0 / 6.2831853) + 0.3 * sin(webA * 5.0 + 1.7);
        float webSpokeDist = abs(fract(webSpokeAt) - 0.5);
        float webSpoke = 1.0 - smoothstep(0.0, 0.03 / max(webR, 0.08) + fwidth(webSpokeAt), webSpokeDist);
        float webRingAt = webR * 13.0 + 2.2 * webSpokeDist * webSpokeDist + 0.2 * sin(webA * 9.0);
        float webRing = 1.0 - smoothstep(0.0, 0.09 + fwidth(webRingAt), abs(fract(webRingAt) - 0.5));
        float webPatch = 0.5 + 0.5 * sin(webA * 7.0 + webR * 9.0) * sin(webA * 13.0 - webR * 5.0 + 2.0);
        float webFade = 1.0 - smoothstep(0.5 + 0.34 * webPatch, 0.97, webR);
        float webBody = 0.3 + 0.34 * webPatch;
        diffuseColor.a = clamp(diffuseColor.a * webFade * (0.25 + webBody + 0.3 * max(webSpoke, webRing * 0.6)), 0.0, 1.0);
        `,
      );
  };
  cobweb.customProgramCacheKey = (): string => 'keyroom_web_sheet_2';

  // Soft falling streaks that fade out before the sheet's edge (shared/softWebs.ts): no see-through slab
  const dustSheet = softenDustSheetMaterial(
    new THREE.MeshBasicMaterial({
      name: 'keyroom_dust_sheet',
      color: 0xcfa468,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const dustMote = fadeWithDistance(softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'keyroom_dust_mote',
      color: KEYROOM_LOOK.moteColor,
      transparent: true,
      opacity: KEYROOM_LOOK.moteOpacity,
      depthWrite: false,
    }),
  ), 'keyroom_soft_mote_far1');

  // Hanging dust in the torch's light: soft additive puffs in a share of the fire's own colour
  const doorHaze = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'keyroom_door_haze',
      transparent: true,
      opacity: KEYROOM_LOOK.doorHazeOpacity,
      depthWrite: false,
    }),
  );
  doorHaze.color.setRGB(
    KEYROOM_LOOK_FIRE_LINEAR[0] * KEYROOM_LOOK.doorHazeShare,
    KEYROOM_LOOK_FIRE_LINEAR[1] * KEYROOM_LOOK.doorHazeShare,
    KEYROOM_LOOK_FIRE_LINEAR[2] * KEYROOM_LOOK.doorHazeShare,
  );


  // Soft fire plumes (no cone): a hot pale core inside a wider amber body (shared/softFlames.ts)
  const { flameCore, flameOuter } = createTorchPlumeMaterials('keyroom');
  // look round 5: the heart of the flame yellow-white (S07); set on this unit's own copies, the shared file is untouched
  flameCore.uniforms.uColorCore.value.setHex(KEYROOM_LOOK.flameCoreHex[0]);
  flameCore.uniforms.uColorMid.value.setHex(KEYROOM_LOOK.flameCoreHex[1]);
  flameCore.uniforms.uColorTip.value.setHex(KEYROOM_LOOK.flameCoreHex[2]);
  for (const k of ['uColorCore', 'uColorMid', 'uColorTip'] as const) {
    flameCore.uniforms[k].value.multiplyScalar(KEYROOM_LOOK.flameGain[0]);
    flameOuter.uniforms[k].value.multiplyScalar(KEYROOM_LOOK.flameGain[1]);
  }
  // look round 5 (S07: a tall flame with a blue root on the torch's head): this unit's own copies of the plume's
  // program stand taller and narrower and begin at the torch's head, not under it; the outer body is blue at its
  // root. Only the text of these two materials is changed; the shared file is untouched.
  for (const m of [flameCore, flameOuter]) {
    m.fragmentShader = m.fragmentShader
      .replace('float crest = 0.30 + 0.62 *', `float crest = ${KEYROOM_LOOK.flameCrest[0].toFixed(3)} + ${KEYROOM_LOOK.flameCrest[1].toFixed(3)} *`)
      .replace('smoothstep(0.45, 1.0, abs(x))', `smoothstep(${KEYROOM_LOOK.flameSide[0].toFixed(3)}, ${KEYROOM_LOOK.flameSide[1].toFixed(3)}, abs(x))`)
      .replace(
        'alpha *= uOpacity;',
        // the pale core begins a little above the outer body's root, so the root's blue is seen under it
        `alpha *= uOpacity * smoothstep(${(KEYROOM_LOOK.flameRoot[0] + (m === flameCore ? KEYROOM_LOOK.flameCoreRootLift : 0)).toFixed(3)}, ${(KEYROOM_LOOK.flameRoot[1] + (m === flameCore ? KEYROOM_LOOK.flameCoreRootLift : 0)).toFixed(3)}, y);`,
      );
  }
  flameOuter.fragmentShader = flameOuter.fragmentShader.replace(
    'alpha *= uOpacity',
    `col = mix(col, vec3(${KEYROOM_LOOK.flameRootBlueLinear.map((v) => v.toFixed(3)).join(', ')}), (1.0 - smoothstep(${KEYROOM_LOOK.flameRoot[1].toFixed(3)}, ${(KEYROOM_LOOK.flameRoot[1] + 0.14).toFixed(3)}, y)) * (1.0 - smoothstep(0.08, 0.42, abs(x))));\n    alpha *= uOpacity`,
  );

  // Thin grey web threads (look round 2): plain matte grey, no sheet
  // look round 7 (the lead: the webs read as straight white scratches): the threads are faint, in the gallery's thread colour
  const webThread = new THREE.MeshStandardMaterial({ name: 'keyroom_web_thread', color: 0xa39e92, roughness: 1, metalness: 0, transparent: true, opacity: KEYROOM_LOOK.cobwebOpacity, depthWrite: false });
  webThread.color.setRGB(KEYROOM_LOOK_COBWEB_LINEAR[0], KEYROOM_LOOK_COBWEB_LINEAR[1], KEYROOM_LOOK_COBWEB_LINEAR[2]);
  // The webs are threads of their own (thin cylinders), not a film with threads drawn on it: there is no sheet to
  // show. The shared check for "no plain web film" (shared/softVfx.test.ts) reads this mark; it is set by hand here.
  webThread.userData.softWeb = true;

  // The bottom of the walls' joints: dark matte stone in shadow
  // the joints' colour is in the vertices (dark between the walls' blocks, pale dust between the floor's flags)
  const wallJoint = new THREE.MeshStandardMaterial({ name: 'keyroom_wall_joint', color: 0xffffff, vertexColors: true, roughness: 1, metalness: 0 });
  // look round 12 (the lead: crisp pale joints): at a grazing fire the joints' flat bottoms drew pale by the fires'
  // mirror glint alone; a joint is dust and shade, it takes the fires' diffuse light only
  wallJoint.onBeforeCompile = (shader): void => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n\treflectedLight.directSpecular *= 0.0;\n\treflectedLight.indirectSpecular *= 0.0;',
    );
  };
  wallJoint.customProgramCacheKey = (): string => 'keyroom_wall_joint_matte_1';

  // The spikes: the bronze sheet under painted metal and crust (vertex colours), smooth enough to catch the fire
  const spikeBronze = verdigrisBronze.clone();
  spikeBronze.name = 'keyroom_spike_bronze';
  // look round 8 (S07: lit sides pale, L 56.5 against 15.5 in shadow): the sheet's map darkens the painted colour; lifted
  spikeBronze.color.setRGB(3.4, 3.4, 3.4); // look round 17 (lit half L 45.6 against S07's 59.1): 3.0 before
  spikeBronze.vertexColors = true;
  spikeBronze.roughness = KEYROOM_LOOK.spikeRoughness;
  // look round 7 (the lead: glossy cones with white glints; S07: matte): no gloss map, little of the metal's mirror
  spikeBronze.roughnessMap = null;
  spikeBronze.metalness = KEYROOM_LOOK.spikeMetalness;

  // Torchlight in hanging dust: added light only where the sheets lie, soft by its vertex colours
  const lightShaft = new THREE.MeshBasicMaterial({
    name: 'keyroom_light_shaft',
    transparent: true,
    opacity: KEYROOM_LOOK.shaftOpacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexColors: true,
    side: THREE.DoubleSide,
    fog: false,
  });
  lightShaft.color.setRGB(KEYROOM_LOOK.shaftColorLinear[0], KEYROOM_LOOK.shaftColorLinear[1], KEYROOM_LOOK.shaftColorLinear[2]);
  // look round 12: a sheet of lit dust seen on edge fades out, so a shaft is soft from anywhere in the room and never
  // a line (round 9's read as scratches); the level sheets of haze over the floor keep their fullness
  lightShaft.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKrShaftW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvKrShaftW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKrShaftW;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
\t{
\t\tvec3 krSn = normalize(cross(dFdx(vKrShaftW), dFdy(vKrShaftW)));
\t\tfloat krSf = abs(dot(krSn, normalize(cameraPosition - vKrShaftW)));
\t\tdiffuseColor.rgb *= mix(smoothstep(${KEYROOM_LOOK.shaftEdgeFade[0].toFixed(2)}, ${KEYROOM_LOOK.shaftEdgeFade[1].toFixed(2)}, krSf), 1.0, step(0.9, abs(krSn.y)));
\t}`,
      );
  };
  lightShaft.customProgramCacheKey = () => 'keyroom_light_shaft_edgefade_1';

  const all: THREE.Material[] = [
    spikeBronze,
    lightShaft,
    webThread,
    wallJoint,
    sandstoneFloor,
    sandstoneWall,
    sandstoneSlab,
    sandstonePedestal,
    fixedCeiling,
    dropDoor,
    entryGilt,
    entryGiltRelief,
    verdigrisBronze,
    keyBronze,
    forgedIron,
    bracketBronze,
    blackGrease,
    torchWood,
    rubbleAndSand,
    cobweb,
    dustSheet,
    dustMote,
    doorHaze,
    flameCore,
    flameOuter,
  ];

  return {
    sandstoneFloor,
    sandstoneWall,
    sandstoneSlab,
    sandstonePedestal,
    fixedCeiling,
    dropDoor,
    entryGilt,
    entryGiltRelief,
    verdigrisBronze,
    keyBronze,
    forgedIron,
    bracketBronze,
    blackGrease,
    torchWood,
    rubbleAndSand,
    cobweb,
    webThread,
    wallJoint,
    spikeBronze,
    lightShaft,
    dustSheet,
    dustMote,
    doorHaze,
    flameCore,
    flameOuter,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
