// Loader for the hall of the Gallery of Kings (Area 7): pillars, plinths, walls, ceiling, beams, floor,
// wall torches and the walker's torch holder. The meshes, maps and sheets of baked light are made by
// pipeline/blender/gallery/architecture/ and lie under public/assets/gallery/architecture/.
// Nothing is fetched from another host.
//
// A part that repeats is one mesh and one set of maps, drawn as one instanced mesh; placement.json
// gives each placing its place, its turn and its rectangle in the sheets of baked light.
// Each torch's light is a sheet of its own (lightmaps/torch_<side>_<n>.png, Phase 0's RGBM power 4).
// The sheets of the torches that burn are added into one half-float sheet, which every material reads.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const ARCH_BASE_URL = '/assets/gallery/architecture';
export const ARCH_RGBM_POWER = 4;

/** Distances of the fixed torches' live lights in the scene (staging torches 14.5, first bay's flame 16.0). */
export const ARCH_FIXED_LIGHT_DISTANCES: readonly [number, number] = [14.5, 16.0];
/** The first bay's flame light is about ten times the staging torches': its glint on this hall is scaled to theirs. */
export const ARCH_BAY1_GLINT_SCALE = 3.2 / 34.0;

export interface ArchPartDef {
  readonly glb: string;
  readonly triangles: number;
  readonly maps: readonly [number, number];
  readonly wrap: boolean;
  /** The part whose maps this part reads (itself, unless it shares another part's set). */
  readonly mapsOf?: string;
  /** The albedo carries alpha (cobwebs): drawn see-through, from both sides, after the solid parts. */
  readonly alpha?: boolean;
}

export interface ArchPlacement {
  readonly id: string;
  readonly part: string;
  readonly position: readonly [number, number, number];
  readonly turnYDeg: number;
  /** x, y, w, h in the sheet of baked light, v up. */
  readonly lightmapRect: readonly [number, number, number, number];
  /** Shift of the first UV set for this placing (the right wall's painting is slid to its own pillars). */
  readonly uvOffset?: readonly [number, number];
  /** Set where the placing has no rectangle of its own and reads the baked light of a neighbour of this part. */
  readonly lightFrom?: string;
}

export interface ArchPlacementFile {
  readonly parts: Record<string, ArchPartDef>;
  readonly placements: readonly ArchPlacement[];
}

export interface ArchLightLayer {
  readonly id: string;
  readonly name: string;
  /** Index in the gallery's sixteen torches (left 2..9 are 0..7, right 2..9 are 8..15). */
  readonly torchIndex: number;
  readonly firePosition: readonly [number, number, number];
  readonly file: string;
  readonly range: number;
  /** packed4_pow4: the channel of the sheet (0..3 = r, g, b, a) that holds this torch. */
  readonly channel?: number;
}

/** One sheet of a figure's own baked light (King 1), in the first bay's form: RGBM pow 4, on the figure's second UV set. */
export interface ArchFigureSheet {
  readonly file: string;
  readonly torchIndex: number;
  readonly range: number;
}

export interface ArchFigureFile {
  readonly target: string;
  readonly width: number;
  readonly height: number;
  readonly sheets: readonly ArchFigureSheet[];
}

export interface ArchLightFile {
  /** rgbm_pow4: one RGBA sheet a torch. packed4_pow4: four torches to a sheet, one channel each, light = lightColor * range * channel^4. */
  readonly encoding: 'rgbm_pow4' | 'packed4_pow4';
  readonly lightColor?: readonly [number, number, number];
  readonly power: number;
  readonly premultiplyAlpha: boolean;
  readonly width: number;
  readonly height: number;
  readonly layers: readonly ArchLightLayer[];
}

/** No cap on the baked light of a part, and the cap on the torch's own body (linear, after the tint). */
export const ARCH_NO_LIGHT_CAP = 1e6;
export const ARCH_TORCH_LIGHT_CAP = 1.5;

/** Where the picture that the gold mirrors is taken: the aisle, at a walker's eye, among the six torches LOOK has lit. */
export const ARCH_MIRROR_AT: readonly [number, number, number] = [0, -1.85, -80.85];

/** Which of the kit's parts each mesh serves (parts/PARTS.json ids, as the first bay names them). */
export const ARCH_PART_IDS: Record<string, string> = {
  pillar: 'pillars.painted-gilded-columns-and-pillars',
  plinth: 'gallery.plinths-under-the-kings',
  plinth_broken: 'gallery.plinths-under-the-kings',
  sand: 'ramp.stone-floor-slabs',
  wall_side: 'gallery.painted-side-walls-of-the-gallery',
  floor: 'ramp.stone-floor-slabs',
  torch: 'ramp.wall-torches-in-holders',
};

/** Where a point of a placing's second UV set (glTF, v down) lies in the summed sheet (texture space, v down). */
export function lightmapUv(
  uv1: readonly [number, number],
  rect: readonly [number, number, number, number],
): [number, number] {
  const u = rect[0] + uv1[0] * rect[2];
  const vUp = rect[1] + (1 - uv1[1]) * rect[3];
  return [u, 1 - vUp];
}

/** The matrix of one placing: turned about y, then moved to its place. */
export function placementMatrix(p: ArchPlacement): THREE.Matrix4 {
  const m = new THREE.Matrix4().makeRotationY((p.turnYDeg * Math.PI) / 180);
  m.setPosition(p.position[0], p.position[1], p.position[2]);
  return m;
}

/** Deterministic flicker of one torch's baked light (never Math.random, never the wall clock). */
export function torchFlicker(torchIndex: number, timeS: number): number {
  const a = Math.sin(timeS * 9.7 + torchIndex * 2.399) * 0.045;
  const b = Math.sin(timeS * 23.1 + torchIndex * 1.618) * 0.025;
  return 1 + a + b;
}

export interface ArchLightUniforms {
  uArchLight: { value: THREE.Texture | null };
  /** Scale of the summed baked light where it lights a surface's colour. */
  uArchGain: { value: number };
  /** Share of the baked light that a metal gives back as its glow (gold has no colour of its own to light). */
  uArchGlow: { value: number };
  /** x, y: distances that mark the fixed torches' live lights; z: glint scale of the second kind. */
  uArchFixed: { value: THREE.Vector3 };
  /**
   * How much baked light a spot needs before it mirrors the hall in full: the picture of the hall that the gold
   * reflects is taken once, among the lit torches, and a spot in the dark must not shine with it.
   */
  uArchEnv: { value: number };
  /** Per-channel weight on the baked sheets: the flame's colour, paler than the bake's (1.0, 0.60, 0.27). */
  uArchTint: { value: THREE.Vector3 };
}

/**
 * Patches a MeshStandardMaterial of this hall:
 * - reads the summed sheet of baked torch light through the placing's rectangle (second UV set);
 * - slides the first UV set by the placing's own offset;
 * - takes from the fixed torches' live lights their glint only: their spread light is in the baked sheets, with
 *   its shadows. Any other live light (the carried torch) lights the hall in full.
 */
export function applyArchLight(material: THREE.MeshStandardMaterial, uniforms: ArchLightUniforms, maxLight = ARCH_NO_LIGHT_CAP): void {
  material.customProgramCacheKey = () => 'gallery_architecture_v3';
  // A cap on the baked light of this material alone: the torch's own bowl sits a hand from its flame, where the sheet
  // holds the bake's clamp and every colour burns out to white. The hue is kept, only the level is held.
  const cap = { value: maxLight };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uArchMax = cap;
    shader.uniforms.uArchLight = uniforms.uArchLight;
    shader.uniforms.uArchGain = uniforms.uArchGain;
    shader.uniforms.uArchGlow = uniforms.uArchGlow;
    shader.uniforms.uArchFixed = uniforms.uArchFixed;
    shader.uniforms.uArchEnv = uniforms.uArchEnv;
    shader.uniforms.uArchTint = uniforms.uArchTint;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 uv1;
        attribute vec4 aLmRect;
        attribute vec2 aUvOff;
        varying vec2 vArchLmUv;`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv += aUvOff;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv += aUvOff;
        #endif
        #ifdef USE_AOMAP
          vAoMapUv += aUvOff;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv += aUvOff;
        #endif
        #ifdef USE_METALNESSMAP
          vMetalnessMapUv += aUvOff;
        #endif
        vArchLmUv = vec2(aLmRect.x + uv1.x * aLmRect.z, 1.0 - (aLmRect.y + (1.0 - uv1.y) * aLmRect.w));`,
      );

    const begin = THREE.ShaderChunk.lights_fragment_begin
      .replace(
        'PointLight pointLight;',
        `PointLight pointLight;
        vec3 archPrevDiffuse;
        vec3 archPrevSpecular;`,
      )
      .replace(
        /(getPointLightInfo\( pointLight, geometryPosition, directLight \);[\s\S]*?)(RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)/,
        `$1archPrevDiffuse = reflectedLight.directDiffuse;
        archPrevSpecular = reflectedLight.directSpecular;
        $2
        if ( abs( pointLight.distance - uArchFixed.x ) < 0.001 ) {
          reflectedLight.directDiffuse = archPrevDiffuse;
        } else if ( abs( pointLight.distance - uArchFixed.y ) < 0.001 ) {
          reflectedLight.directDiffuse = archPrevDiffuse;
          reflectedLight.directSpecular = archPrevSpecular + ( reflectedLight.directSpecular - archPrevSpecular ) * uArchFixed.z;
        }`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uArchLight;
        uniform float uArchGain;
        uniform float uArchGlow;
        uniform vec3 uArchFixed;
        uniform float uArchEnv;
        uniform vec3 uArchTint;
        uniform float uArchMax;
        varying vec2 vArchLmUv;`,
      )
      .replace('#include <lights_fragment_begin>', begin)
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        // the sheets are baked with one flame colour; the bake is linear in it, so a tint here is the same as a bake with a paler flame
        vec3 archLight = texture2D( uArchLight, vArchLmUv ).rgb * uArchTint;
        archLight *= min( 1.0, uArchMax / max( max( archLight.r, max( archLight.g, archLight.b ) ), 1e-4 ) );
        // the hall's own picture (envMap) is mirrored only: its spread light is in the baked sheets already
        iblIrradiance = vec3( 0.0 );
        irradiance += archLight * uArchGain;
        float archLum = dot( archLight, vec3( 0.3, 0.5, 0.2 ) );
        radiance = radiance * ( archLum / ( archLum + uArchEnv ) ) + archLight * uArchGlow;`,
      );
  };
  material.needsUpdate = true;
}

const SUM_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`;

const SUM_FRAGMENT = `
uniform sampler2D tLayer;
uniform float uScale;
uniform vec4 uChan;
uniform vec3 uColor;
varying vec2 vUv;
void main() {
  vec4 t = texture2D( tLayer, vUv );
  if ( dot( uChan, uChan ) > 0.5 ) {
    // four torches to a sheet: this torch's channel, pow 4, times the flame's colour of the bake
    float c = dot( t, uChan );
    float c2 = c * c;
    gl_FragColor = vec4( uColor * ( c2 * c2 * uScale ), 1.0 );
  } else {
    float a2 = t.a * t.a;
    gl_FragColor = vec4( t.rgb * a2 * a2 * uScale, 1.0 );
  }
}`;

const CHANNELS: readonly [number, number, number, number][] = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];

function sumMaterial(name: string, channel: number | undefined, color: readonly [number, number, number]): THREE.ShaderMaterial {
  const chan = channel === undefined ? [0, 0, 0, 0] : CHANNELS[channel] ?? [0, 0, 0, 0];
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tLayer: { value: null },
      uScale: { value: 0 },
      uChan: { value: new THREE.Vector4(chan[0], chan[1], chan[2], chan[3]) },
      uColor: { value: new THREE.Vector3(color[0], color[1], color[2]) },
    },
    vertexShader: SUM_VERTEX,
    fragmentShader: SUM_FRAGMENT,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  mat.name = name;
  mat.visible = false;
  return mat;
}

function sheetTexture(tex: THREE.Texture): THREE.Texture {
  tex.premultiplyAlpha = false;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 1;
  tex.needsUpdate = true;
  return tex;
}

export interface LoadedGalleryArchitecture {
  readonly group: THREE.Group;
  readonly meshes: THREE.InstancedMesh[];
  readonly placement: ArchPlacementFile;
  readonly layers: readonly ArchLightLayer[];
  readonly uniforms: ArchLightUniforms;
  readonly triangles: number;
  /** Which torches burn (the gallery's sixteen flags); their baked sheets are summed on the next draw. */
  readonly setLitTorches: (litFlags: readonly boolean[], timeS?: number) => void;
  /**
   * Lights a figure that stands in the hall (King 1) the hall's way: its own sheets, one a torch, summed for the
   * torches that burn and bound into its material like the hall's; it mirrors the hall's own picture.
   */
  readonly adoptFigure: (root: THREE.Object3D, folder?: string) => Promise<number>;
  readonly dispose: () => void;
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  wrap: boolean,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false;
        tex.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        tex.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

async function fetchJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url);
  if (!res.ok) return null;
  return (await res.json()) as T;
}

/** Loads the hall from the site's own public/ folder. */
export async function loadGalleryArchitecture(
  options: { baseUrl?: string; gain?: number; glow?: number; mirror?: number; mirrorAt?: readonly [number, number, number]; lit?: readonly boolean[] } = {},
): Promise<LoadedGalleryArchitecture> {
  const baseUrl = options.baseUrl ?? ARCH_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const placement = await fetchJson<ArchPlacementFile>(`${baseUrl}/placement.json`);
  if (!placement) throw new Error('gallery architecture: placement.json did not load');
  const lightFile = await fetchJson<ArchLightFile>(`${baseUrl}/lightmaps/lightmaps.json`);
  const layers = lightFile?.layers ?? [];

  const disposables: Array<{ dispose(): void }> = [];

  // The sheets of baked light, one a torch, and the sheet they are summed into.
  const sumW = lightFile?.width ?? 4;
  const sumH = lightFile?.height ?? 4;
  const sumTarget = new THREE.WebGLRenderTarget(sumW, sumH, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  });
  sumTarget.texture.colorSpace = THREE.NoColorSpace;
  disposables.push(sumTarget);

  const sumScene = new THREE.Scene();
  const sumCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sumGeometry = new THREE.PlaneGeometry(2, 2);
  disposables.push(sumGeometry);
  const layerMaterials: THREE.ShaderMaterial[] = [];
  // A torch's sheet is fetched when the torch is first lit (4 MiB of memory a sheet): the ones that burn at the
  // start are fetched before the hall is handed over, so that a still never waits on one.
  const layerWanted: (Promise<void> | null)[] = layers.map(() => null);
  const sheetWanted = new Map<string, Promise<THREE.Texture>>();          // four torches may share a sheet
  const bakeColor: readonly [number, number, number] = lightFile?.lightColor ?? [1, 1, 1];
  const layerHere: boolean[] = layers.map(() => false);
  let onLayerHere: () => void = () => undefined;
  const fetchLayer = (i: number): Promise<void> => {
    const known = layerWanted[i];
    if (known) return known;
    const file = layers[i]!.file;
    let sheet = sheetWanted.get(file);
    if (!sheet) {
      sheet = loadTexture(texLoader, `${baseUrl}/lightmaps/${file}`, THREE.NoColorSpace, false).then((tex) => {
        disposables.push(sheetTexture(tex));
        return tex;
      });
      sheetWanted.set(file, sheet);
    }
    const p = sheet
      .then((tex) => {
        layerMaterials[i]!.uniforms.tLayer!.value = tex;
        layerHere[i] = true;
        onLayerHere();
      })
      .catch((err) => console.warn(`[gallery.architecture] no sheet of light for ${layers[i]!.id}:`, err));
    layerWanted[i] = p;
    return p;
  };
  layers.forEach((layer) => {
    const mat = sumMaterial(`arch_light_${layer.id}`, lightFile?.encoding === 'packed4_pow4' ? layer.channel ?? 0 : undefined, bakeColor);
    const quad = new THREE.Mesh(sumGeometry, mat);
    quad.frustumCulled = false;
    sumScene.add(quad);
    layerMaterials.push(mat);
    disposables.push(mat);
  });
  const startLit = options.lit ?? [];
  await Promise.all(layers.map((layer, i) => (startLit[layer.torchIndex] ? fetchLayer(i) : Promise.resolve())));

  const uniforms: ArchLightUniforms = {
    uArchLight: { value: sumTarget.texture },
    uArchGain: { value: options.gain ?? 1.25 },
    uArchGlow: { value: options.glow ?? 0.3 },
    uArchEnv: { value: 0.2 },
    uArchTint: { value: new THREE.Vector3(1.0, 1.15, 1.45) },
    uArchFixed: {
      value: new THREE.Vector3(ARCH_FIXED_LIGHT_DISTANCES[0], ARCH_FIXED_LIGHT_DISTANCES[1], ARCH_BAY1_GLINT_SCALE),
    },
  };

  // Figures that take the hall's light on sheets of their own (King 1).
  interface FigureSum {
    readonly target: THREE.WebGLRenderTarget;
    readonly scene: THREE.Scene;
    readonly sheets: readonly ArchFigureSheet[];
    readonly mats: THREE.ShaderMaterial[];
    readonly scales: number[];
    readonly meshes: THREE.Mesh[];
  }
  const figures: FigureSum[] = [];

  let sumDirty = true;
  const sumLayers = (renderer: THREE.WebGLRenderer): void => {
    if (!sumDirty) return;
    sumDirty = false;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    const prevClear = new THREE.Color();
    renderer.getClearColor(prevClear);
    const prevAlpha = renderer.getClearAlpha();
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = true;
    renderer.setRenderTarget(sumTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(sumScene, sumCamera);
    for (const f of figures) {
      renderer.setRenderTarget(f.target);
      renderer.clear();
      renderer.render(f.scene, sumCamera);
    }
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.autoClear = prevAutoClear;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.xr.enabled = prevXr;
  };

  const group = new THREE.Group();
  group.name = 'gallery_architecture';
  group.userData = { standin: false, builtBy: 'blender', areaId: '7', unit: 'gallery', state: 'in work' };

  const meshes: THREE.InstancedMesh[] = [];
  let triangles = 0;
  const byPart = new Map<string, ArchPlacement[]>();
  for (const p of placement.placements) {
    const list = byPart.get(p.part) ?? [];
    list.push(p);
    byPart.set(p.part, list);
  }

  await Promise.all(
    [...byPart.entries()].map(async ([partName, placings]) => {
      const def = placement.parts[partName];
      if (!def) throw new Error(`gallery architecture: no part ${partName}`);
      const mapsOf = def.mapsOf ?? partName;
      const [gltf, albedo, normal, orm] = await Promise.all([
        gltfLoader.loadAsync(`${baseUrl}/${def.glb}`),
        loadTexture(texLoader, `${baseUrl}/maps/${mapsOf}_albedo.png`, THREE.SRGBColorSpace, def.wrap),
        loadTexture(texLoader, `${baseUrl}/maps/${mapsOf}_normal.png`, THREE.NoColorSpace, def.wrap),
        loadTexture(texLoader, `${baseUrl}/maps/${mapsOf}_orm.png`, THREE.NoColorSpace, def.wrap),
      ]);
      disposables.push(albedo, normal, orm);
      let geometry: THREE.BufferGeometry | null = null;
      gltf.scene.traverse((child) => {
        if (!geometry && child instanceof THREE.Mesh) geometry = child.geometry as THREE.BufferGeometry;
      });
      if (!geometry) throw new Error(`gallery architecture: ${def.glb} holds no mesh`);
      const geom = geometry as THREE.BufferGeometry;
      disposables.push(geom);

      const material = new THREE.MeshStandardMaterial({
        name: `arch_${partName}_mat`,
        map: albedo,
        normalMap: normal,
        aoMap: orm,
        aoMapIntensity: 1.0,
        roughnessMap: orm,
        roughness: 1.0,
        metalnessMap: orm,
        metalness: 1.0,
      });
      if (def.alpha) {
        material.transparent = true;
        material.depthWrite = false;
        material.side = THREE.DoubleSide;
        material.alphaTest = 0.02;
      }
      applyArchLight(material, uniforms, partName === 'torch' ? ARCH_TORCH_LIGHT_CAP : ARCH_NO_LIGHT_CAP);
      disposables.push(material);

      const mesh = new THREE.InstancedMesh(geom, material, placings.length);
      mesh.name = `arch_${partName}`;
      const rects = new Float32Array(placings.length * 4);
      const offs = new Float32Array(placings.length * 2);
      placings.forEach((p, i) => {
        mesh.setMatrixAt(i, placementMatrix(p));
        rects.set(p.lightmapRect, i * 4);
        offs.set(p.uvOffset ?? [0, 0], i * 2);
      });
      geom.setAttribute('aLmRect', new THREE.InstancedBufferAttribute(rects, 4));
      geom.setAttribute('aUvOff', new THREE.InstancedBufferAttribute(offs, 2));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      if (def.alpha) mesh.renderOrder = 5;
      mesh.userData = {
        standin: false,
        builtBy: 'blender',
        areaId: '7',
        unit: 'gallery',
        part: partName,
        partId: ARCH_PART_IDS[partName] ?? null,
        placings: placings.map((p) => p.id),
      };
      triangles += def.triangles * placings.length;
      meshes.push(mesh);
      group.add(mesh);
    }),
  );

  // What the gold reflects: the hall itself. The scene sets no environment, so one picture of the hall is taken
  // all round from the aisle among the lit torches (a cube), blurred by roughness (PMREM) and given to the hall's
  // materials as their mirror picture. It is taken again when the set of burning torches changes.
  const mirrorAt = options.mirrorAt ?? ARCH_MIRROR_AT;
  const mirror = options.mirror ?? 1.6;
  const cubeTarget = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  cubeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const cubeCamera = new THREE.CubeCamera(0.1, 60, cubeTarget);
  cubeCamera.position.set(mirrorAt[0], mirrorAt[1], mirrorAt[2]);
  disposables.push(cubeTarget);
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTarget: THREE.WebGLRenderTarget | null = null;
  let envDirty = mirror > 0;
  let capturing = false;
  const takeMirrorPicture = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void => {
    if (!envDirty || capturing) return;
    envDirty = false;
    capturing = true;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    try {
      cubeCamera.update(renderer, scene);
      pmrem = pmrem ?? new THREE.PMREMGenerator(renderer);
      const next = pmrem.fromCubemap(cubeTarget.texture);
      for (const mesh of [...meshes, ...figures.flatMap((f) => f.meshes)]) {
        const m = mesh.material as THREE.MeshStandardMaterial;
        m.envMap = next.texture;
        m.envMapIntensity = mirror;
        m.needsUpdate = true;
      }
      envTarget?.dispose();
      envTarget = next;
    } catch (err) {
      console.warn('[gallery.architecture] mirror picture failed:', err);
    }
    renderer.xr.enabled = prevXr;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.setRenderTarget(prevTarget);
    const viewport = (camera as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 }).viewport;
    if (viewport !== undefined) renderer.state.viewport(viewport);
    capturing = false;
  };

  // The first mesh that is drawn sums the sheets before the hall reads them, and takes the mirror picture.
  for (const mesh of meshes) {
    mesh.onBeforeRender = (renderer, scene, camera) => {
      if (capturing) return;
      sumLayers(renderer as THREE.WebGLRenderer);
      takeMirrorPicture(renderer as THREE.WebGLRenderer, scene as THREE.Scene, camera);
    };
  }

  const scales = layers.map(() => -1);
  let litKey = '';
  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    const key = layers.map((layer) => (litFlags[layer.torchIndex] ? '1' : '0')).join('');
    if (key !== litKey) {
      litKey = key;
      envDirty = mirror > 0;
    }
    layers.forEach((layer, i) => {
      const lit = litFlags[layer.torchIndex] ?? false;
      if (lit && !layerHere[i]) void fetchLayer(i);
      const scale = lit && layerHere[i] ? layer.range * torchFlicker(layer.torchIndex, timeS) : 0;
      if (scale !== scales[i]) {
        scales[i] = scale;
        const mat = layerMaterials[i]!;
        mat.uniforms.uScale!.value = scale;
        mat.visible = scale > 0;
        sumDirty = true;
      }
    });
    for (const f of figures) {
      f.sheets.forEach((sheet, i) => {
        const scale = litFlags[sheet.torchIndex] ? sheet.range * torchFlicker(sheet.torchIndex, timeS) : 0;
        if (scale !== f.scales[i]) {
          f.scales[i] = scale;
          f.mats[i]!.uniforms.uScale!.value = scale;
          f.mats[i]!.visible = scale > 0;
          sumDirty = true;
        }
      });
    }
  };

  const adoptFigure = async (root: THREE.Object3D, folder = 'king1'): Promise<number> => {
    const file = await fetchJson<ArchFigureFile>(`${baseUrl}/${folder}/sheets.json`);
    if (!file || file.sheets.length === 0) return 0;
    const target = new THREE.WebGLRenderTarget(file.width, file.height, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    });
    target.texture.colorSpace = THREE.NoColorSpace;
    disposables.push(target);
    const scene = new THREE.Scene();
    const mats: THREE.ShaderMaterial[] = [];
    await Promise.all(
      file.sheets.map(async (sheet, i) => {
        const tex = sheetTexture(await loadTexture(texLoader, `${baseUrl}/${folder}/${sheet.file}`, THREE.NoColorSpace, false));
        const mat = sumMaterial(`arch_figure_light_${folder}_${i}`, undefined, [1, 1, 1]);
        mat.uniforms.tLayer!.value = tex;
        mats[i] = mat;
        disposables.push(tex, mat);
      }),
    );
    for (const mat of mats) {
      const quad = new THREE.Mesh(sumGeometry, mat);
      quad.frustumCulled = false;
      scene.add(quad);
    }
    const figureUniforms: ArchLightUniforms = { ...uniforms, uArchLight: { value: target.texture } };
    const lit: THREE.Mesh[] = [];
    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const old = child.material as THREE.MeshStandardMaterial;
      const material = new THREE.MeshStandardMaterial({
        name: `arch_figure_${folder}_mat`,
        map: old.map,
        normalMap: old.normalMap,
        aoMap: old.aoMap,
        aoMapIntensity: old.aoMapIntensity,
        roughnessMap: old.roughnessMap,
        roughness: old.roughness,
        metalnessMap: old.metalnessMap,
        metalness: old.metalness,
      });
      applyArchLight(material, figureUniforms);
      disposables.push(material);
      const geom = child.geometry as THREE.BufferGeometry;
      const n = geom.getAttribute('position').count;
      const rects = new Float32Array(n * 4);
      for (let v = 0; v < n; v += 1) { rects[v * 4 + 2] = 1; rects[v * 4 + 3] = 1; }
      geom.setAttribute('aLmRect', new THREE.BufferAttribute(rects, 4));          // the whole sheet is this figure's
      geom.setAttribute('aUvOff', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      child.material = material;
      child.userData.litBy = 'gallery.architecture';
      lit.push(child);
    });
    figures.push({ target, scene, sheets: file.sheets, mats, scales: file.sheets.map(() => -1), meshes: lit });
    sumDirty = true;
    envDirty = mirror > 0;
    setLitTorches(lastFlags, lastTime);
    return lit.length;
  };
  let lastFlags: readonly boolean[] = startLit;
  let lastTime = 0;
  const setLit = (litFlags: readonly boolean[], timeS = 0): void => {
    lastFlags = litFlags;
    lastTime = timeS;
    setLitTorches(litFlags, timeS);
  };
  onLayerHere = () => {
    envDirty = mirror > 0;
    setLitTorches(lastFlags, lastTime);
  };

  return {
    group,
    meshes,
    placement,
    layers,
    uniforms,
    triangles,
    setLitTorches: setLit,
    adoptFigure,
    dispose: () => {
      envTarget?.dispose();
      pmrem?.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
