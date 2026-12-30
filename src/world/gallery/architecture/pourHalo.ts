// The warm mist round the sand pour (Merge 173 polish round, Gallery Hall, area 7).
//
// The lit aisle used to end in a hard line where the floor met the dark of the far bays. Here is a little more
// of the hall's own floor mist, standing where the falling sand lands: three soft veils across the aisle behind the
// sand cone (at the cone, half way to the dark, and just before the far curtain), one low veil before it and one low
// sheet over the mid-aisle floor.
// Together they lay a faint golden halo round the cone that thins upward and outward, so the lit floor runs into
// the shadowed far doorway without an edge.
//
// - One mesh, one draw, 10 triangles; no new file is fetched. The mist in it is read from the made floor-mist map
//   (maps/floor_mist_density.png, parts row gallery.floor-mist), the same picture the hall's mist cards read.
// - It follows the share of torches lit, as the rest of the air does: with none lit its material is not drawn
//   and the dark hall stays as dark as it was.
// - It thins near the eye and when a veil is seen edge on, so nothing pops as the walker passes through.

import * as THREE from 'three';
import { GALLERY_SAND_CONE } from '../spec';

/** Where the falling sand lands (../spec.ts) and the hall's floor (world/layout.json, area 7). */
const CONE_X: number = GALLERY_SAND_CONE.centre[0];
const CONE_Z: number = GALLERY_SAND_CONE.centre[2];
const FLOOR_Y = -3.5;

export type PourHaloKind = 'veil' | 'sheet';

export interface PourHaloCard {
  readonly kind: PourHaloKind;
  /** Middle of the card on x and z (m); a veil stands on the floor, a sheet lies `lift` above it. */
  readonly x: number;
  readonly z: number;
  /** Width on x (m), and height (veil) or length along z (sheet) (m). */
  readonly width: number;
  readonly reach: number;
  /** How bright its middle is, as a share of the halo's colour. */
  readonly gain: number;
  /** Where along the mist map's strip it starts reading, so no two cards show the same wisps. */
  readonly phase: number;
}

/** The halo's one table: its test (pourHalo.test.ts) reads every number from here. */
export const POUR_HALO = {
  name: 'gallery_floor_mist_halo',
  /** The mesh says which made part it is more of (parts row gallery.floor-mist). */
  part: 'floor_mist',
  /**
   * Warm gold. The halo's light is added before the picture is made ready for the screen, where faint light is
   * lifted and loses its colour (MEASURED on the first try: 1 : 0.70 : 0.36 here came out near grey), so green and
   * blue are held well down and the gains below are small.
   */
  color: [1.0, 0.5, 0.15] as const,
  /** A sheet lies this far above the floor (m), clear of the sand drifts' crests in the aisle. */
  sheetLift: 0.3,
  /** Shape of a veil: how wide its glow is (share of half its width), where it is brightest and how fast it thins upward. */
  veil: { spreadX: 0.56, foot: 0.14, spreadUp: 0.42 },
  /** Shape of a sheet: its glow as shares of its half width and half length. */
  sheet: { spreadX: 0.5, spreadZ: 0.52 },
  /** The mist map lifts the glow from this share (map black) to all of it (map white). */
  mistFloor: 0.58,
  /** How much of the strip a card's width spans, and how far the wisps drift in a second. */
  mistSpan: 0.36,
  mistDrift: 0.0035,
  /** The halo is aerial: nothing nearer than `nearFrom` m, all of it from `nearTo` m. */
  nearFrom: 2.5,
  nearTo: 8.0,
  /** A veil seen edge on is left out: nothing below `edgeFrom`, all from `edgeTo` (share of the view along the aisle). */
  edgeFrom: 0.15,
  edgeTo: 0.6,
  renderOrder: 7,
  cards: [
    // behind the cone, towards the dark doorway: the farther the wider and the fainter
    { kind: 'veil', x: CONE_X, z: CONE_Z - 0.9, width: 7.2, reach: 3.4, gain: 0.038, phase: 0.11 },
    { kind: 'veil', x: CONE_X, z: CONE_Z - 5.5, width: 8.0, reach: 4.0, gain: 0.026, phase: 0.47 },
    { kind: 'veil', x: CONE_X, z: CONE_Z - 10.5, width: 8.6, reach: 4.4, gain: 0.015, phase: 0.83 },
    // before the cone, low over the mid-aisle floor
    { kind: 'veil', x: CONE_X, z: CONE_Z + 3.0, width: 6.6, reach: 2.0, gain: 0.012, phase: 0.65 },
    { kind: 'sheet', x: CONE_X, z: CONE_Z - 1.5, width: 6.0, reach: 14.0, gain: 0.02, phase: 0.29 },
  ] as readonly PourHaloCard[],
} as const;

/** What the halo reads of the hall's made floor mist: the density map and one strip of it. */
export interface PourHaloMist {
  readonly density: THREE.Texture | null;
  /** x, y, width, height of the strip in the map, as shares of the map. */
  readonly densityAt: readonly number[];
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * How much of a card's glow stands at (u, v) of the card, 0..1: the same sum the shader does. A veil is brightest
 * low over its middle, fades into the floor at its foot and thins upward; a sheet is brightest in its middle. Every
 * card is empty at its rim, so no edge of a card is ever seen.
 */
export function pourHaloEnvelope(kind: PourHaloKind, u: number, v: number): number {
  const px = u * 2 - 1;
  const rimX = 1 - smooth(0.72, 1.0, Math.abs(px));
  if (kind === 'veil') {
    const s = POUR_HALO.veil;
    const across = Math.exp(-((px / s.spreadX) ** 2));
    const up = smooth(0, s.foot, v) * Math.exp(-((Math.max(0, v - s.foot) / s.spreadUp) ** 2));
    return across * up * rimX * (1 - smooth(0.7, 1.0, v));
  }
  const s = POUR_HALO.sheet;
  const py = v * 2 - 1;
  return (
    Math.exp(-((px / s.spreadX) ** 2)) * Math.exp(-((py / s.spreadZ) ** 2)) * rimX * (1 - smooth(0.72, 1.0, Math.abs(py)))
  );
}

/** How much of the halo is left at a distance from the eye (m): none close by, all of it from afar. */
export function pourHaloNearFade(depthM: number): number {
  return smooth(POUR_HALO.nearFrom, POUR_HALO.nearTo, depthM);
}

const HALO_VERT = /* glsl */ `
  attribute vec3 aCard; // kind (0 veil, 1 sheet), gain, phase
  varying vec2 vUv;
  varying vec3 vCard;
  varying float vDepth;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vCard = aCard;
    vec4 w = modelMatrix * vec4( position, 1.0 );
    vWorld = w.xyz;
    vec4 mv = viewMatrix * w;
    vDepth = - mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const f = (n: number): string => n.toFixed(4);

const HALO_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform sampler2D uDensity;
  uniform vec4 uDensityAt;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vCard;
  varying float vDepth;
  varying vec3 vWorld;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float rimX = 1.0 - smoothstep( 0.72, 1.0, abs( p.x ) );
    float env;
    float seen = 1.0;
    if ( vCard.x < 0.5 ) {
      float haloAcross = p.x / ${f(POUR_HALO.veil.spreadX)};
      float across = exp( -( haloAcross * haloAcross ) );
      float haloUp = max( 0.0, vUv.y - ${f(POUR_HALO.veil.foot)} ) / ${f(POUR_HALO.veil.spreadUp)};
      float up = smoothstep( 0.0, ${f(POUR_HALO.veil.foot)}, vUv.y )
        * exp( -( haloUp * haloUp ) );
      env = across * up * rimX * ( 1.0 - smoothstep( 0.7, 1.0, vUv.y ) );
      // a veil stands across the aisle: seen edge on it is left out
      seen = smoothstep( ${f(POUR_HALO.edgeFrom)}, ${f(POUR_HALO.edgeTo)}, abs( normalize( vWorld - cameraPosition ).z ) );
    } else {
      float haloPx = p.x / ${f(POUR_HALO.sheet.spreadX)};
      float haloPy = p.y / ${f(POUR_HALO.sheet.spreadZ)};
      env = exp( -( haloPx * haloPx ) ) * exp( -( haloPy * haloPy ) )
        * rimX * ( 1.0 - smoothstep( 0.72, 1.0, abs( p.y ) ) );
    }
    // the wisps: one strip of the made floor-mist map, read there and back (no seam), drifting slowly
    float along = vUv.x * ${f(POUR_HALO.mistSpan)} + vCard.z + ${f(POUR_HALO.mistDrift)} * uTimeS;
    vec2 at = vec2( abs( fract( along * 0.5 ) * 2.0 - 1.0 ), 0.1 + 0.8 * vUv.y );
    float mist = texture2D( uDensity, uDensityAt.xy + at * uDensityAt.zw ).r;
    float near = smoothstep( ${f(POUR_HALO.nearFrom)}, ${f(POUR_HALO.nearTo)}, vDepth );
    float a = env * mix( ${f(POUR_HALO.mistFloor)}, 1.0, mist ) * near * seen * vCard.y * uShare;
    if ( a < 0.0002 ) discard;
    gl_FragColor = vec4( uColor * a, 1.0 );
  }
`;

/** The halo's cards as one set of points: 4 points and 2 triangles a card, with what each card is. */
export function createPourHaloGeometry(cards: readonly PourHaloCard[] = POUR_HALO.cards): THREE.BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const card: number[] = [];
  const index: number[] = [];
  cards.forEach((c, k) => {
    const x0 = c.x - c.width / 2;
    const x1 = c.x + c.width / 2;
    if (c.kind === 'veil') {
      const y0 = FLOOR_Y;
      const y1 = FLOOR_Y + c.reach;
      position.push(x0, y0, c.z, x1, y0, c.z, x1, y1, c.z, x0, y1, c.z);
    } else {
      const y = FLOOR_Y + POUR_HALO.sheetLift;
      const z0 = c.z + c.reach / 2;
      const z1 = c.z - c.reach / 2;
      position.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    }
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let n = 0; n < 4; n++) card.push(c.kind === 'veil' ? 0 : 1, c.gain, c.phase);
    const at = k * 4;
    index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aCard', new THREE.Float32BufferAttribute(card, 3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return geometry;
}

/**
 * What the halo needs of the hall's air as it was built (../polish.ts, read only): the made floor-mist density map
 * and the strip of it that one of the rolling banks reads. Nothing found: no map, and the halo draws nothing lit by it.
 */
export function pourHaloMistFromAir(air: THREE.Object3D, cardName = 'gallery_floor_bank_3'): PourHaloMist {
  const card = air.getObjectByName(cardName) as THREE.Mesh | undefined;
  if (card) {
    const uniforms = (card.material as THREE.ShaderMaterial | undefined)?.uniforms;
    const density = (uniforms?.uDensity?.value as THREE.Texture | null | undefined) ?? null;
    const at = uniforms?.uDensityAt?.value as THREE.Vector4 | undefined;
    return { density, densityAt: at ? [at.x, at.y, at.z, at.w] : [0, 0, 0, 0] };
  }
  const merged = air.getObjectByName('gallery_floor_mist') as THREE.Mesh | undefined;
  const uniforms = (merged?.material as THREE.ShaderMaterial | undefined)?.uniforms;
  const density = (uniforms?.uDensity?.value as THREE.Texture | null | undefined) ?? null;
  const meta = (merged?.userData?.mistCards as Map<string, { readonly densityAt: readonly number[] }> | undefined)?.get(
    cardName,
  );
  const at = meta?.densityAt;
  return {
    density,
    densityAt: at && at.length === 4 ? [at[0], at[1], at[2], at[3]] : [0, 0, 0, 0],
  };
}

export interface PourHaloRig {
  readonly mesh: THREE.Mesh;
  readonly triangles: number;
  /** `share`: the share of the hall's torches that burn, 0..1. At 0 the halo is not drawn at all. */
  update(timeS: number, share: number): void;
  dispose(): void;
}

export function createPourHalo(mist: PourHaloMist): PourHaloRig {
  const geometry = createPourHaloGeometry();
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: HALO_VERT,
    fragmentShader: HALO_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uShare: { value: 0 },
      uDensity: { value: mist.density },
      uDensityAt: { value: new THREE.Vector4().fromArray(mist.densityAt) },
      uColor: { value: new THREE.Vector3().fromArray(POUR_HALO.color) },
    },
  });
  material.visible = false;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = POUR_HALO.name;
  mesh.renderOrder = POUR_HALO.renderOrder;
  mesh.userData = { standin: false, areaId: '7', unit: 'gallery', part: POUR_HALO.part, state: 'in work' };
  const update = (timeS: number, share: number): void => {
    const s = Math.min(1, Math.max(0, share));
    material.uniforms.uTimeS!.value = timeS;
    material.uniforms.uShare!.value = s;
    material.visible = s > 0;
  };
  return {
    mesh,
    triangles: POUR_HALO.cards.length * 2,
    update,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
