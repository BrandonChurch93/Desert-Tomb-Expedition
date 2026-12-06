// Shared PBR material palette for Area 5 (The blade bridge), derived from config/look.json and kit/04-LOOK.md.
// All textures come from createBridgeTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import { softenDustSheetMaterial } from '../shared/softWebs';
import type { BridgeTextureAtlas } from './textures';

export interface BridgeMaterials {
  readonly chasmWall: THREE.MeshStandardMaterial;
  readonly chasmArch: THREE.MeshStandardMaterial;
  readonly ceilingStone: THREE.MeshStandardMaterial;
  readonly shaftVoid: THREE.MeshBasicMaterial;
  readonly ledgeStone: THREE.MeshStandardMaterial;
  readonly bridgeDeck: THREE.MeshStandardMaterial;
  readonly farWallStone: THREE.MeshStandardMaterial;
  readonly hammeredGold: THREE.MeshStandardMaterial;
  readonly paintedPillar: THREE.MeshStandardMaterial;
  readonly oilGutterStone: THREE.MeshStandardMaterial;
  readonly bladeBronze: THREE.MeshStandardMaterial;
  readonly fireBowlBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly emberBed: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dustShaft: THREE.MeshBasicMaterial;
  readonly cobweb: THREE.MeshBasicMaterial;
  readonly envMap: THREE.Texture | null;
  readonly setFireEnvScale: (fireFactor01: number) => void;
  readonly dispose: () => void;
}

export function createBridgeMaterials(
  atlas: BridgeTextureAtlas,
  envMap: THREE.Texture | null = null,
): BridgeMaterials {
  // Weathered warm amber sandstone ashlar with varied block tones, chipped corners & worn faces (S06)
  const chasmWall = new THREE.MeshStandardMaterial({
    name: 'bridge_chasm_wall',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    color: 0xd8d4ce,
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  const chasmArch = new THREE.MeshStandardMaterial({
    name: 'bridge_chasm_arch',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    color: 0x989086,
    roughness: 0.92,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const ceilingStone = new THREE.MeshStandardMaterial({
    name: 'bridge_ceiling_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    color: 0x342c24,
    roughness: 0.95,
    metalness: 0.0,
    envMap,
    envMapIntensity: 0,
  });

  // Deep abyss pit void floor/lower rock well below the descending ashlar wall courses (R24, S06)
  const shaftVoid = new THREE.MeshBasicMaterial({
    name: 'bridge_shaft_void',
    map: atlas.chasmWall.map,
    color: 0x625c54,
    vertexColors: true,
  });

  const ledgeStone = new THREE.MeshStandardMaterial({
    name: 'bridge_ledge_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    normalMap: atlas.bridgeDeck.normalMap,
    normalScale: new THREE.Vector2(0.72, 0.72),
    color: 0xb6ae9f,
    roughness: 0.93,
    metalness: 0.0,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  const bridgeDeck = new THREE.MeshStandardMaterial({
    name: 'bridge_deck_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    normalMap: atlas.bridgeDeck.normalMap,
    normalScale: new THREE.Vector2(0.72, 0.72),
    color: 0xc8c0b2,
    roughness: 0.93,
    metalness: 0.0,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  const farWallStone = new THREE.MeshStandardMaterial({
    name: 'bridge_far_wall_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    color: 0x9a948c,
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  // Matt beaten antique gold leaf for far columns & doorway surround (reads clearly without blowing out — R28 Item 2, S06)
  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'bridge_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    normalMap: atlas.hammeredGold.normalMap,
    normalScale: new THREE.Vector2(0.36, 0.36),
    color: 0xcab486,
    roughness: 0.78,
    metalness: 0.34,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  // Aged muted Egyptian painted bands at capital, collar and foot (lattice & chevrons; blue, red, teal, gold, S06):
  const paintedPillar = new THREE.MeshStandardMaterial({
    name: 'bridge_painted_pillar',
    map: atlas.paintedPillar.map,
    roughnessMap: atlas.paintedPillar.roughnessMap,
    normalMap: atlas.paintedPillar.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: 0xaeb6be,
    roughness: 0.84,
    metalness: 0.04,
    envMap,
    envMapIntensity: 0,
  });

  // Carved weathered dark stone oil gutter tucked into the shadowed left wall (Item E: low reflectance so it never glows orange)
  const oilGutterStone = new THREE.MeshStandardMaterial({
    name: 'bridge_oil_gutter_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: 0x2a2826,
    roughness: 0.96,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // Dark, matt, nearly black forged bronze pendulum blades with bold gold rays & narrow bright ground edge (R28 Item 1, S06)
  const bladeBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_blade_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    normalMap: atlas.bladeBronze.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xd6ccb8,
    roughness: 0.78,
    metalness: 0.24,
    envMap,
    envMapIntensity: 0,
  });

  const fireBowlBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_fire_bowl_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    normalMap: atlas.bladeBronze.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xa68454,
    roughness: 0.44,
    metalness: 0.58,
    envMap,
    envMapIntensity: 0,
  });

  // Dark forged iron chains with dull highlights (S06)
  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'bridge_forged_iron',
    map: atlas.forgedIron.map,
    roughnessMap: atlas.forgedIron.roughnessMap,
    normalMap: atlas.forgedIron.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0x565048,
    roughness: 0.80,
    metalness: 0.62,
    envMap,
    envMapIntensity: 0,
  });

  const emberBed = new THREE.MeshStandardMaterial({
    name: 'bridge_ember_bed',
    color: 0x2a140a,
    emissive: new THREE.Color(0xc85c18),
    emissiveIntensity: 0.35,
    roughness: 0.90,
    metalness: 0.05,
  });

  // Live roaring multi-tongue flames (blazing incandescent white-yellow core inside vivid golden-orange licking tongues, matching S06)
  const flameVert = /* glsl */ `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;
  const makeLiveFlameMat = (name: string, isCore: boolean): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({
      name,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: isCore ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: flameVert,
      fragmentShader: isCore
        ? /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            float y = vUv.y;
            float turb = 0.09 * sin(y * 10.5 + vWorldPos.x * 6.0 - uTime * 7.5) * y
                       + 0.04 * cos(y * 18.0 - vWorldPos.z * 8.0 - uTime * 11.0) * y;
            float x = (vUv.x - 0.5 + turb) * 2.0;
            // Compact small white-yellow heart at the base of the bowl inside orange tongues (Item B, S06)
            float halfW = mix(0.46, 0.04, pow(y, 1.25)) * (0.88 + 0.12 * sin(y * 14.0 + vWorldPos.z * 9.0 - uTime * 9.2));
            float dist = abs(x) / max(0.04, halfW);
            float core = exp(-dist * dist * 3.0) * smoothstep(0.0, 0.08, y) * smoothstep(0.56, 0.14, y);
            if (core < 0.015) discard;
            vec3 hotWhiteYellow = vec3(2.25, 1.82, 0.78);
            vec3 brightGold = vec3(2.05, 0.92, 0.14);
            vec3 col = mix(brightGold, hotWhiteYellow, smoothstep(0.22, 0.72, core) * smoothstep(0.52, 0.05, y));
            gl_FragColor = vec4(col * core * 0.84, core * 0.84);
          }
        `
        : /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            float y = vUv.y;
            float sway = 0.18 * sin(y * 8.2 + vWorldPos.x * 4.5 - uTime * 6.4) * y
                       + 0.09 * cos(y * 17.5 - vWorldPos.z * 7.2 - uTime * 10.4) * y;
            float x = (vUv.x - 0.5 + sway) * 2.0;
            // Warm orange multi-tongue flames with soft feathery edges (Item B, S06)
            float lick = 0.74 + 0.28 * sin(y * 14.0 + vWorldPos.x * 8.0 - uTime * 8.4)
                              + 0.18 * cos(y * 24.0 + vWorldPos.z * 11.0 - uTime * 12.1);
            float halfW = mix(0.86, 0.06, pow(y, 0.92)) * lick;
            float dist = abs(x) / max(0.05, halfW);
            float body = exp(-dist * dist * 2.85) * smoothstep(0.0, 0.06, y) * smoothstep(1.0, 0.18, y);
            float tongues = 0.52 + 0.48 * sin(x * 13.0 + y * 22.0 - uTime * 9.0 + vWorldPos.x * 3.0);
            float alpha = clamp(body * tongues * 1.10, 0.0, 0.88);
            if (alpha < 0.02) discard;
            vec3 coreGold = vec3(2.05, 0.94, 0.08);
            vec3 midOrange = vec3(1.85, 0.52, 0.03);
            vec3 tipOrange = vec3(1.38, 0.22, 0.01);
            vec3 col = mix(coreGold, midOrange, smoothstep(0.14, 0.50, y));
            col = mix(col, tipOrange, smoothstep(0.48, 0.94, y));
            gl_FragColor = vec4(col, alpha);
          }
        `,
    });
  const flameCore = makeLiveFlameMat('bridge_flame_core', true);
  const flameOuter = makeLiveFlameMat('bridge_flame_outer', false);

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'bridge_dust_mote',
      color: 0xffe2b0,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
  );

  // Pale volumetric light-shaft sheets falling from ceiling slot above golden door (R27 Item 3, S06: less yellow, Top_middle L* ~58.8, h ~65)
  const dustShaft = softenDustSheetMaterial(
    new THREE.MeshBasicMaterial({
      name: 'bridge_dust_shaft',
      color: 0xeadad0,
      transparent: true,
      opacity: 0.115,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    { streak: 0.44 },
  );

  // Fine translucent cobweb wisps one mostly sees through in both lower corners by the pits (R28 Item 6, S06)
  const cobweb = new THREE.MeshBasicMaterial({
    name: 'bridge_cobweb',
    map: atlas.cobwebWisp,
    color: 0xd0c4b0,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  cobweb.userData.softWeb = true;

  const setFireEnvScale = (fireFactor01: number): void => {
    const f = fireFactor01 <= 0 ? 0 : fireFactor01;
    chasmWall.envMapIntensity = 0.04 * f;
    chasmArch.envMapIntensity = 0.03 * f;
    ceilingStone.envMapIntensity = 0.02 * f;
    ledgeStone.envMapIntensity = 0.14 * f;
    bridgeDeck.envMapIntensity = 0.22 * f;
    farWallStone.envMapIntensity = 0.05 * f;
    oilGutterStone.envMapIntensity = 0.04 * f;
    paintedPillar.envMapIntensity = 0.16 * f;
    hammeredGold.envMapIntensity = 0.32 * f;
    bladeBronze.envMapIntensity = 0.20 * f;
    fireBowlBronze.envMapIntensity = 0.85 * f;
    forgedIron.envMapIntensity = 0.46 * f;
    dustMote.opacity = 0.88 * Math.min(1, f);
    dustShaft.opacity = 0.082 * Math.min(1, Math.max(0.45, f));
    cobweb.opacity = 0.42 * Math.min(1, Math.max(0.45, f));
  };

  const allMaterials: THREE.Material[] = [
    chasmWall,
    chasmArch,
    ceilingStone,
    shaftVoid,
    ledgeStone,
    bridgeDeck,
    farWallStone,
    hammeredGold,
    paintedPillar,
    oilGutterStone,
    bladeBronze,
    fireBowlBronze,
    forgedIron,
    emberBed,
    flameCore,
    flameOuter,
    dustMote,
    dustShaft,
    cobweb,
  ];

  return {
    chasmWall,
    chasmArch,
    ceilingStone,
    shaftVoid,
    ledgeStone,
    bridgeDeck,
    farWallStone,
    hammeredGold,
    paintedPillar,
    oilGutterStone,
    bladeBronze,
    fireBowlBronze,
    forgedIron,
    emberBed,
    flameCore,
    flameOuter,
    dustMote,
    dustShaft,
    cobweb,
    envMap,
    setFireEnvScale,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
