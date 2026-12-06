/**
 * Collapse air (ART TRIAL, separable): airborne sand below the gallery's existing ceiling openings and
 * contact dust where the escape's falling pieces reach the floor.
 *
 * What it is: soft camera-facing sand sprites, one material, six draw calls.
 * What it is NOT: a light. Nothing here emits. Every sprite takes its colour from the point and spot lights
 * that are already in the scene (the lit fires and the carried light), so the air shows where a fire reaches
 * it and stays dark elsewhere. The camp's sky, sun and moon are outdoor lights and are left out: they do not
 * reach the air of a closed room. No light is added and the number of lit fires is not touched.
 *
 * Where: the five Area 7 entries of the escape's own `ESCAPE_SAND_CURTAINS` (same positions, same widths).
 * When: its strength follows the escape's own sand curtains (their opacity), and is zero when the escape is
 * hidden, so every view without the collapse is drawn exactly as before.
 * Falling pieces: read at draw time from the instance poses of the escape's two falling meshes; nothing is
 * remembered between frames, so one frame gives one picture in any order of frames.
 *
 * To take the trial out again: remove the two lines marked `collapse air` in `index.ts` and this file.
 */
import * as THREE from 'three';
import { ESCAPE_SAND_CURTAINS } from '../escape/spec';
import { GALLERY_AREA_ID, GALLERY_BOUNDS, GALLERY_UNIT } from './spec';

/** The escape's own gallery openings (Area 7): top centre, drop, and stream widths. */
export const COLLAPSE_AIR_OPENINGS = ESCAPE_SAND_CURTAINS.filter((c) => c.areaId === '7');

/** Falling pieces start at this height in the gallery (escape geometry: Area 7 `ceilY`). */
export const COLLAPSE_AIR_CEIL_Y = 2.8;
/** Drop to the floor: painted ceiling chunks 6.1 m (to -3.3), sandstone rubble 6.15 m (to -3.35). */
export const COLLAPSE_AIR_DROP = { chunk: 6.1, rubble: 6.15 } as const;
/** Most falling pieces followed at once in the gallery. */
export const COLLAPSE_AIR_MAX_PIECES = 40;

export const COLLAPSE_AIR_VEIL_PER_OPENING = 36;
export const COLLAPSE_AIR_BILLOW_PER_OPENING = 12;
export const COLLAPSE_AIR_CONTACT_PER_PIECE = 5;
export const COLLAPSE_AIR_TRAIL_PER_PIECE = 2;

/** The escape's curtain opacity is 0.14 + 0.64 * progress; this turns it back into progress 0..1. */
export function collapseAirProgress(curtainOpacity: number): number {
  return Math.min(1, Math.max(0, (curtainOpacity - 0.14) / 0.64));
}

/**
 * Strength of the air from the escape's own state. Zero when the escape is not shown or has not begun.
 * Fine sand hangs in the air long after it has left the stream, so the air comes in early (the walker
 * crosses the gallery while the escape stands at 8 to 17 percent) and thickens to full at the end.
 */
export function collapseAirStrength(escapeShown: boolean, curtainOpacity: number): number {
  if (!escapeShown || !Number.isFinite(curtainOpacity)) return 0;
  const p = collapseAirProgress(curtainOpacity);
  const e = Math.min(1, p / 0.05);
  return e * e * (3 - 2 * e) * (0.6 + 0.4 * p);
}

/**
 * Where a falling piece is in its fall, 0 at the ceiling to 1 at the floor, from its height alone.
 * The escape drops a piece by `y = ceil - drop * cycle^2`; this is that line turned round.
 */
export function collapseAirFallCycle(y: number, drop: number, ceilY = COLLAPSE_AIR_CEIL_Y): number {
  const f = (ceilY - y) / drop;
  return Math.sqrt(Math.min(1, Math.max(0, f)));
}

/** True when a piece lies inside the gallery room. */
export function collapseAirInGallery(x: number, z: number): boolean {
  return (
    x >= GALLERY_BOUNDS.min[0] && x <= GALLERY_BOUNDS.max[0] && z >= GALLERY_BOUNDS.min[2] && z <= GALLERY_BOUNDS.max[2]
  );
}

/** Small fixed generator: the same seed gives the same sprites. */
function seededStream(seed: number): () => number {
  let a = (seed >>> 0) ^ 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VERT = /* glsl */ `
  #define COLLAPSE_AIR_MAX_PIECES ${COLLAPSE_AIR_MAX_PIECES}
  #include <common>
  #include <fog_pars_vertex>
  #include <lights_pars_begin>

  attribute vec2 aCorner;   // -1..1 corner of the sprite
  attribute vec4 aSeed;     // four fixed numbers 0..1
  attribute vec3 aKind;     // x: 0 veil, 1 billow, 2 contact, 3 trail; y: piece slot; z: stream width top
  attribute float aWidthBottom;

  uniform float uTimeS;
  uniform float uStrength;
  uniform float uFloorY;
  uniform float uCeilY;
  uniform float uScatter;
  uniform vec3 uAlbedo;
  uniform vec4 uPieces[COLLAPSE_AIR_MAX_PIECES]; // x, z, fall 0..1, drop in metres (0 = slot unused)

  varying vec3 vColor;
  varying float vAlpha;
  varying vec2 vUv;
  varying float vGrain;

  void main() {
    vec3 c = position;
    float size = 0.0;
    float alpha = 0.0;
    float kind = aKind.x;

    if (kind < 0.5) {
      // Veil: fine sand drifting down and outward from the opening, slower than the stream itself
      float u = fract(aSeed.x + uTimeS * mix(0.10, 0.19, aSeed.y));
      float ang = aSeed.z * 6.2831853 + uTimeS * 0.21 * (aSeed.w - 0.5);
      float spread = mix(aKind.z, aWidthBottom, u) * 0.5 + 1.25 * pow(u, 0.8) * (0.2 + 0.8 * aSeed.w * aSeed.w);
      c = vec3(position.x + cos(ang) * spread, position.y - pow(u, 1.25) * (position.y - uFloorY), position.z + sin(ang) * spread);
      size = mix(0.35, 1.25, u) * (0.75 + 0.5 * aSeed.y);
      alpha = 0.17 * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.82, 1.0, u));
    } else if (kind < 1.5) {
      // Billow: sand thrown out low where the stream lands
      float v = fract(aSeed.x + uTimeS * mix(0.055, 0.10, aSeed.y));
      float ang = aSeed.z * 6.2831853;
      float rad = 0.35 + 2.3 * pow(v, 0.6) * (0.5 + 0.5 * aSeed.w);
      c = vec3(position.x + cos(ang) * rad, uFloorY + 0.3 + 0.95 * v * (0.4 + 0.6 * aSeed.y), position.z + sin(ang) * rad);
      size = 0.7 + 1.5 * v;
      alpha = 0.26 * smoothstep(0.0, 0.08, v) * pow(1.0 - v, 1.4);
    } else {
      vec4 p = uPieces[int(aKind.y + 0.5)];
      float live = step(0.5, p.w);
      if (kind < 2.5) {
        // Contact: the piece has just reached the floor (its fall begins again at 0); dust bursts and thins
        float a = p.z;
        float grow = 1.0 - exp(-a / 0.09);
        float ang = aSeed.z * 6.2831853;
        float rad = 0.2 + 1.25 * grow * (0.45 + 0.55 * aSeed.w);
        c = vec3(p.x + cos(ang) * rad, uFloorY + 0.22 + 0.75 * grow * aSeed.y, p.y + sin(ang) * rad);
        size = 0.4 + 1.15 * grow;
        alpha = live * 0.5 * smoothstep(0.0, 0.012, a) * exp(-a / 0.2);
      } else {
        // Trail: dust shed just above the piece while it falls
        float cc = max(p.z - (0.03 + 0.07 * aSeed.x), 0.0);
        float y = uCeilY - p.w * cc * cc;
        c = vec3(p.x + (aSeed.z - 0.5) * 0.3, y + 0.15, p.y + (aSeed.w - 0.5) * 0.3);
        size = 0.32 + 0.5 * aSeed.y;
        alpha = live * 0.22 * smoothstep(0.04, 0.2, p.z) * (1.0 - smoothstep(0.93, 1.0, p.z));
      }
    }

    alpha *= uStrength;
    vec4 mvPosition = viewMatrix * vec4(c, 1.0);

    // Never a sheet across the lens: thin out within arm's reach of the camera
    alpha *= smoothstep(0.7, 2.4, -mvPosition.z);

    // Light: only what the scene already holds, taken at the sprite's centre
    vec3 irradiance = vec3(0.0);
    IncidentLight incident;
    #if NUM_POINT_LIGHTS > 0
      for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
        getPointLightInfo(pointLights[i], mvPosition.xyz, incident);
        // A sprite is a metre of air, not a point: take the light over its extent, so air beside a flame
        // does not flare to a white knot
        vec3 toLight = pointLights[i].position - mvPosition.xyz;
        float d2 = dot(toLight, toLight);
        irradiance += incident.color * uScatter * (d2 / (d2 + size * size + 0.35));
      }
    #endif
    #if NUM_SPOT_LIGHTS > 0
      for (int i = 0; i < NUM_SPOT_LIGHTS; i++) {
        getSpotLightInfo(spotLights[i], mvPosition.xyz, incident);
        irradiance += incident.color * uScatter;
      }
    #endif
    float reached = dot(irradiance, vec3(0.2126, 0.7152, 0.0722));
    // Same energy, paler colour: the fires' live stand-in lights are a deeper orange than the light the same
    // fires lay on the floor and walls (baked); the air is brought most of the way to that pale gold
    irradiance = mix(irradiance, reached * vec3(1.143, 0.983, 0.754), 0.65);
    vColor = uAlbedo * irradiance * RECIPROCAL_PI;

    // Air that no fire reaches is not drawn as dark smoke over a room whose walls carry baked fire light the
    // sprites cannot read: it is seen where light reaches it and thins to almost nothing elsewhere
    alpha *= mix(0.1, 1.0, smoothstep(0.0, 0.12, reached));

    vAlpha = alpha;
    vUv = aCorner;
    vGrain = aSeed.x * 37.0 + aSeed.w * 11.0;

    if (alpha <= 0.0005) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    } else {
      mvPosition.xy += aCorner * size;
      gl_Position = projectionMatrix * mvPosition;
    }
    #include <fog_vertex>
  }
`;

const FRAG = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>

  varying vec3 vColor;
  varying float vAlpha;
  varying vec2 vUv;
  varying float vGrain;

  float airHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float airNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(airHash(i), airHash(i + vec2(1.0, 0.0)), f.x), mix(airHash(i + vec2(0.0, 1.0)), airHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
    float r2 = dot(vUv, vUv);
    if (r2 >= 1.0) discard;
    float soft = (1.0 - r2) * (1.0 - r2);
    float grain = airNoise(vUv * 2.6 + vGrain) * 0.6 + airNoise(vUv * 6.1 - vGrain) * 0.4;
    float alpha = vAlpha * soft * (0.22 + 1.45 * grain * grain);
    gl_FragColor = vec4(vColor, clamp(alpha, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export interface CollapseAir {
  readonly group: THREE.Group;
  readonly meshes: readonly THREE.Mesh[];
  readonly material: THREE.ShaderMaterial;
  /** The walk's clock in seconds; the same call the fires get. */
  setTime(timeS: number): void;
  /** Reads the escape's present state from the scene the air is drawn in. Runs by itself before each draw. */
  refresh(scene: THREE.Object3D): void;
  dispose(): void;
}

interface SpriteSpec {
  readonly anchor: readonly [number, number, number];
  readonly kind: number;
  readonly slot: number;
  readonly widthTop: number;
  readonly widthBottom: number;
}

function buildSpriteGeometry(sprites: readonly SpriteSpec[], next: () => number): THREE.BufferGeometry {
  const n = sprites.length;
  const position = new Float32Array(n * 4 * 3);
  const corner = new Float32Array(n * 4 * 2);
  const seed = new Float32Array(n * 4 * 4);
  const kind = new Float32Array(n * 4 * 3);
  const widthBottom = new Float32Array(n * 4);
  const index = new Uint16Array(n * 6);
  const corners = [-1, -1, 1, -1, 1, 1, -1, 1];
  for (let i = 0; i < n; i++) {
    const s = sprites[i];
    const s0 = next();
    const s1 = next();
    const s2 = next();
    const s3 = next();
    for (let v = 0; v < 4; v++) {
      const k = i * 4 + v;
      position.set(s.anchor, k * 3);
      corner[k * 2] = corners[v * 2];
      corner[k * 2 + 1] = corners[v * 2 + 1];
      seed.set([s0, s1, s2, s3], k * 4);
      kind.set([s.kind, s.slot, s.widthTop], k * 3);
      widthBottom[k] = s.widthBottom;
    }
    index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('aKind', new THREE.BufferAttribute(kind, 3));
  g.setAttribute('aWidthBottom', new THREE.BufferAttribute(widthBottom, 1));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

function shownInTree(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function rootOf(o: THREE.Object3D): THREE.Object3D {
  let r = o;
  while (r.parent) r = r.parent;
  return r;
}

export function createCollapseAir(seed: number): CollapseAir {
  const next = seededStream(Math.round(seed) * 7919 + 36);
  const group = new THREE.Group();
  group.name = 'gallery_collapse_air';
  group.userData = { standin: true, isStandIn: true, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT, trial: 'collapse-air' };

  const pieces: THREE.Vector4[] = [];
  for (let i = 0; i < COLLAPSE_AIR_MAX_PIECES; i++) pieces.push(new THREE.Vector4(0, 0, 0, 0));

  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.lights,
      THREE.UniformsLib.fog,
      {
        uTimeS: { value: 0 },
        uStrength: { value: 0 },
        uFloorY: { value: GALLERY_BOUNDS.floorLevel },
        uCeilY: { value: COLLAPSE_AIR_CEIL_Y },
        // How strongly fine sand returns the light that reaches it. A gain on existing light, not a light:
        // where no fire reaches, this multiplies nothing. The gallery's fixed fires carry their full reach
        // in baked sheets; their live lights (3.2 each) are small stand-ins, hence a gain above 1.
        uScatter: { value: 1.25 },
        uAlbedo: { value: new THREE.Color(0.88, 0.76, 0.6) },
        uPieces: { value: pieces },
      },
    ]),
    lights: true,
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  // UniformsUtils.merge clones values; keep the one array this module writes
  material.uniforms.uPieces.value = pieces;

  const meshes: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const addMesh = (name: string, sprites: SpriteSpec[], sortAt: readonly [number, number, number]): void => {
    const g = buildSpriteGeometry(sprites, next);
    geometries.push(g);
    const m = new THREE.Mesh(g, material);
    m.name = name;
    // The sprites are placed in world space by the shader; this position only orders the mesh among other
    // see-through things by distance. The gallery group stands at the world's origin, unturned.
    m.position.set(sortAt[0], sortAt[1], sortAt[2]);
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData = { standin: true, isStandIn: true, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT, trial: 'collapse-air' };
    m.onBeforeRender = (_renderer, scene) => {
      refresh(scene);
      material.uniformsNeedUpdate = true;
    };
    meshes.push(m);
    group.add(m);
  };

  for (const o of COLLAPSE_AIR_OPENINGS) {
    const sprites: SpriteSpec[] = [];
    for (let i = 0; i < COLLAPSE_AIR_VEIL_PER_OPENING; i++) {
      sprites.push({ anchor: o.topPosition, kind: 0, slot: 0, widthTop: o.topWidth, widthBottom: o.bottomWidth });
    }
    for (let i = 0; i < COLLAPSE_AIR_BILLOW_PER_OPENING; i++) {
      sprites.push({ anchor: o.topPosition, kind: 1, slot: 0, widthTop: o.topWidth, widthBottom: o.bottomWidth });
    }
    addMesh(`gallery_collapse_air_${o.id}`, sprites, [o.topPosition[0], o.topPosition[1] - o.height * 0.6, o.topPosition[2]]);
  }

  const contactSprites: SpriteSpec[] = [];
  for (let slot = 0; slot < COLLAPSE_AIR_MAX_PIECES; slot++) {
    for (let i = 0; i < COLLAPSE_AIR_CONTACT_PER_PIECE; i++) {
      contactSprites.push({ anchor: [0, 0, 0], kind: 2, slot, widthTop: 0, widthBottom: 0 });
    }
    for (let i = 0; i < COLLAPSE_AIR_TRAIL_PER_PIECE; i++) {
      contactSprites.push({ anchor: [0, 0, 0], kind: 3, slot, widthTop: 0, widthBottom: 0 });
    }
  }
  addMesh('gallery_collapse_air_contact', contactSprites, [0, GALLERY_BOUNDS.floorLevel + 0.6, GALLERY_BOUNDS.centerZ]);

  // The escape's own objects, found by name in the scene the air is drawn in
  let foundIn: THREE.Object3D | null = null;
  let curtains: THREE.Mesh | null = null;
  let flood: THREE.Object3D | null = null;
  let chunks: THREE.InstancedMesh | null = null;
  let rubble: THREE.InstancedMesh | null = null;

  const find = (scene: THREE.Object3D): void => {
    foundIn = scene;
    curtains = (scene.getObjectByName('escape_sand_curtains') as THREE.Mesh | undefined) ?? null;
    flood = scene.getObjectByName('escape_sand_flood_interior') ?? null;
    const c = scene.getObjectByName('escape_falling_ceiling_chunks');
    const r = scene.getObjectByName('escape_falling_rubble_blocks');
    chunks = c instanceof THREE.InstancedMesh ? c : null;
    rubble = r instanceof THREE.InstancedMesh ? r : null;
  };

  const readPieces = (mesh: THREE.InstancedMesh | null, drop: number, from: number): number => {
    let slot = from;
    if (!mesh || !shownInTree(mesh)) return slot;
    const a = mesh.instanceMatrix.array;
    for (let i = 0; i < mesh.count && slot < COLLAPSE_AIR_MAX_PIECES; i++) {
      const x = a[i * 16 + 12];
      const y = a[i * 16 + 13];
      const z = a[i * 16 + 14];
      if (!collapseAirInGallery(x, z)) continue;
      pieces[slot].set(x, z, collapseAirFallCycle(y, drop), drop);
      slot++;
    }
    return slot;
  };

  const refresh = (scene: THREE.Object3D): void => {
    const u = material.uniforms;
    if (foundIn !== scene || (curtains && rootOf(curtains) !== scene)) find(scene);
    const mat = curtains ? (Array.isArray(curtains.material) ? curtains.material[0] : curtains.material) : null;
    const strength = collapseAirStrength(Boolean(curtains && shownInTree(curtains)), mat ? mat.opacity : 0);
    u.uStrength.value = strength;
    let used = 0;
    if (strength > 0) {
      const floodY = flood && shownInTree(flood) ? flood.matrixWorld.elements[13] : -Infinity;
      u.uFloorY.value = Math.max(GALLERY_BOUNDS.floorLevel, floodY);
      used = readPieces(chunks, COLLAPSE_AIR_DROP.chunk, 0);
      used = readPieces(rubble, COLLAPSE_AIR_DROP.rubble, used);
    }
    for (let i = used; i < COLLAPSE_AIR_MAX_PIECES; i++) pieces[i].set(0, 0, 0, 0);
  };

  return {
    group,
    meshes,
    material,
    setTime: (timeS: number) => {
      material.uniforms.uTimeS.value = timeS;
    },
    refresh,
    dispose: () => {
      for (const g of geometries) g.dispose();
      material.dispose();
    },
  };
}
