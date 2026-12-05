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
  // Warm sandy buff-tan desert sandstone in small mapped courses (~0.52m), firelit with shade between and above (vertexColors)
  const chasmWall = new THREE.MeshStandardMaterial({
    name: 'bridge_chasm_wall',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.21,
    color: 0xdfd0ba,
    roughness: 0.93,
    metalness: 0.02,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  const chasmArch = new THREE.MeshStandardMaterial({
    name: 'bridge_chasm_arch',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.055,
    color: 0x928e88,
    roughness: 0.91,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const ceilingStone = new THREE.MeshStandardMaterial({
    name: 'bridge_ceiling_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.045,
    color: 0x524e48,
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
    bumpMap: atlas.bridgeDeck.bumpMap,
    bumpScale: 0.20,
    color: 0xf0e4ce,
    roughness: 0.86,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const bridgeDeck = new THREE.MeshStandardMaterial({
    name: 'bridge_deck_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    bumpMap: atlas.bridgeDeck.bumpMap,
    bumpScale: 0.22,
    color: 0xece0cc,
    roughness: 0.88,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const farWallStone = new THREE.MeshStandardMaterial({
    name: 'bridge_far_wall_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.12,
    color: 0xc2b6a4,
    roughness: 0.90,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // True aged beaten hammered gold leaf (rich antique gold, high metalness + bold hammered relief, NOT washed pale yellow)
  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'bridge_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.30,
    color: 0xc89236,
    roughness: 0.34,
    metalness: 0.88,
    envMap,
    envMapIntensity: 0,
  });

  // Aged muted Egyptian painted bands at capital and foot (dusty lapis, terracotta, sage-teal & antique gold, S06):
  const paintedPillar = new THREE.MeshStandardMaterial({
    name: 'bridge_painted_pillar',
    map: atlas.paintedPillar.map,
    roughnessMap: atlas.paintedPillar.roughnessMap,
    bumpMap: atlas.paintedPillar.bumpMap,
    bumpScale: 0.08,
    color: 0xdcccb4,
    roughness: 0.84,
    metalness: 0.04,
    envMap,
    envMapIntensity: 0,
  });

  const oilGutterStone = new THREE.MeshStandardMaterial({
    name: 'bridge_oil_gutter_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.075,
    color: 0x9c8e7c,
    roughness: 0.92,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // Heavy forged aged bronze-gold pendulum blades: warm fire-catching bronze plate, gold relief hub & rays, bright honed edge (S06)
  const bladeBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_blade_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    bumpMap: atlas.bladeBronze.bumpMap,
    bumpScale: 0.11,
    color: 0xf2dba8,
    roughness: 0.34,
    metalness: 0.56,
    envMap,
    envMapIntensity: 0,
  });

  const fireBowlBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_fire_bowl_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    bumpMap: atlas.bladeBronze.bumpMap,
    bumpScale: 0.04,
    color: 0xe2c494,
    roughness: 0.36,
    metalness: 0.62,
    envMap,
    envMapIntensity: 0,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'bridge_forged_iron',
    map: atlas.forgedIron.map,
    roughnessMap: atlas.forgedIron.roughnessMap,
    bumpMap: atlas.forgedIron.bumpMap,
    bumpScale: 0.035,
    color: 0x38332e,
    roughness: 0.42,
    metalness: 0.86,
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
      blending: THREE.AdditiveBlending,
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
            float turb = 0.09 * sin(y * 9.0 + vWorldPos.x * 6.0 - uTime * 7.5) * y
                       + 0.04 * cos(y * 17.0 - vWorldPos.z * 8.0 - uTime * 11.0) * y;
            float x = (vUv.x - 0.5 + turb) * 2.0;
            // Dense golden-yellow heart of the fire low in the bronze bowl, feathering smoothly into orange (NEVER burnt flat white!)
            float halfW = mix(0.84, 0.08, pow(y, 1.15)) * (0.86 + 0.14 * sin(y * 13.0 + vWorldPos.z * 9.0 - uTime * 9.2));
            float dist = abs(x) / max(0.04, halfW);
            float core = exp(-dist * dist * 2.4) * smoothstep(0.0, 0.14, y) * smoothstep(0.95, 0.25, y);
            if (core < 0.015) discard;
            vec3 brightYellow = vec3(3.4, 2.75, 1.45);
            vec3 richOrange = vec3(2.4, 1.35, 0.22);
            vec3 col = mix(richOrange, brightYellow, smoothstep(0.14, 0.72, core) * (1.0 - y * 0.42));
            gl_FragColor = vec4(col * core * 0.95, core * 0.95);
          }
        `
        : /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            float y = vUv.y;
            float sway = 0.16 * sin(y * 6.8 + vWorldPos.x * 4.5 - uTime * 6.4) * y
                       + 0.07 * cos(y * 14.0 - vWorldPos.z * 7.2 - uTime * 10.4) * y;
            float x = (vUv.x - 0.5 + sway) * 2.0;
            // Tall roaring orange-yellow flames with distinct licking tongues (S06)
            float lick = 0.76 + 0.24 * sin(y * 13.0 + vWorldPos.x * 8.0 - uTime * 8.4)
                              + 0.14 * cos(y * 23.0 + vWorldPos.z * 11.0 - uTime * 12.1);
            float halfW = mix(0.88, 0.08, pow(y, 1.05)) * lick;
            float dist = abs(x) / max(0.05, halfW);
            float body = exp(-dist * dist * 2.0) * smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.20, y);
            float wisps = 0.72 + 0.28 * sin(x * 6.5 + y * 17.0 - uTime * 9.0 + vWorldPos.x * 3.0);
            float alpha = body * wisps * 0.85;
            if (alpha < 0.015) discard;
            vec3 baseGold = vec3(2.5, 1.55, 0.30);
            vec3 midOrange = vec3(1.95, 0.68, 0.06);
            vec3 tipAmber = vec3(1.15, 0.22, 0.01);
            vec3 col = mix(baseGold, midOrange, smoothstep(0.08, 0.50, y));
            col = mix(col, tipAmber, smoothstep(0.48, 0.94, y));
            gl_FragColor = vec4(col * alpha, alpha);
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

  // Gossamer cobwebs in the lower corners, on the near piers, and along both side walls (S06)
  const cobweb = new THREE.MeshBasicMaterial({
    name: 'bridge_cobweb',
    map: atlas.cobwebWisp,
    color: 0xd8ceb8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  cobweb.userData.softWeb = true;

  const setFireEnvScale = (fireFactor01: number): void => {
    const f = fireFactor01 <= 0 ? 0 : fireFactor01;
    chasmWall.envMapIntensity = 0.03 * f;
    chasmArch.envMapIntensity = 0.03 * f;
    ceilingStone.envMapIntensity = 0.02 * f;
    ledgeStone.envMapIntensity = 0.34 * f;
    bridgeDeck.envMapIntensity = 0.26 * f;
    farWallStone.envMapIntensity = 0.10 * f;
    oilGutterStone.envMapIntensity = 0.06 * f;
    paintedPillar.envMapIntensity = 0.20 * f;
    hammeredGold.envMapIntensity = 1.40 * f;
    bladeBronze.envMapIntensity = 2.80 * f;
    fireBowlBronze.envMapIntensity = 2.00 * f;
    forgedIron.envMapIntensity = 1.00 * f;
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
