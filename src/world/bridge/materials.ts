// Shared PBR material palette for Area 5 (The blade bridge), derived from config/look.json and kit/04-LOOK.md.
// All textures come from createBridgeTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import type { BridgeTextureAtlas } from './textures';

export interface BridgeMaterials {
  readonly chasmWall: THREE.MeshStandardMaterial;
  readonly chasmArch: THREE.MeshStandardMaterial;
  readonly ceilingStone: THREE.MeshStandardMaterial;
  readonly shaftVoid: THREE.MeshStandardMaterial;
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
    normalScale: new THREE.Vector2(0.46, 0.46),
    color: 0xeae4dc,
    roughness: 0.92,
    metalness: 0.02,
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
    normalScale: new THREE.Vector2(0.30, 0.30),
    color: 0x524c44,
    roughness: 0.95,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const shaftVoid = new THREE.MeshStandardMaterial({
    name: 'bridge_shaft_void',
    color: 0x040404,
    roughness: 0.99,
    metalness: 0.0,
  });

  const ledgeStone = new THREE.MeshStandardMaterial({
    name: 'bridge_ledge_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    normalMap: atlas.bridgeDeck.normalMap,
    normalScale: new THREE.Vector2(0.46, 0.46),
    color: 0xebe4da,
    roughness: 0.88,
    metalness: 0.02,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  const bridgeDeck = new THREE.MeshStandardMaterial({
    name: 'bridge_deck_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    normalMap: atlas.bridgeDeck.normalMap,
    normalScale: new THREE.Vector2(0.46, 0.46),
    color: 0xf4eee4,
    roughness: 0.84,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const farWallStone = new THREE.MeshStandardMaterial({
    name: 'bridge_far_wall_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    color: 0xc2a888,
    roughness: 0.92,
    metalness: 0.02,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  // Matt beaten antique gold leaf for far columns & doorway surround (darker toward edges via vertex colors, NO mirror reflections — S06)
  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'bridge_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    normalMap: atlas.hammeredGold.normalMap,
    normalScale: new THREE.Vector2(0.30, 0.30),
    color: 0xe8ca78,
    roughness: 0.52,
    metalness: 0.48,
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
    color: 0xe6dcc8,
    roughness: 0.82,
    metalness: 0.04,
    envMap,
    envMapIntensity: 0,
  });

  // Carved weathered sandstone oil gutter flush with the chamber wall
  const oilGutterStone = new THREE.MeshStandardMaterial({
    name: 'bridge_oil_gutter_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: 0xd0c6b8,
    roughness: 0.93,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // Aged dark bronze pendulum blades with dim engraved rays, dull gold half-disc & thin honed edge (S06)
  const bladeBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_blade_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    normalMap: atlas.bladeBronze.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0xa8906e,
    roughness: 0.48,
    metalness: 0.62,
    envMap,
    envMapIntensity: 0,
  });

  const fireBowlBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_fire_bowl_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    normalMap: atlas.bladeBronze.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xb88c56,
    roughness: 0.40,
    metalness: 0.72,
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
    roughness: 0.62,
    metalness: 0.66,
    envMap,
    envMapIntensity: 0,
  });

  const emberBed = new THREE.MeshStandardMaterial({
    name: 'bridge_ember_bed',
    color: 0x3b1808,
    emissive: new THREE.Color(0xff7c24),
    emissiveIntensity: 2.0,
    roughness: 0.88,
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
            float turb = 0.11 * sin(y * 9.5 + vWorldPos.x * 6.0 - uTime * 7.5) * y
                       + 0.05 * cos(y * 18.0 - vWorldPos.z * 8.0 - uTime * 11.0) * y;
            float x = (vUv.x - 0.5 + turb) * 2.0;
            // Bright yellow-white base low in the bronze bowl tapering quickly into vivid orange (S06 — never a tall pale blob!)
            float halfW = mix(0.76, 0.06, pow(y, 1.05)) * (0.85 + 0.15 * sin(y * 14.0 + vWorldPos.z * 9.0 - uTime * 9.2));
            float dist = abs(x) / max(0.04, halfW);
            float core = exp(-dist * dist * 3.2) * smoothstep(0.0, 0.10, y) * smoothstep(0.74, 0.16, y);
            if (core < 0.015) discard;
            vec3 yellowWhite = vec3(3.10, 2.72, 1.65);
            vec3 vividOrange = vec3(2.20, 0.72, 0.05);
            vec3 col = mix(vividOrange, yellowWhite, smoothstep(0.20, 0.72, core) * smoothstep(0.62, 0.06, y));
            gl_FragColor = vec4(col * core * 0.96, core * 0.96);
          }
        `
        : /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            float y = vUv.y;
            float sway = 0.19 * sin(y * 7.4 + vWorldPos.x * 4.5 - uTime * 6.4) * y
                       + 0.09 * cos(y * 16.5 - vWorldPos.z * 7.2 - uTime * 10.4) * y;
            float x = (vUv.x - 0.5 + sway) * 2.0;
            // Tall vivid orange licking tongues with bright yellow-white lower heart (S06)
            float lick = 0.74 + 0.28 * sin(y * 14.0 + vWorldPos.x * 8.0 - uTime * 8.4)
                              + 0.16 * cos(y * 24.0 + vWorldPos.z * 11.0 - uTime * 12.1);
            float halfW = mix(0.88, 0.08, pow(y, 0.85)) * lick;
            float dist = abs(x) / max(0.05, halfW);
            float body = exp(-dist * dist * 2.05) * smoothstep(0.0, 0.04, y) * smoothstep(1.0, 0.12, y);
            float tongues = 0.56 + 0.44 * sin(x * 10.5 + y * 20.0 - uTime * 9.0 + vWorldPos.x * 3.0);
            float alpha = clamp(body * tongues * 1.45, 0.0, 0.98);
            if (alpha < 0.02) discard;
            vec3 baseGold = vec3(2.85, 1.38, 0.14);
            vec3 midOrange = vec3(2.55, 0.44, 0.015);
            vec3 tipAmber = vec3(1.90, 0.20, 0.005);
            vec3 col = mix(baseGold, midOrange, smoothstep(0.08, 0.42, y));
            col = mix(col, tipAmber, smoothstep(0.42, 0.94, y));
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

  // Thick lower-corner cobwebs catching warm firelight (S06)
  const cobweb = new THREE.MeshBasicMaterial({
    name: 'bridge_cobweb',
    map: atlas.cobwebWisp,
    color: 0xdcc49e,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  cobweb.userData.softWeb = true;

  const setFireEnvScale = (fireFactor01: number): void => {
    const f = fireFactor01 <= 0 ? 0 : fireFactor01;
    chasmWall.envMapIntensity = 0.04 * f;
    chasmArch.envMapIntensity = 0.03 * f;
    ceilingStone.envMapIntensity = 0.02 * f;
    ledgeStone.envMapIntensity = 0.12 * f;
    bridgeDeck.envMapIntensity = 0.17 * f;
    farWallStone.envMapIntensity = 0.06 * f;
    oilGutterStone.envMapIntensity = 0.04 * f;
    paintedPillar.envMapIntensity = 0.16 * f;
    hammeredGold.envMapIntensity = 0.46 * f;
    bladeBronze.envMapIntensity = 0.72 * f;
    fireBowlBronze.envMapIntensity = 0.85 * f;
    forgedIron.envMapIntensity = 0.46 * f;
    dustMote.opacity = 0.84 * Math.min(1, f);
    cobweb.opacity = 0.78 * Math.min(1, f);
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
    cobweb,
    envMap,
    setFireEnvScale,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
