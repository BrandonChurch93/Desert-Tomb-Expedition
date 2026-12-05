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
  // Rough weathered desert sandstone in ~12-13 courses with real tangent-space normalMap relief & neutral-dark shadow tone (S06)
  const chasmWall = new THREE.MeshStandardMaterial({
    name: 'bridge_chasm_wall',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(1.75, 1.75),
    color: 0xd0ccc6,
    roughness: 0.94,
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
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: 0x928e88,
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
    normalScale: new THREE.Vector2(0.85, 0.85),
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
    normalMap: atlas.bridgeDeck.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    color: 0xd8d2c8,
    roughness: 0.88,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const bridgeDeck = new THREE.MeshStandardMaterial({
    name: 'bridge_deck_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    normalMap: atlas.bridgeDeck.normalMap,
    normalScale: new THREE.Vector2(1.55, 1.55),
    color: 0xd8d2c6,
    roughness: 0.88,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const farWallStone = new THREE.MeshStandardMaterial({
    name: 'bridge_far_wall_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    color: 0xbeb8ae,
    roughness: 0.91,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // Smooth beaten hammered gold leaf lit softly from the fires below (no glowing upright yellow bars, S06)
  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'bridge_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    normalMap: atlas.hammeredGold.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0xdcb868,
    roughness: 0.44,
    metalness: 0.78,
    envMap,
    envMapIntensity: 0,
  });

  // Aged muted Egyptian painted bands at capital, collar and foot (lattice & chevrons; blue, red, teal, gold, S06):
  const paintedPillar = new THREE.MeshStandardMaterial({
    name: 'bridge_painted_pillar',
    map: atlas.paintedPillar.map,
    roughnessMap: atlas.paintedPillar.roughnessMap,
    normalMap: atlas.paintedPillar.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    color: 0xe6dcc8,
    roughness: 0.82,
    metalness: 0.04,
    envMap,
    envMapIntensity: 0,
  });

  // Carved weathered sandstone oil gutter matching the chamber wall (NOT a brown wooden plank!)
  const oilGutterStone = new THREE.MeshStandardMaterial({
    name: 'bridge_oil_gutter_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    normalMap: atlas.chasmWall.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    color: 0xc8c4be,
    roughness: 0.93,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // Thick dark aged bronze pendulum blades with patina in hollows, warm wear on ridges & broad bright cutting bevel (S06)
  const bladeBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_blade_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    normalMap: atlas.bladeBronze.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    color: 0xd8ccb4,
    roughness: 0.34,
    metalness: 0.72,
    envMap,
    envMapIntensity: 0,
  });

  const fireBowlBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_fire_bowl_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    normalMap: atlas.bladeBronze.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    color: 0xdca86c,
    roughness: 0.26,
    metalness: 0.80,
    envMap,
    envMapIntensity: 0,
  });

  // Burnished wrought iron chains & pull chain that take firelight (NOT pitch-black cut-outs, S06)
  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'bridge_forged_iron',
    map: atlas.forgedIron.map,
    roughnessMap: atlas.forgedIron.roughnessMap,
    normalMap: atlas.forgedIron.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    color: 0x867e74,
    roughness: 0.44,
    metalness: 0.72,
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
            float core = exp(-dist * dist * 3.1) * smoothstep(0.0, 0.14, y) * smoothstep(0.92, 0.24, y);
            if (core < 0.015) discard;
            vec3 brightYellow = vec3(2.85, 2.25, 1.05);
            vec3 richOrange = vec3(1.95, 0.78, 0.08);
            vec3 col = mix(richOrange, brightYellow, smoothstep(0.20, 0.76, core) * (1.0 - y * 0.36));
            gl_FragColor = vec4(col * core * 1.05, core * 1.05);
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
            // Tall roaring orange-edged tongues with distinct split licks (no blown white blob, S06)
            float lick = 0.72 + 0.28 * sin(y * 13.0 + vWorldPos.x * 8.0 - uTime * 8.4)
                              + 0.16 * cos(y * 23.0 + vWorldPos.z * 11.0 - uTime * 12.1);
            float halfW = mix(0.84, 0.06, pow(y, 1.02)) * lick;
            float dist = abs(x) / max(0.05, halfW);
            float body = exp(-dist * dist * 2.35) * smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.18, y);
            float tongues = 0.64 + 0.36 * sin(x * 8.5 + y * 19.0 - uTime * 9.0 + vWorldPos.x * 3.0);
            float alpha = body * tongues * 0.62;
            if (alpha < 0.015) discard;
            vec3 baseGold = vec3(1.55, 0.84, 0.12);
            vec3 midOrange = vec3(1.32, 0.40, 0.03);
            vec3 tipAmber = vec3(0.85, 0.14, 0.005);
            vec3 col = mix(baseGold, midOrange, smoothstep(0.06, 0.45, y));
            col = mix(col, tipAmber, smoothstep(0.45, 0.92, y));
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
