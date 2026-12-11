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
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ToolId } from '../walk/state-table';

export type HeroToolId = 'torch' | 'prybar' | 'disc' | 'brush';

export const HERO_TOOLS_BASE_URL = '/assets/tools';
export const HERO_PROPS_BASE_URL = '/assets/props';

export interface HeroToolSpec {
  readonly id: HeroToolId;
  readonly label: string;
  /** Optional base URL override when the asset lives outside HERO_TOOLS_BASE_URL (e.g. /assets/props). */
  readonly baseUrl?: string;
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
  readonly manifest: string;
  /** Optional local alignment offset applied to the mounted GLB root to match the stand-in grip/crate origin. */
  readonly localPosition?: readonly [number, number, number];
  /** Optional local Y rotation (radians) applied to the mounted GLB root to orient hero profile features. */
  readonly localRotationY?: number;
  /** Optional uniform local scale applied to the mounted GLB root. */
  readonly localScale?: number;
  /** Static stand-in child mesh names hidden when the Blender hero GLB mounts (keeps dynamic flames/lights/anchors). */
  readonly standInMeshNames: readonly string[];
}

export const HERO_TOOL_SPECS: readonly HeroToolSpec[] = [
  {
    id: 'torch',
    label: 'Held Torch (T-A / DS T1)',
    glb: 'torch/torch.glb',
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
  readonly dispose: () => void;
}

export interface LoadHeroToolsOptions {
  readonly baseUrl?: string;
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

export async function loadHeroTool(
  spec: HeroToolSpec,
  baseUrl: string = HERO_TOOLS_BASE_URL,
  gltfLoader: GLTFLoader = new GLTFLoader(),
  texLoader: THREE.TextureLoader = new THREE.TextureLoader(),
): Promise<LoadedHeroTool> {
  const disposables: Array<{ dispose(): void }> = [];
  const resolvedBase = spec.baseUrl ?? baseUrl;

  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(`${resolvedBase}/${spec.glb}`),
    loadPbrTexture(texLoader, `${resolvedBase}/${spec.albedo}`, THREE.SRGBColorSpace),
    loadPbrTexture(texLoader, `${resolvedBase}/${spec.normal}`, THREE.NoColorSpace),
    loadPbrTexture(texLoader, `${resolvedBase}/${spec.orm}`, THREE.NoColorSpace),
  ]);
  disposables.push(albedo, normal, orm);

  const material =
    spec.id === 'torch' || spec.id === 'prybar'
      ? new THREE.MeshPhysicalMaterial({
          name: `hero_tool_${spec.id}_pbr`,
          // Neutral #ffffff tint so calibrated >=0.03 linear baked albedos are never secretly crushed;
          // forge scale & char are baked as rough non-metals while brass & worn steel edges carry metallic reflections.
          color: new THREE.Color('#ffffff'),
          map: albedo,
          normalMap: normal,
          normalScale: spec.id === 'torch' ? new THREE.Vector2(0.85, 0.85) : new THREE.Vector2(1.15, 1.15),
          aoMap: orm,
          aoMapIntensity: spec.id === 'torch' ? 0.90 : 0.95,
          roughnessMap: orm,
          roughness: 1.0,
          metalnessMap: orm,
          metalness: 1.0,
          specularIntensity: spec.id === 'prybar' ? 0.85 : 0.42,
          envMapIntensity: spec.id === 'prybar' ? 1.05 : 0.82,
          emissive: new THREE.Color(0x000000),
          emissiveIntensity: 0.0,
        })
      : new THREE.MeshStandardMaterial({
          name: `hero_tool_${spec.id}_pbr`,
          color: new THREE.Color('#ffffff'),
          map: albedo,
          normalMap: normal,
          normalScale: new THREE.Vector2(1.0, 1.0),
          aoMap: orm,
          aoMapIntensity: 0.85,
          roughnessMap: orm,
          roughness: 1.0,
          metalnessMap: orm,
          metalness: 1.0,
          emissive: new THREE.Color(0x000000),
          emissiveIntensity: 0.0,
        });
  // carried beside the flame: brass and steel roll off under the top of the grade instead of clipping to flat yellow;
  // torch uses a 0.50 knee ceiling; prybar uses 0.82 ceiling & 0.65 chromaKeep so bright scraped steel highlights & brass rivets read clearly.
  applyNearLightKnee(
    material,
    spec.id === 'torch' ? 0.50 : spec.id === 'prybar' ? 0.82 : NEAR_LIGHT_KNEE_CEILING,
    TOOLS_BESIDE_FLAME_SHARE,
    spec.id === 'torch' ? 'torch' : 'tool',
    spec.id === 'prybar' ? 0.65 : spec.id === 'torch' ? 0.78 : 1.0,
  );
  disposables.push(material);

  const root = gltf.scene;
  root.name = `hero_tool_${spec.id}`;
  if (spec.localPosition) {
    root.position.set(spec.localPosition[0], spec.localPosition[1], spec.localPosition[2]);
  }
  if (spec.localRotationY !== undefined) {
    root.rotation.y = spec.localRotationY;
  }
  if (spec.localScale !== undefined) {
    root.scale.setScalar(spec.localScale);
  }
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      // Ensure uv1 exists for Three.js aoMap if only uv0 is present
      const geom = obj.geometry;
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

  return {
    spec,
    root,
    material,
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

  const results = await Promise.all(
    HERO_TOOL_SPECS.map((spec) =>
      loadHeroTool(spec, baseUrl, gltfLoader, texLoader).catch((err) => {
        console.warn(`[hands.heroLoader] failed to load ${spec.id}:`, err);
        return null;
      }),
    ),
  );
  return results.filter((t): t is LoadedHeroTool => t !== null);
}

/**
 * Mounts a loaded Blender hero tool onto its existing procedural tool root, hiding only the
 * static stand-in meshes so dynamic flame, ember, light, and grip anchors continue working.
 */
export function upgradeToolRootWithHero(
  toolRoot: THREE.Object3D,
  loaded: LoadedHeroTool,
): void {
  const hideNames = new Set(loaded.spec.standInMeshNames);
  toolRoot.traverse((obj) => {
    if (hideNames.has(obj.name)) {
      obj.visible = false;
    }
  });
  // Avoid double-mounting if called twice
  const existing = toolRoot.getObjectByName(loaded.root.name);
  if (existing) {
    toolRoot.remove(existing);
  }
  toolRoot.add(loaded.root);
}

/**
 * Browser-only async upgrade for BlockoutScene tool meshes.
 * Resolves immediately with an empty list in Node/Vitest environments.
 */
export async function upgradeBlockoutToolsInBrowser(
  toolMeshes: ReadonlyMap<ToolId, THREE.Object3D>,
  options: LoadHeroToolsOptions & { isDisposed?: () => boolean } = {},
): Promise<LoadedHeroTool[]> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return [];
  }
  const loaded = await loadHeroTools(options);
  if (options.isDisposed?.()) {
    for (const item of loaded) item.dispose();
    return [];
  }
  for (const item of loaded) {
    const targetRoot = toolMeshes.get(item.spec.id);
    if (targetRoot) {
      upgradeToolRootWithHero(targetRoot, item);
    }
  }
  return loaded;
}
