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
  // Flat-faced weathered sandstone ashlar in ~12-13 courses, faint tooling, hairline joints (<= 2 px), warm tan under firelight (S06)
  const chasmWall = new THREE.MeshStandardMaterial({
    name: 'bridge_chasm_wall',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.26, 0.26),
    color: 0xe6e2dc,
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
    normalScale: new THREE.Vector2(0.32, 0.32),
    color: 0xe8edf4,
    roughness: 0.80,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const bridgeDeck = new THREE.MeshStandardMaterial({
    name: 'bridge_deck_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    normalMap: atlas.bridgeDeck.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    color: 0xeef3fa,
    roughness: 0.78,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const farWallStone = new THREE.MeshStandardMaterial({
    name: 'bridge_far_wall_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: 0xc8beb0,
    roughness: 0.91,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // Burnished antique gold leaf for slender far columns (clean metallic gold sheen, NOT orange plastic, S06)
  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'bridge_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    normalMap: atlas.hammeredGold.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: 0xf0d88c,
    roughness: 0.34,
    metalness: 0.72,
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

  // Thick dark aged bronze pendulum blades with gold rays, half-sun & narrow bright honed bronze edge (<= 6% radius, S06)
  const bladeBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_blade_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    normalMap: atlas.bladeBronze.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    color: 0xdcccb0,
    roughness: 0.32,
    metalness: 0.74,
    envMap,
    envMapIntensity: 0,
  });

  const fireBowlBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_fire_bowl_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    normalMap: atlas.bladeBronze.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xd4a468,
    roughness: 0.28,
    metalness: 0.82,
    envMap,
    envMapIntensity: 0,
  });

  // Heavy dark forged iron chains catching warm firelight rim highlights (S06)
  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'bridge_forged_iron',
    map: atlas.forgedIron.map,
    roughnessMap: atlas.forgedIron.roughnessMap,
    normalMap: atlas.forgedIron.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0x6c665e,
    roughness: 0.38,
    metalness: 0.78,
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
            // Crisp vivid orange licking tongues with serrated split tips (S06: 10.5-12.5% frame height, vivid orange)
            float lick = 0.68 + 0.30 * sin(y * 15.0 + vWorldPos.x * 8.0 - uTime * 8.4)
                              + 0.18 * cos(y * 26.0 + vWorldPos.z * 11.0 - uTime * 12.1);
            float halfW = mix(0.82, 0.04, pow(y, 0.92)) * lick;
            float dist = abs(x) / max(0.04, halfW);
            float body = exp(-dist * dist * 2.45) * smoothstep(0.0, 0.04, y) * smoothstep(0.98, 0.14, y);
            float tongues = 0.48 + 0.52 * sin(x * 11.5 + y * 22.0 - uTime * 9.0 + vWorldPos.x * 3.0);
            float alpha = clamp(body * tongues * 1.15, 0.0, 0.96);
            if (alpha < 0.02) discard;
            vec3 baseGold = vec3(2.35, 1.35, 0.14);
            vec3 midOrange = vec3(2.05, 0.52, 0.03);
            vec3 tipAmber = vec3(1.35, 0.18, 0.005);
            vec3 col = mix(baseGold, midOrange, smoothstep(0.06, 0.38, y));
            col = mix(col, tipAmber, smoothstep(0.38, 0.90, y));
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

  // Fine firelit cobweb strands in near corners and draped from chains (S06 — no white strips)
  const cobweb = new THREE.MeshBasicMaterial({
    name: 'bridge_cobweb',
    map: atlas.cobwebWisp,
    color: 0xe6d2ae,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  cobweb.userData.softWeb = true;

  const setFireEnvScale = (fireFactor01: number): void => {
    const f = fireFactor01 <= 0 ? 0 : fireFactor01;
    chasmWall.envMapIntensity = 0.02 * f;
    chasmArch.envMapIntensity = 0.02 * f;
    ceilingStone.envMapIntensity = 0.02 * f;
    ledgeStone.envMapIntensity = 0.20 * f;
    bridgeDeck.envMapIntensity = 0.18 * f;
    farWallStone.envMapIntensity = 0.08 * f;
    oilGutterStone.envMapIntensity = 0.04 * f;
    paintedPillar.envMapIntensity = 0.14 * f;
    hammeredGold.envMapIntensity = 0.82 * f;
    bladeBronze.envMapIntensity = 1.35 * f;
    fireBowlBronze.envMapIntensity = 1.85 * f;
    forgedIron.envMapIntensity = 1.20 * f;
    dustMote.opacity = 0.84 * Math.min(1, f);
    cobweb.opacity = 0.42 * Math.min(1, f);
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
