// Async browser-side loader for the Blender-built Hero Interactive Tools:
// - Held Torch (T-A / DS T1): public/assets/tools/torch/
// - Bronze Pry Bar (T-B / DS P1): public/assets/tools/prybar/
// - Solar Disc Key (T-C / DS D1): public/assets/tools/disc/
// - Archaeological Soft-Bristle Brush: public/assets/props/brush.glb
//
// Each hero prop is a single-draw-call GLB (<= 6,000 tris) paired with baked 1024x1024
// albedo (sRGB), tangent-space normal (linear), and ORM (R=AO, G=Roughness, B=Metallic)
// maps, with zero emissive on wood/metal/stone.
//
// Safe in headless Node/Vitest environments: browser upgrades only run when `window` exists,
// preserving 100% of existing synchronous procedural stand-in tests.

import * as THREE from 'three';
import { isPartStandIn } from '../parts/register';
import { NEAR_LIGHT_KNEE_CEILING, TOOLS_BESIDE_FLAME_SHARE, applyNearLightKnee } from './nearLightKnee';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { waitForSharedFlameMaps } from './flameMaps';
import { handsShaderWarmupSlicer } from './shaderWarmupSlice';
import { loadSection, sectionLoadRetry } from '../core/sectionLoadRetry';
import type { ToolId } from '../walk/state-table';

// Shared single-parse cache for /assets/mechanisms/tomb_key.glb (Lead Ruling 538hk).
// Both mechanismLoader.ts (pedestal key) and heroLoader.ts (held key) await this cache so
// tomb_key.glb is fetched once, parsed once, and its three embedded 1024x1024 PBR maps are
// decoded once and shared as the same THREE.Texture / WebGLTexture objects across both call sites.
const sharedTombKeyPromises = new Map<string, Promise<GLTF>>();

export function loadSharedTombKeyGlb(
  url: string,
  gltfLoader?: GLTFLoader,
): Promise<GLTF> {
  const existing = sharedTombKeyPromises.get(url);
  if (existing) return existing;

  const loader = gltfLoader ?? new GLTFLoader();
  const promise = loader.loadAsync(url).catch((err) => {
    if (sharedTombKeyPromises.get(url) === promise) {
      sharedTombKeyPromises.delete(url);
    }
    throw err;
  });

  sharedTombKeyPromises.set(url, promise);
  return promise;
}

export function clearSharedTombKeyGlbCache(): void {
  sharedTombKeyPromises.clear();
}

export type HeroToolId = 'torch' | 'prybar' | 'disc' | 'brush' | 'key' | 'mask' | 'jewel';

export const HERO_TOOLS_BASE_URL = '/assets/tools';
export const HERO_PROPS_BASE_URL = '/assets/props';
export const HERO_MECHANISMS_BASE_URL = '/assets/mechanisms';
export const HERO_BURIAL_MASK_BASE_URL = '/assets/burial/mask';

export interface HeroToolSpec {
  readonly id: HeroToolId;
  readonly label: string;
  /** Optional base URL override when the asset lives outside HERO_TOOLS_BASE_URL (e.g. /assets/props). */
  readonly baseUrl?: string;
  readonly glb: string;
  /** When true, PBR maps are embedded inside the GLB material rather than loaded as external PNGs. */
  readonly embeddedMaps?: boolean;
  readonly albedo?: string;
  readonly normal?: string;
  readonly orm?: string;
  readonly manifest: string;
  /** Optional local alignment offset applied to the mounted GLB root to match the stand-in grip/crate origin. */
  readonly localPosition?: readonly [number, number, number];
  /** Optional local X/Y/Z rotations (radians) applied to the mounted GLB root to orient hero profile features. */
  readonly localRotationX?: number;
  readonly localRotationY?: number;
  readonly localRotationZ?: number;
  /** Optional uniform local scale applied to the mounted GLB root. */
  readonly localScale?: number;
  /** Static stand-in child mesh names hidden when the Blender hero GLB mounts (keeps dynamic flames/lights/anchors). */
  readonly standInMeshNames: readonly string[];
  /** Optional secondary GLB containing built BufferGeometries swapped onto named dynamic child meshes (e.g. torch flames/sparks). */
  readonly geometrySwapGlb?: string;
}

export const HERO_TOOL_SPECS: readonly HeroToolSpec[] = [
  {
    id: 'torch',
    label: 'Held Torch (T-A / DS T1)',
    glb: 'torch/torch.glb',
    geometrySwapGlb: 'torch/torch_flame.glb',
    albedo: 'torch/maps/torch_albedo.png',
    normal: 'torch/maps/torch_normal.png',
    orm: 'torch/maps/torch_orm.png',
    manifest: 'torch/manifest.json',
    standInMeshNames: [
      'torch_wood_shaft',
      'torch_leather_grip',
      'torch_brass_collars',
      'torch_oil_linen_head',
      'torch_iron_cage',
      'torch_ember_bed',
    ],
  },
  {
    id: 'prybar',
    label: 'Bronze Pry Bar (T-B / DS P1)',
    glb: 'prybar/prybar.glb',
    albedo: 'prybar/maps/prybar_albedo.png',
    normal: 'prybar/maps/prybar_normal.png',
    orm: 'prybar/maps/prybar_orm.png',
    manifest: 'prybar/manifest.json',
    // Q3 Trial 1: orient gooseneck hook & riveted leather belt loop into a clear 3/4 hero profile catching torchlight
    localRotationY: -0.78,
    standInMeshNames: [
      'prybar_forged_iron',
      'prybar_worn_edges',
      'prybar_cord_wrap',
      'prybar_belt_loop',
    ],
  },
  {
    id: 'disc',
    label: 'Solar Disc Key (T-C / DS D1)',
    glb: 'disc/disc.glb',
    albedo: 'disc/maps/disc_albedo.png',
    normal: 'disc/maps/disc_normal.png',
    orm: 'disc/maps/disc_orm.png',
    manifest: 'disc/manifest.json',
    standInMeshNames: [
      'sundisc_verdigris_body',
      'sundisc_burnished_rays',
      'sundisc_gold_studs',
      'sundisc_turquoise_studs',
      'sundisc_carnelian_studs',
    ],
  },
  {
    id: 'brush',
    label: 'Archaeologist Soft-Bristle Brush',
    baseUrl: HERO_PROPS_BASE_URL,
    glb: 'brush.glb',
    albedo: 'brush_albedo.png',
    normal: 'brush_normal.png',
    orm: 'brush_orm.png',
    manifest: 'manifest.json',
    // Aligns Y=0..0.246m Blender brush to stand-in buildExplorerBrush grip so ferrule & bristles clear MPFB knuckles cleanly
    localPosition: [0, -0.075, 0],
    localScale: 0.9,
    standInMeshNames: [
      'brush_wood_handle',
      'brush_iron_ferrule',
      'brush_bristles',
    ],
  },
  {
    id: 'key',
    label: 'Ancient Bronze Tomb Key (S07)',
    baseUrl: HERO_MECHANISMS_BASE_URL,
    glb: 'tomb_key.glb',
    embeddedMaps: true,
    manifest: 'manifest.json',
    // Order 495ev: align tomb_key.glb (0.369 m X-length, spiked bow at -X, shaft at 0, bit at +X/+Z)
    // upright-forward in the right hand: shaft seated cleanly inside the fist bore, notched bit above the
    // thumb pointing forward (-Z) toward the lock, and spiked sun-rayed bow clear below the pinky.
    localPosition: [-0.016, -0.016, -0.008],
    localRotationX: -0.32,
    localRotationY: Math.PI + 0.90,
    localRotationZ: Math.PI / 2,
    standInMeshNames: [
      'key_verdigris_bronze',
      'key_burnished_highlights',
    ],
  },
  {
    id: 'mask',
    label: 'Solid Gold Funerary Mask (T-F)',
    baseUrl: HERO_BURIAL_MASK_BASE_URL,
    glb: 'mask.glb',
    albedo: 'mask_albedo.png',
    normal: 'mask_normal.png',
    orm: 'mask_orm.png',
    manifest: 'manifest.json',
    // burial/mask/mask.glb lies face-up (+Y), crown -Z, collar +Z; +90 deg X stands it upright face +Z.
    // Scaled and offset above/forward of right.toolMount so the gold face reads cleanly with zero right-cuff cheek clip.
    localPosition: [-0.06, 0.115, -0.065],
    localRotationX: Math.PI / 2,
    localScale: 0.72,
    standInMeshNames: [
      'mask_hammered_gold',
      'mask_lapis_star_headdress',
      'mask_lapis_inlay',
      'mask_turquoise_inlay',
      'mask_carnelian_inlay',
      'mask_eye_sclera',
      'mask_eye_obsidian',
    ],
  },
  {
    id: 'jewel',
    label: 'Gold & Lapis Scarab Jewel (SR2 05)',
    baseUrl: HERO_PROPS_BASE_URL,
    glb: 'scarab_relic.glb',
    albedo: 'scarab_relic_albedo.png',
    normal: 'scarab_relic_normal.png',
    orm: 'scarab_relic_orm.png',
    manifest: 'manifest.json',
    // Lifts and tilts scarab_relic.glb above the right-hand fingers so the gold & lapis scarab presents cleanly with no palm burial.
    localPosition: [-0.006, 0.068, -0.018],
    localRotationX: 0.85,
    localRotationY: -0.22,
    localScale: 0.78,
    standInMeshNames: [],
  },
] as const;

export interface HeroToolManifest {
  readonly id: HeroToolId;
  readonly description: string;
  readonly builtBy: 'blender';
  readonly blenderVersion: string;
  readonly glb: string;
  readonly glbBytes: number;
  readonly maps: {
    readonly albedo: string;
    readonly normal: string;
    readonly orm: string;
    readonly resolution: number;
  };
  readonly metrics: {
    readonly triangles: number;
    readonly vertices: number;
    readonly drawCalls: number;
    readonly emissive: boolean;
    readonly aoMean: number;
    readonly roughnessMean: number;
    readonly metallicMean: number;
  };
  readonly bboxMeters: {
    readonly min: readonly [number, number, number];
    readonly max: readonly [number, number, number];
    readonly size: readonly [number, number, number];
  };
}

export interface LoadedHeroTool {
  readonly spec: HeroToolSpec;
  readonly root: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
  readonly geometrySwaps?: ReadonlyMap<string, THREE.BufferGeometry>;
  readonly dispose: () => void;
}

export interface LoadHeroToolsOptions {
  readonly baseUrl?: string;
  readonly toolIds?: readonly HeroToolId[];
  /** Called if a live-retry download attempt fails (used to hide stand-ins on refused downloads only). */
  readonly onAttemptFail?: (toolId: HeroToolId) => void;
}

async function loadPbrTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
  tex.colorSpace = colorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Q3 Trial 32: break up the machine-regular ribbed silhouette on the pry-bar
 * wrapped shaft (Y in [-0.100, +0.080]) into organic hand-wrapped leather/cord
 * overlaps with irregular strap widths, cross-wrap bunches, and slight end fray.
 */
function irregularizePrybarWrap(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute('position');
  if (!pos) return;
  const smoothstep01 = (t: number): number => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  // Deterministic non-uniform helical strap overlap bands (yCenter, halfWidth, tilt, bulge, phase)
  const overlaps: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-0.086, 0.0085, 0.0044, 0.0019, 0.4],
    [-0.067, 0.0108, -0.0052, 0.0024, 1.9],
    [-0.048, 0.0076, 0.0058, 0.0020, 3.1],
    [-0.029, 0.0118, 0.0038, 0.0025, 4.7],
    [-0.010, 0.0086, -0.0048, 0.0021, 0.9],
    [0.011, 0.0102, 0.0050, 0.0018, 2.5],
    [0.032, 0.0090, -0.0040, 0.0019, 5.2],
    [0.053, 0.0085, 0.0042, 0.0016, 1.3],
  ];
  let touched = false;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y < -0.100 || y > 0.080) continue;
    const r = Math.hypot(x, z);
    if (r < 0.0106 || r > 0.0146) continue;

    // Fade cleanly at top and bottom wrap terminations so shaft transitions stay sealed
    const endFade = smoothstep01((y + 0.100) / 0.009) * smoothstep01((0.080 - y) / 0.009);
    if (endFade <= 1e-4) continue;

    const theta = Math.atan2(z, x);
    // 1) Dampen the uniform regular rib oscillation toward mean wrap radius (~0.0126 m)
    const rMean = 0.0126;
    let rNew = rMean + (r - rMean) * (1.0 - 0.72 * endFade);

    // 2) Add irregular helical leather-strap overlap ledges & asymmetric doubled-over bunches
    let overlapBulge = 0;
    let yShift = 0;
    for (let k = 0; k < overlaps.length; k++) {
      const [yc, hw, tilt, bulge, ph] = overlaps[k];
      const yCurve = yc + tilt * Math.sin(theta + ph) + 0.0014 * Math.cos(theta * 2.0 - ph);
      const dy = y - yCurve;
      const u = dy / hw;
      if (Math.abs(u) < 1.35) {
        const env = Math.max(0, 1.0 - (u * u) / 1.82);
        const asym = 0.55 + 0.45 * Math.tanh(u * 2.1);
        const sideBias = 0.62 + 0.38 * Math.sin(theta * 1.0 + ph * 1.7);
        overlapBulge += bulge * env * env * asym * sideBias;
        yShift += 0.0009 * env * Math.sin(theta + ph);
      }
    }

    // 3) Subtle loose frayed bunch near bottom wrap end (Y = -0.092..-0.064) and organic hand-worn wobble
    const frayZone = smoothstep01((-0.058 - y) / 0.022) * endFade;
    const frayBump = frayZone * (0.0009 * Math.sin(theta * 3.0 + y * 130.0) + 0.0006 * Math.cos(theta * 5.0 - y * 210.0));
    const organicWobble =
      0.00055 * Math.sin(theta * 2.0 + y * 58.0 + 0.7) +
      0.00035 * Math.cos(theta * 3.0 - y * 95.0 + 2.1);

    rNew += (overlapBulge + frayBump + organicWobble) * endFade;
    const scale = rNew / r;
    pos.setXYZ(i, x * scale, y + yShift * endFade, z * scale);
    touched = true;
  }
  if (touched) {
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  }
}

/**
 * Q3 Trial 43: separate pry-bar materials to match DS P1 (cool charcoal-gunmetal forged iron
 * shaft & gooseneck with scraped bright silver-steel wear along the outer gooseneck shoulder,
 * warm saddle-brown riveted leather belt loop, and deep charcoal-black cord-wrapped grip).
 */
function tintPrybarMaterials(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute('position');
  const norm = geometry.getAttribute('normal');
  if (!pos) return;
  const smoothstep01 = (t: number): number => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm ? norm.getX(i) : 0;
    const ny = norm ? norm.getY(i) : 0;
    const nz = norm ? norm.getZ(i) : 0;
    const r = Math.hypot(x, z);

    // 1) Cord-wrapped handle grip (Y in [-0.098, +0.076]): deep charcoal-black coarse twine (DS P1)
    const wrapMask =
      smoothstep01((y + 0.098) / 0.008) *
      smoothstep01((0.076 - y) / 0.008) *
      smoothstep01((r - 0.0102) / 0.0012);

    // 2) Riveted leather belt loop collar & protruding ear (Y in [0.086, 0.128], z < 0.044 so claw tips are excluded, protruding beyond shaft r > 0.0126)
    const loopMask =
      smoothstep01((y - 0.086) / 0.006) *
      smoothstep01((0.128 - y) / 0.006) *
      smoothstep01((0.044 - z) / 0.005) *
      smoothstep01((r - 0.0126) / 0.0016);

    // 3) Q3 Trial 48 + 56 + 60 + 86: cool weathered gunmetal-pewter forged iron base with hand-forged hammer-dimple
    // & dark charcoal forge-scale mottle across the shaft & gooseneck (DS P1, zero runtime cost)
    const forgeDimple =
      0.5 +
      0.28 * Math.sin(y * 190.0 + x * 240.0 - z * 170.0) +
      0.22 * Math.cos(y * 340.0 - z * 260.0 + x * 150.0);
    const scalePit = smoothstep01((0.46 - forgeDimple) / 0.28);
    const forgeTone = 1.0 - 0.58 * scalePit;
    let cr = 0.17 * forgeTone;
    let cg = 0.26 * forgeTone;
    let cb = 0.50 * forgeTone;

    // 4) Q3 Trial 75 + 86 + 145: Signature DS P1 dark forged charcoal-iron body with localized bright scraped bare-steel
    // masonry gouge patch along the upper gooseneck shoulder, outer bend arch, and sharp octagonal bevel ridges
    const shoulderY = smoothstep01((y - 0.142) / 0.016) * smoothstep01((0.262 - y) / 0.012);
    const outerCurve = smoothstep01((0.068 - z) / 0.038) * smoothstep01((z + 0.024) / 0.020);
    const scrapeNoise =
      0.5 +
      0.30 * Math.sin(y * 165.0 + z * 135.0 + x * 195.0) +
      0.20 * Math.cos(y * 305.0 - z * 185.0 + 1.4);
    const scrapePatch = shoulderY * outerCurve * smoothstep01((scrapeNoise - 0.40) / 0.20);
    // Localized DS P1 bright scraped bare-steel masonry gouge on the camera-facing upper shoulder (y ~ 0.155..0.228)
    const gougeBand =
      smoothstep01((y - 0.152) / 0.014) *
      smoothstep01((0.232 - y) / 0.014) *
      smoothstep01((0.016 - z) / 0.016);
    const gougeStreak =
      0.5 +
      0.32 * Math.sin(y * 115.0 - x * 280.0 + z * 190.0) +
      0.18 * Math.cos(y * 260.0 + x * 520.0 - z * 240.0);
    const masonryGouge =
      gougeBand *
      smoothstep01((gougeStreak - 0.56) / 0.18) *
      smoothstep01((Math.abs(nx) * 0.65 + Math.max(0, -nz) * 0.55 - 0.22) / 0.34);
    // Crisp worn steel highlight along sharp octagonal shaft bevels above the riveted belt loop and outer hook ridge
    const shaftAz = Math.atan2(z, x);
    const octArris = Math.pow(0.5 + 0.5 * Math.cos(shaftAz * 8.0), 4.0);
    const octBevel =
      smoothstep01((y - 0.124) / 0.010) *
      smoothstep01((0.258 - y) / 0.016) *
      Math.max(
        smoothstep01((Math.abs(nx) * 0.55 + Math.abs(nz) * 0.45 - 0.52) / 0.22) * (0.32 + 0.28 * forgeDimple),
        octArris * smoothstep01((0.030 - z) / 0.008) * (0.48 + 0.34 * forgeDimple),
      );
    // Q3 Trial 106 + 125: hand-forged hammer-peen facet variation, octagonal arris burnish, & diagonal stone-scuff
    // steel catchlights along the octagonal pry-bar shaft faces between the riveted belt loop and gooseneck (y ~ 0.130..0.225)
    const shaftZone =
      smoothstep01((y - 0.128) / 0.010) *
      smoothstep01((0.228 - y) / 0.016) *
      smoothstep01((0.030 - z) / 0.008);
    const peenAngle = Math.atan2(nz, nx);
    const peenFacet =
      0.5 +
      0.5 *
        Math.sin(y * 265.0 + peenAngle * 4.0) *
        Math.cos(y * 140.0 - x * 320.0 + z * 210.0);
    const shaftScuff =
      shaftZone *
      smoothstep01((peenFacet - 0.55) / 0.25) *
      (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(y * 440.0 + x * 620.0 - z * 340.0), 2.0));
    const peenShade = 1.0 - 0.24 * shaftZone * smoothstep01((0.44 - peenFacet) / 0.28) * (1.0 - 0.65 * octArris);
    const steelWear = Math.min(1, scrapePatch * 1.42 + octBevel + shaftScuff * 0.56);
    // Gooseneck U-bend inner-arch charcoal forge-scale shadow (ny < -0.2), scratched-steel inner-throat grazing
    // highlight (Re-Judge 203 Gap #3, Trial 139), & outer fulcrum scraped-steel crest (ny > 0.35, DS P1, Trial 99)
    const hookInnerArch =
      smoothstep01((y - 0.172) / 0.014) *
      smoothstep01((0.246 - y) / 0.014) *
      smoothstep01((z - 0.002) / 0.012) *
      smoothstep01((0.058 - z) / 0.012) *
      smoothstep01((-ny - 0.18) / 0.35);
    // Scratched-steel grazing bevel catchlight along the inner hooked throat rims to separate it from warm gold columns
    const throatScratch =
      0.58 +
      0.28 * Math.sin(z * 520.0 + y * 280.0) +
      0.14 * Math.cos(x * 840.0 - z * 410.0);
    const throatFacing = Math.max(-ny, -ny * 0.70 - nz * 0.70);
    const throatRimGraze =
      smoothstep01((y - 0.162) / 0.014) *
      smoothstep01((0.248 - y) / 0.014) *
      smoothstep01((z - 0.004) / 0.012) *
      smoothstep01((0.064 - z) / 0.012) *
      smoothstep01((throatFacing - 0.02) / 0.34) *
      (0.50 + 0.50 * smoothstep01((Math.abs(nx) - 0.12) / 0.34)) *
      throatScratch;
    // Outer gooseneck fulcrum arch crest & lateral bevel edge scrape (DS P1, Trial 99 + 144)
    const archScrape =
      0.66 +
      0.22 * Math.sin(z * 420.0 - y * 240.0) +
      0.12 * Math.cos(x * 760.0 + z * 310.0);
    const hookOuterCrest =
      smoothstep01((y - 0.210) / 0.016) *
      smoothstep01((Math.max(ny, ny * 0.72 + nz * 0.55) - 0.24) / 0.38) *
      (0.72 + 0.28 * scrapeNoise) *
      (0.88 + 0.34 * smoothstep01((Math.abs(nx) - 0.16) / 0.34) * archScrape);
    const innerScale = (1.0 - 0.48 * hookInnerArch * (1.0 - 0.72 * throatRimGraze)) * peenShade;
    cr = (cr + (steelWear + hookOuterCrest * 1.15) * 0.78) * innerScale + throatRimGraze * 0.54 + masonryGouge * 1.95;
    cg = (cg + (steelWear + hookOuterCrest * 1.15) * 1.48) * innerScale + throatRimGraze * 1.02 + masonryGouge * 2.95;
    cb = (cb + (steelWear + hookOuterCrest * 1.15) * 3.10) * innerScale + throatRimGraze * 2.16 + masonryGouge * 4.85;

    // 5) Nail-puller claw tips (z > 0.038, y < 0.175): ground bare-steel chisel tips, longitudinal
    //    pry-scuff striations, crisp outer bevel catchlights, recessed V-slot shadow, & dark forged-scale bevel shoulder (DS P1, Trial 95 + 114 + 136)
    const clawMask = smoothstep01((z - 0.038) / 0.012) * smoothstep01((0.175 - y) / 0.018);
    if (clawMask > 0.001) {
      // Brighter freshly scraped chisel edge toward the very tips of the twin prongs
      const tipBright = smoothstep01((0.160 - y) / 0.022) * smoothstep01((z - 0.044) / 0.014);
      // Crisp outer ground-bevel steel catchlight along the lateral edges of each prong
      const outerEdgeGleam =
        smoothstep01((Math.abs(x) - 0.0044) / 0.0044) *
        smoothstep01((0.166 - y) / 0.018) *
        smoothstep01((z - 0.042) / 0.012);
      // Dark forged-scale transition right where the ground bevel meets the hammered iron neck
      const bevelShoulder = Math.exp(-Math.pow((y - 0.167) / 0.0082, 2)) * smoothstep01((0.056 - z) / 0.010);
      // Recessed forged-scale shadow inside the central nail-puller V-slot (|x| small)
      const slotShadow = smoothstep01((0.0054 - Math.abs(x)) / 0.0030) * smoothstep01((y - 0.126) / 0.016);
      // Fine longitudinal grind/pry striations along the steel bevel face
      const grindScratch =
        0.90 +
        0.12 * Math.sin(x * 780.0 + y * 140.0) +
        0.06 * Math.cos(x * 1340.0 - z * 220.0);
      const clawTone =
        (0.34 + 0.56 * tipBright + 0.26 * outerEdgeGleam) *
        (1.0 - 0.68 * bevelShoulder) *
        (1.0 - 0.76 * slotShadow) *
        grindScratch;
      cr = cr * (1 - clawMask) + 0.32 * clawTone * clawMask;
      cg = cg * (1 - clawMask) + 0.38 * clawTone * clawMask;
      cb = cb * (1 - clawMask) + 0.48 * clawTone * clawMask;
    }

    // Blend leather belt loop (rich dark oiled saddle-chestnut leather with burnished top/bottom edges,
    // stitched perimeter grooves, shaft contact crease, & 3D molded antique-brass rivets, DS P1, Q3 Trial 71 + 89)
    // Crisp contact AO cast onto the forged iron shaft right above and below the leather keeper band
    const collarShadow =
      (1.0 - loopMask) *
      (Math.exp(-Math.pow((y - 0.127) / 0.0045, 2)) + Math.exp(-Math.pow((y - 0.101) / 0.0045, 2))) *
      smoothstep01((0.044 - z) / 0.006);
    if (collarShadow > 0.01) {
      const cAO = Math.min(1, collarShadow);
      cr *= 1.0 - 0.56 * cAO;
      cg *= 1.0 - 0.58 * cAO;
      cb *= 1.0 - 0.60 * cAO;
    }
    if (loopMask > 0.001) {
      // Belt loop spans y = [0.103, 0.125]; darken both top and bottom burnished leather edges symmetrically
      // and deepen oil-stain crease where the strap hugs the octagonal shaft (Q3 Trial 129 + 138, DS P1)
      const loopEdge = smoothstep01((y - 0.103) / 0.0044) * smoothstep01((0.125 - y) / 0.0044);
      const shaftHugAO = 0.70 + 0.30 * smoothstep01((r - 0.0130) / 0.0024);
      const leatherGrain =
        0.79 +
        0.13 * Math.sin(y * 420.0 + x * 310.0 + z * 270.0) +
        0.08 * Math.cos(x * 580.0 - z * 490.0 + y * 190.0);
      // Saddle-stitch perimeter groove along top (y ~ 0.1218) and bottom (y ~ 0.1062) margins of the leather strap
      const stitchRow = Math.max(
        Math.exp(-Math.pow((y - 0.1218) / 0.0012, 2)),
        Math.exp(-Math.pow((y - 0.1062) / 0.0012, 2)),
      );
      const stitchDash = 0.52 + 0.48 * Math.sin(Math.atan2(z, x) * 26.0 + x * 320.0);
      const stitchGroove = 1.0 - 0.50 * stitchRow * stitchDash;
      const edgeShade = (0.18 + 0.82 * loopEdge) * shaftHugAO * leatherGrain * stitchGroove;
      // Exact 3D molded rivet domes on both ±Z leather strap ears at (y = 0.1140, |z| = 0.0147, x < -0.0068 or x > +0.0038)
      const az = Math.abs(z);
      const rivetDist = Math.hypot(y - 0.114, az - 0.0147);
      const rivetFace = Math.max(
        smoothstep01((-0.0056 - x) / 0.0014),
        smoothstep01((x - 0.0026) / 0.0014)
      );
      const brassRivet = rivetFace * smoothstep01((0.0034 - rivetDist) / 0.0009);
      const rivetCrown = rivetFace * smoothstep01((0.0022 - rivetDist) / 0.0015);
      const socketRing =
        rivetFace *
        smoothstep01((0.0054 - rivetDist) / 0.0012) *
        (1 - brassRivet);
      const socketShade = 1.0 - 0.88 * socketRing;
      // Rich oiled saddle-chestnut leather body (DS P1, Order 495el) + prominent domed antique-brass snap studs
      const br = 3.15 + 1.65 * rivetCrown;
      const bg = 2.68 + 1.48 * rivetCrown;
      const bb = 0.62 + 0.46 * rivetCrown;
      // Oiled saddle-leather bend burnish on protruding ears & subtle waxed-linen stitch highlights (no fake metallic rim glint on leather)
      const strapBendWear =
        smoothstep01((r - 0.0144) / 0.0026) *
        loopEdge *
        (0.68 + 0.32 * leatherGrain) *
        (1 - brassRivet) *
        (1 - socketRing);
      const stitchThread =
        stitchRow *
        smoothstep01((stitchDash - 0.72) / 0.22) *
        (1 - brassRivet);
      const lr =
        (0.34 * edgeShade * socketShade + 0.15 * strapBendWear + 0.11 * stitchThread) * (1 - brassRivet) +
        br * brassRivet;
      const lg =
        (0.135 * edgeShade * socketShade + 0.068 * strapBendWear + 0.075 * stitchThread) * (1 - brassRivet) +
        bg * brassRivet;
      const lb =
        (0.042 * edgeShade * socketShade + 0.024 * strapBendWear + 0.038 * stitchThread) * (1 - brassRivet) +
        bb * brassRivet;
      cr = cr * (1 - loopMask) + lr * loopMask;
      cg = cg * (1 - loopMask) + lg * loopMask;
      cb = cb * (1 - loopMask) + lb * loopMask;
    }
    // Crisp bare-steel chamfer glint on the iron retaining shoulder directly above the cord wrap (y ~ 0.078..0.102, Trial 121)
    const lowerIronChamfer =
      (1.0 - loopMask) *
      (1.0 - wrapMask) *
      Math.max(
        Math.exp(-Math.pow((y - 0.082) / 0.0068, 2)),
        0.85 * Math.exp(-Math.pow((y - 0.098) / 0.0052, 2))
      ) *
      smoothstep01((0.044 - z) / 0.006) *
      (0.58 + 0.42 * smoothstep01((Math.abs(ny) + 0.08) / 0.50));
    if (lowerIronChamfer > 0.01) {
      cr += 0.48 * lowerIronChamfer;
      cg += 0.72 * lowerIronChamfer;
      cb += 1.24 * lowerIronChamfer;
    }

    // Blend charcoal-black cord-wrapped grip with sculpted helical overlap-ridge patina, recessed
    // overlap-seam crevices, and top/bottom wrap-end contact shadow (DS P1, Trial 60 + 93)
    if (wrapMask > 0.001) {
      const wrapAngle = Math.atan2(z, x);
      // Trial 118: organic strand-bundle pitch jitter & deep tarred-pitch cord grooves to break up regular striping
      const strandJitter = 0.55 * Math.sin(y * 88.0 + wrapAngle * 3.0) + 0.30 * Math.cos(y * 145.0 - wrapAngle * 2.0);
      const cordRib = 0.5 + 0.5 * Math.sin(y * 920.0 + wrapAngle * 2.0 + strandJitter);
      const cordCrest = Math.pow(cordRib, 1.35);
      const cordGroove = Math.pow(1.0 - cordRib, 2.1);
      const cordTwist = 0.5 + 0.5 * Math.cos(wrapAngle * 14.0 - y * 260.0);
      // Use the sculpted helical overlap radius (irregularizePrybarWrap) so raised crowns catch
      // subtle worn-twine / desert-dust lift while recessed overlap valleys stay deep tarred charcoal
      const overlapCrown = smoothstep01((r - 0.0122) / 0.0020);
      const overlapCrevice = smoothstep01((0.0124 - r) / 0.0014);
      // Crisp whipped-lashing shadow at top/bottom wrap terminations and palm-oiled grip darkening between fingers (Trial 132)
      const wrapEndAO =
        1.0 -
        0.54 * Math.exp(-Math.pow((y - 0.074) / 0.0085, 2)) -
        0.44 * Math.exp(-Math.pow((y + 0.094) / 0.0095, 2));
      const palmOil = 1.0 - 0.34 * Math.exp(-Math.pow((y - 0.026) / 0.036, 2));
      // Q3 Trial 105 + 118 + 132: frayed hemp-cord ridge dust, twisted-strand diagonal weave & deep tarred crevices
      const lowerExposed = smoothstep01((0.012 - y) / 0.038);
      const frayFiber = Math.pow(0.5 + 0.5 * Math.sin(y * 920.0 + wrapAngle * 2.0 + strandJitter) * Math.cos(wrapAngle * 21.0 + y * 190.0), 2.0);
      const strandWeave = 0.68 + 0.32 * Math.cos(wrapAngle * 11.0 + y * 310.0);
      const twineShade =
        Math.max(
          0.16,
          0.34 + 0.82 * cordCrest * (0.58 + 0.42 * cordTwist) * strandWeave + 0.54 * overlapCrown - 0.38 * overlapCrevice - 0.34 * cordGroove
        ) *
        wrapEndAO *
        palmOil;
      // Deep matte charcoal-black coarse twine grip (DS P1, Order 495el) with subtle cool-grey strand crest wear
      const dustCool =
        (0.016 + 0.022 * lowerExposed) *
        overlapCrown *
        (0.50 * cordCrest * strandWeave + 0.50 * frayFiber) *
        (1.0 - 0.82 * cordGroove) *
        wrapEndAO;
      cr = cr * (1 - wrapMask) + (0.044 * twineShade + dustCool * 0.72) * wrapMask;
      cg = cg * (1 - wrapMask) + (0.047 * twineShade + dustCool * 0.78) * wrapMask;
      cb = cb * (1 - wrapMask) + (0.056 * twineShade + dustCool * 0.90) * wrapMask;
    }

    colors[i * 3] = cr;
    colors[i * 3 + 1] = cg;
    colors[i * 3 + 2] = cb;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/**
 * Q3 Trial 90 + Trial 91: add load-time fire-soot, heat-blued iron rim patina, charred burlap depth
 * on the hero torch basket head (y >= 0.175 m), plus brass-collar seam tarnish, collar-lip contact AO,
 * and hand-oil grip transition on the upper wooden shaft (y in [0.02, 0.175 m]) matching DS T1.
 */
function tintTorchMaterials(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute('position');
  const norm = geometry.getAttribute('normal');
  if (!pos) return;
  const smoothstep01 = (t: number): number => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm ? norm.getX(i) : 0;
    const ny = norm ? norm.getY(i) : 0;
    const nz = norm ? norm.getZ(i) : 0;
    const r = Math.hypot(x, z);
    let cr = 1.0;
    let cg = 1.0;
    let cb = 1.0;

    // -1) Q3 Trial 97: Oiled hand-worn leather grip patina & wrap-seam grooves on the lower torch handle (y in [-0.125, +0.032])
    if (y >= -0.128 && y <= 0.035) {
      const gripBand =
        smoothstep01((y + 0.126) / 0.010) *
        smoothstep01((0.033 - y) / 0.010);
      if (gripBand > 0.005) {
        const thetaG = Math.atan2(z, x);
        // Helical leather-strip wrap seam valleys & worn palm-polished strip crowns
        const wrapSeam = Math.pow(0.5 - 0.5 * Math.cos(y * 310.0 + thetaG * 1.0), 3.0);
        const leatherMottle =
          0.90 +
          0.07 * Math.sin(thetaG * 11.0 + y * 145.0) +
          0.03 * Math.cos(thetaG * 23.0 - y * 240.0);
        // Subtle warm hand-oil darkening at the center of the grip where the palm presses
        const palmPress = 1.0 - 0.14 * Math.exp(-Math.pow((y + 0.042) / 0.048, 2));
        // Crisp dark shadow at top/bottom leather-wrap terminations against the wooden shaft
        const endSeam =
          1.0 -
          0.26 * Math.exp(-Math.pow((y - 0.026) / 0.007, 2)) -
          0.26 * Math.exp(-Math.pow((y + 0.120) / 0.008, 2));
        const seamShade = (1.0 - 0.24 * wrapSeam) * leatherMottle * palmPress * endSeam;
        const gr = seamShade * 1.06;
        const gg = seamShade * 0.96;
        const gb = seamShade * 0.84;
        cr = cr * (1 - gripBand) + gr * gripBand;
        cg = cg * (1 - gripBand) + gg * gripBand;
        cb = cb * (1 - gripBand) + gb * gripBand;
      }
    }

    // 0) Q3 Trial 91 + 94: Carved wooden shaft warm hardwood flute-grain patina, brass-collar contact AO,
    //    & hand-oil grip transition (y in [0.02, 0.125]), plus subtle antique-brass tarnish at collar seams (y in [0.120, 0.174])
    if (y >= 0.015 && y <= 0.176) {
      // Warm cedar-walnut carved-flute grain contrast along the exposed upper wooden shaft (DS T1, Trial 94)
      const woodShaftBand =
        smoothstep01((y - 0.024) / 0.012) *
        smoothstep01((0.121 - y) / 0.008) *
        smoothstep01((0.0250 - r) / 0.0032);
      if (woodShaftBand > 0.005) {
        const thetaW = Math.atan2(z, x);
        // Order 495el (DS T1): irregular organic weathered oak grain & broad soot-charred upper shaft (no regular vertical fluting)
        const grainWarpW = 1.15 * Math.sin(y * 54.0 + thetaW * 3.0) + 0.55 * Math.cos(y * 118.0 - thetaW * 5.0);
        const fluteGrain = 0.5 + 0.5 * Math.sin(thetaW * 7.0 + grainWarpW);
        const fineFiber = 0.5 + 0.5 * Math.cos(thetaW * 23.0 - y * 130.0 + grainWarpW * 0.6);
        const fluteCrest = Math.pow(fluteGrain, 1.25);
        const fluteValley = Math.pow(1.0 - fluteGrain, 1.35);
        const adzeScallop = 0.92 + 0.08 * Math.sin(y * 145.0 + thetaW * 5.0) * Math.cos(y * 82.0 - thetaW * 4.0);
        const growthRing = 0.92 + 0.08 * Math.sin(y * 185.0 + Math.cos(thetaW * 6.0) * 2.4);
        const palmRub = smoothstep01((0.068 - y) / 0.032) * fluteCrest;
        const grainShade =
          (0.68 + (0.10 + 0.05 * palmRub) * fluteCrest * (0.68 + 0.32 * fineFiber) - 0.14 * fluteValley) *
          adzeScallop *
          growthRing;
        const midHoneyBand =
          smoothstep01((y - 0.034) / 0.016) *
          smoothstep01((0.082 - y) / 0.018);
        const honeyStreak =
          midHoneyBand *
          (0.40 + 0.60 * fluteCrest) *
          smoothstep01((0.5 + 0.5 * Math.sin(thetaW * 5.0 + 0.9 * Math.cos(y * 46.0)) - 0.28) / 0.44);
        const neckScorch =
          smoothstep01((y - 0.062) / 0.034) *
          (0.76 + 0.24 * Math.sin(thetaW * 4.0 + y * 52.0));
        const pitchDrip =
          smoothstep01((y - 0.056) / 0.046) *
          Math.pow(Math.max(0, 0.5 + 0.5 * Math.sin(thetaW * 4.0 + 0.8) * Math.cos(thetaW * 7.0 - 0.4)), 2.2) *
          (0.45 + 0.55 * fluteValley);
        const woodShade =
          (grainShade + 0.16 * honeyStreak) *
          (1.0 - 0.82 * neckScorch - 0.32 * pitchDrip);
        const wr = woodShade * (0.76 + 0.08 * fluteCrest + 0.16 * honeyStreak - 0.06 * fluteValley);
        const wg = woodShade * (0.66 + 0.05 * fluteCrest + 0.11 * honeyStreak - 0.08 * fluteValley - 0.08 * neckScorch);
        const wb = woodShade * (0.54 + 0.05 * honeyStreak - 0.09 * fluteValley - 0.12 * neckScorch);
        cr = cr * (1 - woodShaftBand) + wr * woodShaftBand;
        cg = cg * (1 - woodShaftBand) + wg * woodShaftBand;
        cb = cb * (1 - woodShaftBand) + wb * woodShaftBand;
      }
      // Crisp contact shadow cast directly under the flared brass collar lip onto the carved wooden shaft
      const collarLipAO = Math.exp(-Math.pow((y - 0.120) / 0.0088, 2)) * smoothstep01((0.0255 - r) / 0.0035);
      // Hand-oil & thumb/index grip-rim contact shadow where the left hand grips the lower-mid wood shaft transition (Trial 142)
      const gripEdgeAO = Math.exp(-Math.pow((y - 0.038) / 0.019, 2)) * smoothstep01((0.0250 - r) / 0.0035);
      const shaftAO = Math.min(1, collarLipAO * 0.62 + gripEdgeAO * 0.36);
      if (shaftAO > 0.005) {
        cr *= 1.0 - shaftAO * 0.92;
        cg *= 1.0 - shaftAO * 0.96;
        cb *= 1.0 - shaftAO * 1.00;
      }
      // Subtle antique-brass tarnish at lower/upper collar seams, hand-hammered brass micro-patina,
      // vertical heat-tarnish plumes from the iron basket, upper-rim firelight catchlight,
      // and burnished gold-brass crown gleam on protruding collar rivets (DS T1, Trial 91 + 98 + 111)
      const collarBand = smoothstep01((y - 0.121) / 0.005) * smoothstep01((0.175 - y) / 0.005);
      if (collarBand > 0.005) {
        const thetaC = Math.atan2(z, x);
        const lowerTarnish = Math.exp(-Math.pow((y - 0.126) / 0.0065, 2));
        const upperTarnish = Math.exp(-Math.pow((y - 0.1705) / 0.0052, 2));
        const patina = 0.5 + 0.5 * Math.sin(thetaC * 7.0 + y * 140.0);
        // Trial 124 + 137: crisper hand-hammered antique-brass planishing dimples & rivet-base soot-patina rings
        const hammerMottle =
          0.90 +
          0.105 * Math.sin(thetaC * 19.0 + y * 290.0) +
          0.070 * Math.cos(thetaC * 31.0 - y * 410.0) * Math.sin(thetaC * 13.0 + y * 180.0);
        // Detect protruding 3D rivet studs sitting proud of the flared collar cone
        const tCollar = Math.max(0, Math.min(1, (y - 0.121) / 0.054));
        const coneR = 0.0255 + 0.0155 * tCollar;
        const rivetDelta = r - coneR;
        const rivetProud = smoothstep01((rivetDelta - 0.0006) / 0.0020) * collarBand;
        const rivetBaseRing =
          smoothstep01((rivetDelta + 0.0008) / 0.0010) *
          (1.0 - smoothstep01((rivetDelta - 0.0008) / 0.0012)) *
          collarBand;
        // Vertical heat-tarnish & soot-run plumes descending from the iron basket base between rivets
        const streakWave = Math.pow(
          Math.max(0, 0.5 + 0.36 * Math.sin(thetaC * 9.0 + 0.6) + 0.26 * Math.cos(thetaC * 15.0 - 1.1)),
          1.8,
        );
        const heatStreak = smoothstep01((y - 0.132) / 0.032) * streakWave * (1.0 - rivetProud * 0.85) * collarBand;
        const midBellyPolish = Math.exp(-Math.pow((y - 0.148) / 0.013, 2)) * (1.0 - rivetProud * 0.7) * collarBand;
        const lowerBevelGleam = Math.exp(-Math.pow((y - 0.1235) / 0.0032, 2)) * (0.75 + 0.25 * Math.cos(thetaC * 6.0)) * collarBand;
        // Crisp turned-out upper collar lip catching warm flame light just below the iron basket contact seam
        const upperRimGleam =
          Math.exp(-Math.pow((y - 0.1635) / 0.0038, 2)) *
          (0.76 + 0.24 * Math.cos(thetaC * 5.0 - 0.4)) *
          (1.0 - rivetProud * 0.5) *
          collarBand;
        const tarnish = Math.min(
          1,
          (lowerTarnish * 0.34 + upperTarnish * 0.50 + heatStreak * 0.54 + rivetBaseRing * 0.56) * (0.70 + 0.30 * patina),
        ) * collarBand;
        // Subtle oxidized bronze-verdigris hint inside deep collar seam & rivet-base crevices
        const creviceOxide = Math.min(1, upperTarnish * 0.45 + rivetBaseRing * 0.55) * (0.5 + 0.5 * patina) * collarBand;
        const brassShade =
          (0.78 * (1.0 - tarnish * 0.90)) * hammerMottle +
          0.10 * midBellyPolish +
          0.30 * rivetProud +
          0.15 * lowerBevelGleam +
          0.24 * upperRimGleam;
        cr *= brassShade * (1.0 + 0.06 * rivetProud - 0.06 * creviceOxide);
        cg *=
          (0.74 * (1.0 - tarnish * 0.95)) * hammerMottle +
          0.08 * midBellyPolish +
          0.23 * rivetProud +
          0.12 * lowerBevelGleam +
          0.19 * upperRimGleam +
          0.025 * creviceOxide;
        cb *=
          (0.68 * (1.0 - tarnish * 1.00)) * hammerMottle * (1.0 - 0.08 * midBellyPolish) +
          0.05 * rivetProud +
          0.025 * lowerBevelGleam +
          0.04 * upperRimGleam +
          0.02 * creviceOxide;
      }
    }

    // Iron basket cage & oil-soaked burlap head (y in [0.175, 0.295])
    const headMask = smoothstep01((y - 0.172) / 0.010);
    if (headMask > 0.001) {
      const theta = Math.atan2(z, x);
      const cageMask = smoothstep01((r - 0.0398) / 0.0024);
      const burlapMask = 1.0 - cageMask;

      // 1) Blackened iron basket cage straps & rings: forged-soot mottle, hammer-peen facet relief,
      //    outer hoop/stave edge burnish, recessed rivet-base soot rings, & heat-blued top rim
      //    (Re-Judge 180 Gap #1, DS T1, Trial 90 + 101 + 131)
      if (cageMask > 0.001) {
        const forgeMottle =
          0.5 +
          0.30 * Math.sin(y * 210.0 + theta * 5.0) +
          0.20 * Math.cos(y * 370.0 - theta * 9.0);
        const hammerFacet =
          0.84 +
          0.16 * Math.sin(y * 410.0 - theta * 14.0) * Math.cos(theta * 21.0 + y * 260.0);
        const topRimHeat = smoothstep01((y - 0.250) / 0.030) * (0.62 + 0.38 * Math.max(0, ny));
        const rimCrownBlue = smoothstep01((y - 0.264) / 0.024) * (0.68 + 0.32 * Math.max(0, ny));
        const outerEdgeBurnish = smoothstep01((r - 0.0440) / 0.0038) * (0.55 + 0.45 * forgeMottle);
        // Q3 Trial 107 + 131: wrought-iron hoop-edge firelight catchlights, proud rivet-head glints,
        // recessed rivet-collar soot rings, & hoop-underside contact AO (DS T1)
        const midCageBand = smoothstep01((y - 0.178) / 0.010) * smoothstep01((0.278 - y) / 0.012);
        const hoopTopEdge =
          midCageBand *
          smoothstep01((r - 0.0418) / 0.0028) *
          smoothstep01((ny - 0.08) / 0.34) *
          (0.65 + 0.35 * forgeMottle);
        const cageRivetGlint =
          midCageBand *
          smoothstep01((r - 0.0468) / 0.0022) *
          (0.62 + 0.38 * Math.max(0, ny));
        const rivetBaseSoot =
          midCageBand *
          smoothstep01((r - 0.0446) / 0.0014) *
          smoothstep01((0.0474 - r) / 0.0012);
        const hoopUnderAO =
          midCageBand *
          smoothstep01((r - 0.0412) / 0.0028) *
          smoothstep01((-ny - 0.12) / 0.36);
        const collarSeatAO = smoothstep01((0.194 - y) / 0.018) * smoothstep01((y - 0.172) / 0.006);
        // Trial 119: warm firelit grazing bevel along vertical iron cage stave side edges facing the glowing burlap core
        const radialDot = r > 1e-5 ? (nx * x + nz * z) / r : 1.0;
        const staveSideRim =
          midCageBand *
          smoothstep01((0.74 - Math.abs(radialDot)) / 0.44) *
          smoothstep01((0.48 - Math.abs(ny)) / 0.34) *
          smoothstep01((0.0465 - r) / 0.0040) *
          (0.55 + 0.45 * smoothstep01((y - 0.192) / 0.068));
        const underRimSoot =
          Math.exp(-Math.pow((y - 0.252) / 0.014, 2)) * (0.45 + 0.55 * smoothstep01((-ny - 0.04) / 0.45));
        const strapShade =
          (1.24 + 0.32 * forgeMottle + 0.24 * outerEdgeBurnish + 0.62 * hoopTopEdge + 0.88 * cageRivetGlint + 0.54 * staveSideRim) *
          hammerFacet *
          (1.0 - 0.32 * underRimSoot) *
          (1.0 - 0.32 * hoopUnderAO) *
          (1.0 - 0.28 * rivetBaseSoot) *
          (1.0 - 0.20 * collarSeatAO);
        const ir = strapShade * (0.98 - 0.14 * topRimHeat - 0.16 * rimCrownBlue + 0.16 * hoopTopEdge + 0.12 * cageRivetGlint + 0.26 * staveSideRim);
        const ig = strapShade * (1.02 - 0.05 * topRimHeat - 0.04 * rimCrownBlue + 0.06 * hoopTopEdge + 0.08 * cageRivetGlint + 0.08 * staveSideRim);
        const ib = strapShade * (1.12 + 0.22 * topRimHeat + 0.34 * rimCrownBlue - 0.08 * hoopTopEdge + 0.02 * cageRivetGlint - 0.14 * staveSideRim);
        const w = headMask * cageMask;
        cr = cr * (1 - w) + ir * w;
        cg = cg * (1 - w) + ig * w;
        cb = cb * (1 - w) + ib * w;
      }

      // 2) Woven burlap/hemp cloth core (DS T1, Order 495el): matte tan-olive raw sackcloth pillows
      //    packed behind the iron cage bars, with darkened hoop-cinch folds and soft soot smudges near the top rim
      //    (no glowing orange bark/ember cracks)
      if (burlapMask > 0.001) {
        const topChar = smoothstep01((y - 0.258) / 0.028);
        const lowerPitchChar = smoothstep01((0.188 - y) / 0.018) * smoothstep01((y - 0.170) / 0.008);
        const midBurlapBand =
          smoothstep01((y - 0.178) / 0.018) *
          smoothstep01((0.272 - y) / 0.020);
        // Balanced matte woven burlap warp/weft cloth texture & soft soot mottle
        const weaveWarp = 0.5 + 0.5 * Math.sin(y * 320.0 + theta * 2.0);
        const weaveWeft = 0.5 + 0.5 * Math.cos(theta * 28.0 - y * 85.0);
        const weaveRib = 0.84 + 0.22 * (0.52 * weaveWarp + 0.48 * weaveWeft);
        const sootMottle =
          0.5 +
          0.30 * Math.sin(theta * 5.0 + y * 95.0) +
          0.20 * Math.cos(theta * 9.0 - y * 145.0);
        const hoopCinch =
          Math.exp(-Math.pow((y - 0.192) / 0.0065, 2)) +
          Math.exp(-Math.pow((y - 0.228) / 0.0070, 2)) +
          Math.exp(-Math.pow((y - 0.266) / 0.0070, 2));
        const pillowLift = midBurlapBand * Math.max(0, 1.0 - 0.58 * Math.min(1, hoopCinch));
        const rimSoot = topChar * (0.55 + 0.45 * sootMottle);
        const charFactorR = (1.0 - 0.48 * rimSoot) * (1.0 - 0.22 * lowerPitchChar) * (1.0 - 0.26 * Math.min(1, hoopCinch));
        const charFactorG = (1.0 - 0.50 * rimSoot) * (1.0 - 0.24 * lowerPitchChar) * (1.0 - 0.28 * Math.min(1, hoopCinch));
        const charFactorB = (1.0 - 0.52 * rimSoot) * (1.0 - 0.26 * lowerPitchChar) * (1.0 - 0.30 * Math.min(1, hoopCinch));
        // Muted tan-olive / warm khaki woven hemp sackcloth matching DS T1
        const juteR = 1.62 + 1.15 * pillowLift;
        const juteG = 1.54 + 1.06 * pillowLift;
        const juteB = 1.24 + 0.82 * pillowLift;
        const br = juteR * weaveRib * charFactorR;
        const bg = juteG * weaveRib * charFactorG;
        const bb = juteB * weaveRib * charFactorB;
        const w = headMask * burlapMask;
        cr = cr * (1 - w) + br * w;
        cg = cg * (1 - w) + bg * w;
        cb = cb * (1 - w) + bb * w;
      }
    }

    colors[i * 3] = cr;
    colors[i * 3 + 1] = cg;
    colors[i * 3 + 2] = cb;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/**
 * Order 495eu: in public/assets/tools/disc/disc.glb, the 16 alternating straight & wavy golden sun rays
 * (1,504 disjoint vertices in r in (0.052, 0.132), |z| > 0.0155; 0 vertices shared with the disc body)
 * were exported with inverted triangle winding & normals (posRayAvgNz = -0.321, negRayAvgNz = +0.309),
 * causing FrontSide backface culling to hide all 16 rays. Restore outward CCW winding and normals once.
 */
function fixDiscSunRayWinding(geom: THREE.BufferGeometry): void {
  const pos = geom.attributes.position as THREE.BufferAttribute | undefined;
  const idx = geom.index;
  if (!pos || !idx) return;
  const norm = geom.attributes.normal as THREE.BufferAttribute | undefined;
  const flippedVerts = new Set<number>();
  let flippedTris = 0;
  for (let t = 0; t < idx.count; t += 3) {
    const i0 = idx.getX(t);
    const i1 = idx.getX(t + 1);
    const i2 = idx.getX(t + 2);
    const ax = pos.getX(i0), ay = pos.getY(i0), az = pos.getZ(i0);
    const bx = pos.getX(i1), by = pos.getY(i1), bz = pos.getZ(i1);
    const cx0 = pos.getX(i2), cy0 = pos.getY(i2), cz0 = pos.getZ(i2);
    const cx = (ax + bx + cx0) / 3;
    const cy = (ay + by + cy0) / 3;
    const cz = (az + bz + cz0) / 3;
    const r = Math.hypot(cx, cy);
    const nz = (bx - ax) * (cy0 - ay) - (by - ay) * (cx0 - ax);
    const inward = (cz > 0 && nz < -1e-9) || (cz < 0 && nz > 1e-9);
    if (inward && r > 0.052 && r < 0.132 && Math.abs(cz) > 0.0155) {
      idx.setX(t + 1, i2);
      idx.setX(t + 2, i1);
      flippedVerts.add(i0);
      flippedVerts.add(i1);
      flippedVerts.add(i2);
      flippedTris++;
    }
  }
  if (flippedTris === 0) return;
  idx.needsUpdate = true;
  if (norm) {
    for (const v of flippedVerts) {
      norm.setXYZ(v, -norm.getX(v), -norm.getY(v), -norm.getZ(v));
    }
    norm.needsUpdate = true;
  }
}

export async function loadHeroTool(
  spec: HeroToolSpec,
  baseUrl: string = HERO_TOOLS_BASE_URL,
  gltfLoader: GLTFLoader = new GLTFLoader(),
  texLoader: THREE.TextureLoader = new THREE.TextureLoader(),
): Promise<LoadedHeroTool> {
  const disposables: Array<{ dispose(): void }> = [];
  const resolvedBase = spec.baseUrl ?? baseUrl;

  const glbUrl = `${resolvedBase}/${spec.glb}`;
  const isSharedTombKey = spec.id === 'key';
  // Order 495er / Ruling 70: in browser sessions, start loading the burnished-gold neck gorget GLB +
  // baked WebP PBR maps in parallel with mask.glb and await them before loadHeroTool() resolves so
  // the hero mask is never mounted or drawn for a single frame without its collar piece.
  // Failure falls back to null (mask usable without collar on an error path only).
  const GORGET_STALL_TIMEOUT_MS = 15_000;
  const gorgetPromise: Promise<[Awaited<ReturnType<GLTFLoader['loadAsync']>>, THREE.Texture, THREE.Texture] | null> =
    spec.id === 'mask' && typeof document !== 'undefined'
      ? (() => {
          let timedOut = false;
          let timerId: ReturnType<typeof setTimeout> | null = null;
          const disposePartial = (
            gRes: PromiseSettledResult<Awaited<ReturnType<GLTFLoader['loadAsync']>>>,
            aRes: PromiseSettledResult<THREE.Texture>,
            oRes: PromiseSettledResult<THREE.Texture>,
          ) => {
            if (gRes.status === 'fulfilled') {
              gRes.value.scene.traverse((obj) => {
                if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
              });
            }
            if (aRes.status === 'fulfilled') aRes.value.dispose();
            if (oRes.status === 'fulfilled') oRes.value.dispose();
          };
          const fetchAll = Promise.allSettled([
            gltfLoader.loadAsync(`${resolvedBase}/mask_gorget.glb`),
            loadPbrTexture(texLoader, `${resolvedBase}/mask_gorget_albedo.webp`, THREE.SRGBColorSpace),
            loadPbrTexture(texLoader, `${resolvedBase}/mask_gorget_orm.webp`, THREE.NoColorSpace),
          ]).then(([gRes, aRes, oRes]) => {
            if (timerId !== null) {
              clearTimeout(timerId);
              timerId = null;
            }
            if (
              !timedOut &&
              gRes.status === 'fulfilled' &&
              aRes.status === 'fulfilled' &&
              oRes.status === 'fulfilled'
            ) {
              return [gRes.value, aRes.value, oRes.value] as [
                Awaited<ReturnType<GLTFLoader['loadAsync']>>,
                THREE.Texture,
                THREE.Texture,
              ];
            }
            disposePartial(gRes, aRes, oRes);
            return null;
          });
          const timeoutP = new Promise<null>((resolve) => {
            timerId = setTimeout(() => {
              timedOut = true;
              timerId = null;
              resolve(null);
            }, GORGET_STALL_TIMEOUT_MS);
          });
          return Promise.race([fetchAll, timeoutP]);
        })()
      : Promise.resolve(null);
  const [gltf, swapGltf] = await Promise.all([
    isSharedTombKey
      ? loadSharedTombKeyGlb(glbUrl, gltfLoader)
      : gltfLoader.loadAsync(glbUrl),
    spec.geometrySwapGlb
      ? gltfLoader.loadAsync(`${resolvedBase}/${spec.geometrySwapGlb}`)
      : Promise.resolve(null),
  ]);
  let geometrySwaps: Map<string, THREE.BufferGeometry> | undefined;
  if (swapGltf) {
    geometrySwaps = new Map<string, THREE.BufferGeometry>();
    swapGltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.name && obj.geometry instanceof THREE.BufferGeometry) {
        geometrySwaps!.set(obj.name, obj.geometry);
        disposables.push(obj.geometry);
      }
    });
  }
  let material: THREE.MeshStandardMaterial;
  if (spec.embeddedMaps) {
    let embedded: THREE.MeshStandardMaterial | null = null;
    gltf.scene.traverse((obj) => {
      if (!embedded && obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        embedded = obj.material;
      }
    });
    const foundEmbedded = embedded as THREE.MeshStandardMaterial | null;
    // Clone the material wrapper when sharing the parsed GLTF so per-tool scalar tweaks,
    // near-light knee patching, and dispose() stay isolated while reusing the exact same GPU textures.
    material = foundEmbedded
      ? (isSharedTombKey ? foundEmbedded.clone() : foundEmbedded)
      : new THREE.MeshStandardMaterial({
          name: `hero_tool_${spec.id}_pbr`,
          color: new THREE.Color('#ffffff'),
        });
    if (isSharedTombKey) {
      material.name = `hero_tool_${spec.id}_pbr`;
      // Order 495ev: tomb_key_orm's embedded R (AO) channel is 0.0 across the entire 1024x1024 map;
      // keeping aoMapIntensity > 0 crushes indirect diffuse & metallic specular to near-black in hand.
      // Preserve material.aoMap === orm (shared cache contract) while disabling the all-zero AO multiply,
      // and calibrate aged verdigris-patinated bronze so matte patina + burnished bronze highlights read cleanly.
      material.aoMapIntensity = 0.0;
      material.color.setRGB(1.35, 1.38, 1.30);
      material.metalness = 0.78;
      material.roughness = 0.84;
      material.envMapIntensity = 1.35;
    }
    material.emissive.setHex(0x000000);
    material.emissiveIntensity = 0.0;
    applyNearLightKnee(material, NEAR_LIGHT_KNEE_CEILING, TOOLS_BESIDE_FLAME_SHARE, 'tool', 1.0);
    if (isSharedTombKey) {
      // Merge 174 polish: warm brushed gilded-bronze sheen on the held tomb key in tomb torchlight
      // (strictly gated on uTorchBurning so daylight camp appearance stays natural, +0 B assets).
      const prevKeyCompile = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        prevKeyCompile(shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
      vec3 _hkV = normalize( vViewPosition );
      vec3 _hkN = normalize( vNormal );
      vec3 _hkL = normalize( vec3( -0.52, 0.56, 0.64 ) );
      float _hkSpec = pow( max( dot( _hkN, normalize( _hkL + _hkV ) ), 0.0 ), 18.0 );
      float _hkRim = pow( 1.0 - clamp( abs( dot( _hkV, _hkN ) ), 0.0, 1.0 ), 1.75 );
      float _hkCatch = ( _hkSpec * 0.62 + _hkRim * 0.44 ) * smoothstep( 0.25, 0.65, metalnessFactor );
      totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.14, 0.86, 0.46 ) * _hkCatch * 0.58 * uTorchBurning;`,
        );
      };
      material.customProgramCacheKey = () => 'near_light_knee_v9+hands_key_polish_v1';
    }
    disposables.push(material);
  } else {
    const [albedo, normal, orm] = await Promise.all([
      loadPbrTexture(texLoader, `${resolvedBase}/${spec.albedo!}`, THREE.SRGBColorSpace),
      loadPbrTexture(texLoader, `${resolvedBase}/${spec.normal!}`, THREE.NoColorSpace),
      loadPbrTexture(texLoader, `${resolvedBase}/${spec.orm!}`, THREE.NoColorSpace),
    ]);
    disposables.push(albedo, normal, orm);

    material =
      spec.id === 'torch' || spec.id === 'prybar'
        ? new THREE.MeshPhysicalMaterial({
            name: `hero_tool_${spec.id}_pbr`,
            // Neutral #ffffff tint so calibrated >=0.03 linear baked albedos are never secretly crushed;
            // forge scale & char are baked as rough non-metals while brass & worn steel edges carry metallic reflections.
            color: new THREE.Color('#ffffff'),
            map: albedo,
            normalMap: normal,
            normalScale: spec.id === 'torch' ? new THREE.Vector2(1.25, 1.25) : new THREE.Vector2(1.45, 1.45),
            aoMap: orm,
            aoMapIntensity: spec.id === 'torch' ? 0.90 : 0.95,
            roughnessMap: orm,
            roughness: 1.0,
            metalnessMap: orm,
            metalness: 1.0,
            vertexColors: spec.id === 'prybar' || spec.id === 'torch',
            specularIntensity: spec.id === 'prybar' ? 0.85 : 0.68,
            envMapIntensity: spec.id === 'prybar' ? 1.05 : 0.82,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0.0,
          })
        : new THREE.MeshStandardMaterial({
            name: `hero_tool_${spec.id}_pbr`,
            color: new THREE.Color('#ffffff'),
            map: albedo,
            normalMap: normal,
            normalScale:
              spec.id === 'mask'
                ? new THREE.Vector2(1.35, 1.35)
                : spec.id === 'disc'
                  ? new THREE.Vector2(1.25, 1.25)
                  : new THREE.Vector2(1.0, 1.0),
            aoMap: orm,
            aoMapIntensity: spec.id === 'mask' ? 1.35 : spec.id === 'disc' ? 0.38 : 0.85,
            roughnessMap: orm,
            roughness: spec.id === 'disc' ? 0.85 : 1.0,
            metalnessMap: orm,
            metalness: spec.id === 'disc' ? 0.72 : 1.0,
            envMapIntensity: spec.id === 'disc' ? 1.45 : 1.0,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0.0,
          });
    // carried beside the flame: brass and steel roll off under the top of the grade instead of clipping to flat yellow;
    // torch uses a 0.58 knee ceiling (Ruling 108 #7) so brass collar & iron basket straps catch flame specular;
    // prybar uses 0.82 ceiling & 0.65 chromaKeep so bright scraped steel highlights & brass rivets read clearly.
    applyNearLightKnee(
      material,
      spec.id === 'torch' ? 0.58 : spec.id === 'prybar' ? 0.82 : NEAR_LIGHT_KNEE_CEILING,
      TOOLS_BESIDE_FLAME_SHARE,
      spec.id === 'torch' ? 'torch' : 'tool',
      spec.id === 'prybar' ? 0.65 : spec.id === 'torch' ? 0.78 : 1.0,
    );
    if (spec.id === 'torch' || spec.id === 'prybar') {
      // Order 495hl / Ruling 108 #7: lift torchlight specular catch and weathered iron/brass detail
      // on pry-bar bevels and torch iron basket/collar, plus warmer oiled-leather grain contrast
      // on the wrapped handles so both read crisply in tomb shadow (1 shared program, +0 B download).
      const prevToolCompile = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        prevToolCompile(shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
varying vec3 vHtLocalPos;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
vHtLocalPos = position;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
varying vec3 vHtLocalPos;`,
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `#include <metalnessmap_fragment>
      float _htMetal = smoothstep( 0.25, 0.65, metalnessFactor );
      float _htAz = atan( vHtLocalPos.z, vHtLocalPos.x );
      // Hand-forged hammer-dimple & bevel wear micro-relief on iron & brass
      float _htForge = 0.5 + 0.30 * sin( vHtLocalPos.y * 220.0 + vHtLocalPos.x * 270.0 - vHtLocalPos.z * 195.0 )
        + 0.20 * cos( vHtLocalPos.y * 380.0 - vHtLocalPos.z * 290.0 + vHtLocalPos.x * 165.0 );
      // Oiled-leather & charred-wood handle zone (y < 0.128, strictly excludes torch embers/wick)
      float _htHandleZone = 1.0 - smoothstep( 0.116, 0.130, vHtLocalPos.y );
      float _htLeatherMask = ( 1.0 - _htMetal ) * _htHandleZone;
      // Torch shaft (uIsTorchRole > 0.5): helical stitched leather-wrap grip grain + carved hardwood grain above;
      // Pry-bar grip (uIsTorchRole < 0.5): organic oiled-leather pebble & cord-wrap grain catching firelight
      float _htWoodGrain = 0.5 + 0.30 * sin( _htAz * 24.0 + sin( vHtLocalPos.y * 38.0 ) * 1.2 )
        + 0.20 * cos( _htAz * 52.0 - vHtLocalPos.y * 18.0 );
      float _htLeatherPebble = 0.5 + 0.28 * sin( vHtLocalPos.y * 260.0 + _htAz * 17.0 )
        + 0.22 * cos( vHtLocalPos.y * 430.0 - _htAz * 29.0 + sin( _htAz * 7.0 ) );
      float _htStrapWave = 0.5 + 0.5 * sin( vHtLocalPos.y * 155.0 + _htAz * 2.0 + sin( _htAz * 3.0 ) * 0.35 );
      float _htStrapRidge = smoothstep( 0.18, 0.86, _htStrapWave );
      float _htLeatherWrap = mix( _htLeatherPebble, _htLeatherPebble * 0.55 + _htStrapRidge * 0.45, 0.65 );
      float _htHandleGrain = mix( _htLeatherWrap, _htWoodGrain, uIsTorchRole * smoothstep( 0.052, 0.082, vHtLocalPos.y ) );
      vec3 _htV = normalize( vViewPosition );
      vec3 _htN = normalize( vNormal );
      float _htNdV = clamp( abs( dot( _htV, _htN ) ), 0.0, 1.0 );
      float _htFresnel = 1.0 - _htNdV;
      // Lift weathered iron/brass hammered contrast & bevel gleam; warmer oiled-leather & hardwood grain on handles
      vec3 _htMetalBase = diffuseColor.rgb * ( 0.84 + 0.62 * _htForge ) + vec3( 0.044, 0.035, 0.025 ) * smoothstep( 0.42, 0.90, _htForge );
      diffuseColor.rgb = mix( diffuseColor.rgb, _htMetalBase, _htMetal * 0.82 );
      vec3 _htHandleWarm = diffuseColor.rgb * vec3( 1.62, 1.22, 0.82 ) + vec3( 0.086, 0.044, 0.016 ) * ( 0.40 + 0.60 * _htHandleGrain );
      vec3 _htHandleDark = diffuseColor.rgb * vec3( 0.78, 0.66, 0.54 );
      vec3 _htHandleTint = mix( _htHandleDark, _htHandleWarm, smoothstep( 0.14, 0.86, _htHandleGrain ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, _htHandleTint, _htLeatherMask * 0.88 );
      // Sharpen specular catch on forged iron/brass bevels & rivets; add oiled-leather sheen on wrapped handles
      float _htMetalRough = clamp( roughnessFactor * 0.52 - _htFresnel * 0.20 + ( 0.5 - _htForge ) * 0.16, 0.10, 0.64 );
      float _htLeatherRough = clamp( roughnessFactor * 0.64 - _htHandleGrain * 0.15 - _htFresnel * 0.12, 0.24, 0.80 );
      roughnessFactor = mix( roughnessFactor, _htMetalRough, _htMetal );
      roughnessFactor = mix( roughnessFactor, _htLeatherRough, _htLeatherMask );`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
      // Directional torchlight specular catch on pry-bar bevels, torch iron basket straps/collar, and oiled-leather handles
      vec3 _htFlameDir = normalize( mix( vec3( -0.68, 0.46, 0.56 ), vec3( 0.12, 0.84, 0.53 ), uIsTorchRole ) );
      vec3 _htHalf = normalize( _htFlameDir + _htV );
      float _htSpecSharp = pow( max( dot( _htN, _htHalf ), 0.0 ), 26.0 );
      float _htSpecBroad = pow( max( dot( _htN, _htHalf ), 0.0 ), 7.0 );
      float _htNdotL = clamp( dot( _htN, _htFlameDir ) * 0.65 + 0.35, 0.0, 1.0 );
      // Warm amber-gold firelight specular on hammered iron/brass bevels + grazing rim, plus crisp bevelled crowbar claw/shaft edge catch
      float _htBevelZone = ( 1.0 - uIsTorchRole ) * smoothstep( 0.118, 0.145, vHtLocalPos.y );
      float _htBevelEdge = _htBevelZone * ( pow( _htFresnel, 1.65 ) * _htNdotL * 0.52 + _htSpecSharp * 0.45 );
      float _htMetalCatch = ( _htSpecSharp * 0.96 + _htSpecBroad * 0.36 + pow( _htFresnel, 1.80 ) * _htNdotL * 0.58 + _htBevelEdge ) * ( 0.52 + 0.48 * _htForge );
      vec3 _htMetalSpecTint = mix( vec3( 0.97, 0.72, 0.38 ), vec3( 1.00, 0.80, 0.36 ), smoothstep( 0.16, 0.52, diffuseColor.r - diffuseColor.b ) );
      totalEmissiveRadiance += _htMetalSpecTint * ( vec3( 0.38 ) + diffuseColor.rgb * 1.28 ) * _htMetalCatch * _htMetal * 0.82 * uTorchBurning;
      // Warm oiled-leather wrap grain & firelight rim sheen on torch/crowbar handles in dark tomb corridors
      float _htLeatherRim = pow( _htFresnel, 1.85 ) * _htNdotL;
      float _htLeatherCatch = ( _htSpecBroad * 0.58 + _htLeatherRim * 0.54 ) * ( 0.38 + 0.62 * _htHandleGrain );
      totalEmissiveRadiance += vec3( 0.34, 0.175, 0.064 ) * _htLeatherCatch * _htLeatherMask * uTorchBurning;`,
          );
      };
      material.customProgramCacheKey = () => 'near_light_knee_v9+hands_tool_polish_v5';
    }
    if (spec.id === 'disc') {
      // Merge 172 polish: disc_albedo.png carries rich gilded bronze-gold (p50 [212,184,108]) and turquoise/carnelian/lapis
      // inlays, but high ORM metalness (0.91) + low roughness (0.30) + heavy AO (0.38) caused the carried disc to collapse
      // near-black when backlit in Camp or inside Tomb rooms. Lift hammered gilded bronze & gemstone readability (+0 B download).
      const prevDiscCompile = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        prevDiscCompile(shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
varying vec3 vHdLocalPos;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
vHdLocalPos = position;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
varying vec3 vHdLocalPos;`,
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `#include <metalnessmap_fragment>
      float _hdMetal = smoothstep( 0.28, 0.62, metalnessFactor );
      float _hdInlay = 1.0 - _hdMetal;
      float _hdHammer = 0.5 + 0.30 * sin( vHdLocalPos.x * 260.0 + vHdLocalPos.y * 230.0 )
        + 0.20 * cos( vHdLocalPos.y * 370.0 - vHdLocalPos.z * 210.0 );
      vec3 _hdV = normalize( vViewPosition );
      vec3 _hdN = normalize( vNormal );
      float _hdNdV = clamp( abs( dot( _hdV, _hdN ) ), 0.0, 1.0 );
      float _hdFresnel = 1.0 - _hdNdV;
      // Hammered antique gilded-bronze contrast on the 16 sun rays, central boss, and rim; crisp turquoise/carnelian/lapis inlays
      vec3 _hdBronze = diffuseColor.rgb * ( 0.92 + 0.32 * _hdHammer ) + vec3( 0.036, 0.025, 0.008 ) * smoothstep( 0.38, 0.88, _hdHammer );
      diffuseColor.rgb = mix( diffuseColor.rgb * 1.18, _hdBronze, _hdMetal );
      float _hdGoldRough = clamp( roughnessFactor * 0.78 - _hdFresnel * 0.14 + ( 0.5 - _hdHammer ) * 0.12, 0.22, 0.66 );
      roughnessFactor = mix( clamp( roughnessFactor * 0.68, 0.18, 0.55 ), _hdGoldRough, _hdMetal );`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
      // Warm hammered gilded-bronze & cabochon inlay catch (reads in both backlit Camp sun and Tomb torchlight)
      vec3 _hdKeyDir = normalize( vec3( -0.42, 0.58, 0.70 ) );
      vec3 _hdHalf = normalize( _hdKeyDir + _hdV );
      float _hdSpecSharp = pow( max( dot( _hdN, _hdHalf ), 0.0 ), 22.0 );
      float _hdSpecBroad = pow( max( dot( _hdN, _hdHalf ), 0.0 ), 5.0 );
      float _hdNdotL = clamp( dot( _hdN, _hdKeyDir ) * 0.60 + 0.40, 0.0, 1.0 );
      float _hdLightDrive = 0.48 + 0.52 * uTorchBurning;
      float _hdBrush = 0.78 + 0.22 * sin( atan( vHdLocalPos.y, vHdLocalPos.x ) * 48.0 + length( vHdLocalPos.xy ) * 160.0 );
      float _hdGoldCatch = ( _hdSpecSharp * 0.55 + _hdSpecBroad * 0.36 + pow( _hdFresnel, 1.75 ) * _hdNdotL * 0.42 + _hdNdotL * 0.18 ) * ( 0.65 + 0.35 * _hdHammer );
      totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.08, 0.88, 0.54 ) * _hdGoldCatch * _hdMetal * 0.46 * _hdLightDrive;
      totalEmissiveRadiance += vec3( 0.26, 0.17, 0.055 ) * ( _hdSpecSharp * 0.65 + pow( _hdFresnel, 1.65 ) * _hdNdotL * 0.48 ) * _hdBrush * _hdMetal * uTorchBurning;
      totalEmissiveRadiance += diffuseColor.rgb * ( _hdSpecSharp * 0.35 + _hdNdotL * 0.22 ) * _hdInlay * 0.42 * _hdLightDrive;`,
          );
      };
      material.customProgramCacheKey = () => 'near_light_knee_v9+hands_disc_polish_v2';
    }
    if (spec.id === 'mask') {
      // Order 495er pickup continuity: match resting sarcophagus mask shader (burial.mask.inlayPolish.v3)
      // chained cleanly with applyNearLightKnee so antique hammered champagne-gold, recessed cloisonne
      // borders, and lapis/turquoise/carnelian inlays with golden pyrite flecks match 1:1 on pickup.
      const prevCompile = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        prevCompile(shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
varying vec3 vMaskLocalPos;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
vMaskLocalPos = position;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
varying vec3 vMaskLocalPos;`,
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `#include <metalnessmap_fragment>
      float _mInlay = 1.0 - smoothstep( 0.35, 0.65, metalnessFactor );
      float _mBorder = 4.0 * _mInlay * ( 1.0 - _mInlay );
      float _mLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
      vec3 _mMuted = max( mix( vec3( _mLuma ), diffuseColor.rgb, 0.78 ), vec3( 0.0 ) );
      float _mBlue = smoothstep( 0.008, 0.06, diffuseColor.b - diffuseColor.r );
      float _mTurq = smoothstep( 0.005, 0.045, diffuseColor.g - diffuseColor.r ) * smoothstep( 0.0, 0.04, diffuseColor.b - diffuseColor.r * 0.82 );
      float _mCarnelian = smoothstep( 0.04, 0.14, diffuseColor.r - diffuseColor.b ) * ( 1.0 - _mTurq );
      vec3 _mp = vMaskLocalPos * 145.0;
      float _mH1 = 0.5 + 0.5 * ( sin( _mp.x + sin( _mp.z * 1.15 ) * 1.6 ) * cos( _mp.z - sin( _mp.y * 1.05 ) * 1.5 ) );
      float _mH2 = 0.5 + 0.5 * ( sin( _mp.y * 1.9 - _mp.x * 1.4 ) * cos( _mp.z * 2.1 + _mp.x * 0.9 ) );
      float _mHammer = _mH1 * 0.62 + _mH2 * 0.38;
      float _mStoneMottle = 0.82 + 0.34 * ( 0.5 + 0.5 * sin( _mp.x * 1.7 + _mp.z * 2.3 + sin( _mp.y * 2.8 ) * 1.5 ) );
      float _mPyrite = smoothstep( 0.940, 0.990, 0.5 + 0.5 * sin( _mp.x * 5.3 + _mp.y * 4.7 ) * cos( _mp.z * 5.9 - _mp.x * 3.8 ) ) * _mBlue;
      vec3 _mGemBase = max( mix( vec3( _mLuma ), diffuseColor.rgb, 1.08 ), vec3( 0.0 ) );
      vec3 _mGemTint = mix( vec3( 0.82, 0.78, 0.72 ), vec3( 0.46, 0.54, 0.96 ), _mBlue );
      _mGemTint = mix( _mGemTint, vec3( 0.62, 0.98, 0.95 ), _mTurq );
      _mGemTint = mix( _mGemTint, vec3( 1.08, 0.60, 0.44 ), _mCarnelian );
      vec3 _mGem = _mGemBase * _mGemTint * _mStoneMottle + vec3( 0.28, 0.21, 0.06 ) * _mPyrite;
      vec3 _mPlanP = vMaskLocalPos * 92.0;
      vec3 _mPlanCell = floor( _mPlanP );
      vec3 _mPlanF = fract( _mPlanP ) - 0.5;
      float _mPlanR2 = dot( _mPlanF, _mPlanF );
      float _mPlanHash = fract( dot( _mPlanCell, vec3( 12.9898, 78.233, 37.719 ) ) * 0.6180339 );
      float _mPlanFacet = ( 1.0 - smoothstep( 0.04, 0.28, _mPlanR2 ) ) * ( _mPlanHash - 0.5 );
      float _mNeckZone = smoothstep( 0.015, 0.055, vMaskLocalPos.z ) * ( 1.0 - smoothstep( 0.105, 0.145, vMaskLocalPos.z ) ) * ( 1.0 - smoothstep( 0.055, 0.105, abs( vMaskLocalPos.x ) ) );
      float _mNeckDepth = _mNeckZone * ( 1.0 - smoothstep( -0.025, 0.045, vMaskLocalPos.y ) );
      float _mCollarRim = smoothstep( 0.08, 0.15, vMaskLocalPos.z ) * smoothstep( 0.155, 0.195, length( vec2( vMaskLocalPos.x * 0.92, vMaskLocalPos.z - 0.01 ) ) );
      float _mRimBead = abs( fract( atan( vMaskLocalPos.x, max( vMaskLocalPos.z, 0.02 ) ) * 28.0 ) - 0.5 ) * 2.0;
      vec3 _mGoldBase = _mMuted * vec3( 0.95, 0.89, 0.75 );
      vec3 _mGold = _mGoldBase * mix( vec3( 0.80, 0.74, 0.60 ), vec3( 1.06, 1.03, 0.96 ), _mHammer );
      _mGold *= ( 1.0 + _mPlanFacet * 0.18 );
      _mGold *= mix( vec3( 1.0 ), vec3( 0.76, 0.64, 0.46 ), _mNeckDepth * 0.55 );
      _mGold *= mix( vec3( 1.0 ), vec3( 0.88 + 0.20 * _mRimBead, 0.83 + 0.18 * _mRimBead, 0.72 + 0.14 * _mRimBead ), _mCollarRim * 0.65 );
      diffuseColor.rgb = mix( _mGold, _mGem, _mInlay ) * ( 1.0 - 0.56 * _mBorder );
      float _mGoldRough = clamp( roughnessFactor * 0.74 + 0.11 * ( 0.5 - _mHammer ) - _mPlanFacet * 0.14 + _mNeckDepth * 0.09 + _mCollarRim * ( 0.08 - 0.11 * _mRimBead ), 0.16, 0.90 );
      float _mGemRough = clamp( roughnessFactor * 0.44 + 0.06 * ( 1.0 - _mStoneMottle ), 0.14, 0.52 );
      roughnessFactor = clamp( mix( _mGoldRough, _mGemRough, _mInlay ) + 0.26 * _mBorder, 0.14, 0.96 );`,
          );
      };
      material.customProgramCacheKey = () => 'near_light_knee_v9+burial_mask_inlay_v3';
    }
    disposables.push(material);
  }

  const root = isSharedTombKey ? gltf.scene.clone(true) : gltf.scene;
  root.name = `hero_tool_${spec.id}`;
  if (spec.localPosition) {
    root.position.set(spec.localPosition[0], spec.localPosition[1], spec.localPosition[2]);
  }
  if (spec.localRotationX !== undefined) {
    root.rotation.x = spec.localRotationX;
  }
  if (spec.localRotationY !== undefined) {
    root.rotation.y = spec.localRotationY;
  }
  if (spec.localRotationZ !== undefined) {
    root.rotation.z = spec.localRotationZ;
  }
  if (spec.localScale !== undefined) {
    root.scale.setScalar(spec.localScale);
  }
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      // Ensure uv1 exists for Three.js aoMap if only uv0 is present; clone shared key geometry so
      // dispose() and per-call-site vertex attribute mutations never affect the pedestal key.
      if (isSharedTombKey && obj.geometry instanceof THREE.BufferGeometry) {
        obj.geometry = obj.geometry.clone();
      }
      const geom = obj.geometry;
      if (spec.id === 'prybar') {
        irregularizePrybarWrap(geom);
        tintPrybarMaterials(geom);
      } else if (spec.id === 'torch') {
        tintTorchMaterials(geom);
      } else if (spec.id === 'disc') {
        fixDiscSunRayWinding(geom);
      }
      if (geom.attributes.uv && !geom.attributes.uv1) {
        geom.setAttribute('uv1', geom.attributes.uv);
      }
      obj.material = material;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const toolPartMap: Record<HeroToolId, string> & Record<string, string> = {
        torch: 'hands.in-the-hand-torch',
        prybar: 'hands.in-the-hand-pry-bar',
        disc: 'hands.in-the-hand-bronze-sun-disc',
        key: 'hands.in-the-hand-key',
        mask: 'hands.in-the-hand-gold-burial-mask',
        brush: 'hands.in-the-hand-brush',
        jewel: 'hands.in-the-hand-gold-scorpion-jewel',
      };
      const toolPartId = toolPartMap[spec.id] ?? null;
      const toolStandIn = isPartStandIn(toolPartId);
      obj.userData = {
        ...obj.userData,
        unit: 'hands',
        toolId: spec.id,
        ...(toolPartId ? { partId: toolPartId } : {}),
        builtBy: 'blender',
        heroTool: true,
        isStandIn: toolStandIn,
        standin: toolStandIn,
      };
      disposables.push(geom);
    }
  });

  const gorgetAssets = await gorgetPromise;
  if (gorgetAssets) {
    const [gorgetGltf, gorgetAlbedo, gorgetOrm] = gorgetAssets;
    const gorgetMat = new THREE.MeshStandardMaterial({
      name: 'hero_tool_mask_neck_gorget',
      map: gorgetAlbedo,
      roughnessMap: gorgetOrm,
      metalnessMap: gorgetOrm,
      aoMap: gorgetOrm,
      aoMapIntensity: 0.75,
      roughness: 1.0,
      metalness: 1.0,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0,
    });
    applyNearLightKnee(gorgetMat, NEAR_LIGHT_KNEE_CEILING, TOOLS_BESIDE_FLAME_SHARE, 'tool', 1.0);
    disposables.push(gorgetMat, gorgetAlbedo, gorgetOrm);
    const gorgetRoot = gorgetGltf.scene;
    gorgetRoot.name = 'hero_tool_mask_gold_neck_root';
    gorgetRoot.position.set(0, 0.028, 0.098);
    gorgetRoot.rotation.x = -0.05;
    const maskStandIn = isPartStandIn('hands.in-the-hand-gold-burial-mask');
    gorgetRoot.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const geom = obj.geometry;
        if (geom.attributes.uv && !geom.attributes.uv1) {
          geom.setAttribute('uv1', geom.attributes.uv);
        }
        obj.name = 'hero_tool_mask_gold_neck';
        obj.material = gorgetMat;
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.userData = {
          ...obj.userData,
          unit: 'hands',
          toolId: 'mask',
          partId: 'hands.in-the-hand-gold-burial-mask',
          builtBy: 'blender',
          heroTool: true,
          isStandIn: maskStandIn,
          standin: maskStandIn,
        };
        disposables.push(geom);
      }
    });
    root.add(gorgetRoot);
  }

  return {
    spec,
    root,
    material,
    ...(geometrySwaps ? { geometrySwaps } : {}),
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export async function loadHeroTools(
  options: LoadHeroToolsOptions = {},
): Promise<LoadedHeroTool[]> {
  const baseUrl = options.baseUrl ?? HERO_TOOLS_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const specs = options.toolIds
    ? HERO_TOOL_SPECS.filter((spec) => options.toolIds!.includes(spec.id))
    : HERO_TOOL_SPECS;

  const retryActive = sectionLoadRetry() !== null;
  const results = await Promise.all(
    specs.map((spec) =>
      retryActive
        ? loadSection(`hands.tool.${spec.id}`, async () => {
            try {
              return await loadHeroTool(spec, baseUrl, gltfLoader, texLoader);
            } catch (err) {
              options.onAttemptFail?.(spec.id);
              throw err;
            }
          })
        : loadHeroTool(spec, baseUrl, gltfLoader, texLoader).catch((err) => {
            console.warn(`[hands.heroLoader] failed to load ${spec.id}:`, err);
            return null;
          }),
    ),
  );
  return results.filter((t): t is LoadedHeroTool => t !== null);
}

/**
 * Swaps procedural geometries on named dynamic child meshes (e.g. torch flame/smoke/spark envelopes)
 * with built GLB BufferGeometries while keeping their animated ShaderMaterials and loaded flame maps.
 */
export function applyHeroGeometrySwaps(
  root: THREE.Object3D,
  geometrySwaps?: ReadonlyMap<string, THREE.BufferGeometry>,
): void {
  if (!geometrySwaps || geometrySwaps.size === 0) return;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.name) {
      const builtGeom = geometrySwaps.get(obj.name);
      if (builtGeom && obj.geometry !== builtGeom) {
        const prev = obj.geometry;
        obj.geometry = builtGeom;
        prev?.dispose();
        if (obj.userData?.__heroRetryHidden) {
          delete obj.userData.__heroRetryHidden;
          obj.visible = true;
        }
        obj.userData = {
          ...obj.userData,
          builtBy: 'glb',
          heroTool: true,
          isStandIn: false,
          standin: false,
        };
      }
    }
  });
}

const HERO_TOOL_WARMUP_AREA_ID: Partial<Record<HeroToolId, string>> = {
  mask: '8',
  key: '6',
  jewel: '4a',
};

/**
 * Mounts a loaded Blender hero tool onto its existing procedural tool root, hiding only the
 * static stand-in meshes so dynamic flame, ember, light, and grip anchors continue working.
 */
export function upgradeToolRootWithHero(
  toolRoot: THREE.Object3D,
  loaded: LoadedHeroTool,
): void {
  const removeNames = new Set(loaded.spec.standInMeshNames);
  const toRemove: THREE.Object3D[] = [];
  toolRoot.traverse((obj) => {
    if (removeNames.has(obj.name)) {
      toRemove.push(obj);
    }
  });
  for (const obj of toRemove) {
    obj.parent?.remove(obj);
    if ((obj as THREE.Mesh).isMesh) {
      (obj as THREE.Mesh).geometry?.dispose();
    }
  }
  applyHeroGeometrySwaps(toolRoot, loaded.geometrySwaps);
  // Avoid double-mounting if called twice
  const existing = toolRoot.getObjectByName(loaded.root.name);
  if (existing) {
    toolRoot.remove(existing);
  }
  toolRoot.add(loaded.root);
  toolRoot.userData.heroToolUpgraded = true;
  const warmupAreaId = HERO_TOOL_WARMUP_AREA_ID[loaded.spec.id];
  if (warmupAreaId && typeof toolRoot.userData.areaId !== 'string') {
    toolRoot.userData.areaId = warmupAreaId;
  }
  if (warmupAreaId) {
    toolRoot.userData.warmupShownLater = true;
  }
  let hasStandInMesh = false;
  toolRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && (obj.userData?.isStandIn === true || obj.userData?.standin === true)) {
      hasStandInMesh = true;
    }
  });
  if (!hasStandInMesh) {
    toolRoot.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh && (obj.userData?.isStandIn === true || obj.userData?.standin === true)) {
        obj.userData.isStandIn = false;
        obj.userData.standin = false;
      }
    });
  }
}

/**
 * 494sn: true once the tool root's made GLB model has been mounted (`heroToolUpgraded === true`)
 * and has at least one visible non-stand-in mesh ready to draw.
 */
export function isHeroToolDrawn(toolRoot: THREE.Object3D | undefined): boolean {
  if (!toolRoot || toolRoot.userData?.heroToolUpgraded !== true) return false;
  let hasDrawnMesh = false;
  toolRoot.traverse((obj) => {
    if (hasDrawnMesh) return;
    if (
      (obj as THREE.Mesh).isMesh &&
      obj.visible &&
      obj.userData?.standin !== true &&
      obj.userData?.isStandIn !== true
    ) {
      hasDrawnMesh = true;
    }
  });
  return hasDrawnMesh;
}

/** Burial Chamber Z entry threshold for early mask preload (matches blockoutCore.ts Burial Chamber z <= -103.5). */
export const BURIAL_CHAMBER_PRELOAD_Z = -103.5;

interface MaskPreloadTarget {
  readonly root: THREE.Object3D;
  readonly isDisposed: () => boolean;
}

const maskPreloadTargets = new Set<MaskPreloadTarget>();

/**
 * Registers a built gold mask root so entering the Burial Chamber can preload `mask.glb` + maps
 * before the player lifts the mask (Ruling 538tx).
 */
export function registerMaskPreloadTarget(
  toolRoot: THREE.Object3D,
  isDisposed: () => boolean,
): void {
  for (const entry of maskPreloadTargets) {
    if (entry.isDisposed() || entry.root === toolRoot) {
      maskPreloadTargets.delete(entry);
    }
  }
  maskPreloadTargets.add({ root: toolRoot, isDisposed });
}

/**
 * Starts fetching the real burial mask model + PBR maps as soon as the walker enters the Burial Chamber
 * (`walkerZ <= BURIAL_CHAMBER_PRELOAD_Z`), avoiding a cold-link blank hand after `lift_mask`.
 */
export function preloadMaskIfInBurialChamber(walkerZ: number): void {
  if (!Number.isFinite(walkerZ) || walkerZ > BURIAL_CHAMBER_PRELOAD_Z) return;
  for (const entry of maskPreloadTargets) {
    if (entry.isDisposed()) {
      maskPreloadTargets.delete(entry);
      continue;
    }
    ensureHeroToolUpgradedInBrowser('mask', entry.root, entry.isDisposed);
  }
}

/**
 * One-shot lazy browser upgrade triggered when a deferred carried tool (e.g. burial mask)
 * is first rendered or preloaded in live mode, avoiding any pre-spawn download or blockout.ts coupling.
 * Ruling 538tx: keeps the currently drawn mesh visible while a healthy download is in flight,
 * hiding stand-ins only if a download attempt actually fails and enters live retry.
 */
export function ensureHeroToolUpgradedInBrowser(
  toolId: HeroToolId,
  toolRoot: THREE.Object3D,
  isDisposed?: () => boolean,
): void {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  if (toolRoot.userData.heroToolUpgraded || toolRoot.userData.heroToolUpgradeStarted) return;
  void upgradeBlockoutToolsInBrowser(new Map<HeroToolId, THREE.Object3D>([[toolId, toolRoot]]), {
    toolIds: [toolId],
    isDisposed,
  }).catch(() => {});
}

function hideToolStandInsForLiveRetry(toolRoot: THREE.Object3D, spec: HeroToolSpec): void {
  const standInNames = new Set(spec.standInMeshNames);
  toolRoot.traverse((obj) => {
    if ((obj as THREE.Light).isLight) return;
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.Sprite).isSprite || (obj as THREE.Points).isPoints) {
      if (
        standInNames.has(obj.name) ||
        obj.userData?.isStandIn === true ||
        obj.userData?.standin === true
      ) {
        delete obj.userData.__crateGateHidden;
        obj.userData.__heroRetryHidden = true;
        obj.visible = false;
      }
    }
  });
}

/**
 * Browser-only async upgrade for BlockoutScene tool meshes.
 * Resolves immediately with an empty list in Node/Vitest environments.
 */
export async function upgradeBlockoutToolsInBrowser(
  toolMeshes: ReadonlyMap<HeroToolId, THREE.Object3D> | ReadonlyMap<ToolId, THREE.Object3D>,
  options: LoadHeroToolsOptions & { isDisposed?: () => boolean } = {},
): Promise<LoadedHeroTool[]> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return [];
  }
  const meshMap = toolMeshes as ReadonlyMap<HeroToolId, THREE.Object3D>;
  const requestedIds = options.toolIds ?? HERO_TOOL_SPECS.map((s) => s.id);
  const existingPromises: Promise<LoadedHeroTool[]>[] = [];
  const idsToFetch: HeroToolId[] = [];
  for (const id of requestedIds) {
    const targetRoot = meshMap.get(id);
    if (targetRoot?.userData?.heroToolUpgraded) continue;
    const inflight = targetRoot?.userData?.heroToolUpgradePromise as Promise<LoadedHeroTool[]> | undefined;
    if (inflight) {
      existingPromises.push(inflight);
      continue;
    }
    if (targetRoot) {
      targetRoot.userData.heroToolUpgradeStarted = true;
    }
    idsToFetch.push(id);
  }
  if (idsToFetch.length === 0) {
    if (existingPromises.length === 0) return [];
    const settled = await Promise.all(existingPromises);
    return settled.flat();
  }
  const onAttemptFail = (failedId: HeroToolId): void => {
    options.onAttemptFail?.(failedId);
    if (sectionLoadRetry() === null) return;
    const targetRoot = meshMap.get(failedId);
    const spec = HERO_TOOL_SPECS.find((s) => s.id === failedId);
    if (targetRoot && spec && !targetRoot.userData?.heroToolUpgraded) {
      hideToolStandInsForLiveRetry(targetRoot, spec);
    }
  };
  const fetchPromise = (async (): Promise<LoadedHeroTool[]> => {
    const [loaded] = await Promise.all([
      loadHeroTools({ ...options, toolIds: idsToFetch, onAttemptFail }),
      waitForSharedFlameMaps(),
    ]);
    if (options.isDisposed?.()) {
      for (const item of loaded) item.dispose();
      return [];
    }
    let upgradedAny = false;
    for (const item of loaded) {
      const targetRoot = meshMap.get(item.spec.id);
      if (targetRoot) {
        upgradeToolRootWithHero(targetRoot, item);
        upgradedAny = true;
      }
    }
    if (upgradedAny) {
      handsShaderWarmupSlicer.noteMountedProgram();
    }
    await handsShaderWarmupSlicer.waitUntilComplete();
    return loaded;
  })().finally(() => {
    for (const id of idsToFetch) {
      const targetRoot = meshMap.get(id);
      if (targetRoot?.userData?.heroToolUpgradePromise === fetchPromise) {
        delete targetRoot.userData.heroToolUpgradePromise;
      }
    }
  });
  for (const id of idsToFetch) {
    const targetRoot = meshMap.get(id);
    if (targetRoot) {
      targetRoot.userData.heroToolUpgradePromise = fetchPromise;
    }
  }
  if (existingPromises.length === 0) return fetchPromise;
  const settled = await Promise.all([...existingPromises, fetchPromise]);
  return settled.flat();
}
