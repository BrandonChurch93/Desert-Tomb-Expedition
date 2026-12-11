/**
 * Escape exterior night atmosphere (SR4 13b / 13a night exterior).
 *
 * When the player emerges from the collapsing tomb into the exterior canyon
 * (escape progress >= ESCAPE_NIGHT_THRESHOLD while escape is active), switches
 * the scene from afternoon daylight to a deep desert night:
 * - Banding-free analytic midnight sky dome + diagonal Milky Way band
 *   (`escape_night_sky_dome`, single cheap analytic pass with 8-bit dither,
 *   zero per-pixel noise loops) mounted directly on the ancestor `THREE.Scene`.
 * - Crisp `THREE.Points` pinpoint starfield (`escape_night_stars`, 3,800
 *   seeded stars with Milky Way concentration and low-elevation density so
 *   13b's 23 deg telephoto sky strip is rich and razor-sharp).
 * - Cool indigo night fog (`0x0b1526`) replacing flat beige daylight fog.
 * - Afternoon `camp_sunset_sun` turned off (`0`) and `camp_open_sky` shifted
 *   to cool starlight blue so silver-blue moonlight + the warm amber camp oil
 *   lamp pool provide strong warm-vs-cool contrast.
 *
 * Restores every touched scene/fog/light property cleanly whenever escape is
 * inactive or `progress < ESCAPE_NIGHT_THRESHOLD` so earlier daylight scenes
 * stay byte-identical.
 */

import * as THREE from 'three';
import {
  createExteriorNightFraming,
  type ExteriorNightFramingBundle,
} from './exteriorNightFraming';

export const ESCAPE_NIGHT_BLEND_START = 0.58;
export const ESCAPE_NIGHT_BLEND_END = 0.90;
/** Legacy threshold export kept for callers/tests; midpoint of the smooth crossfade. */
export const ESCAPE_NIGHT_THRESHOLD = 0.85;

/**
 * Smoothstep night-transition factor in [0, 1] across `progress` in
 * `[ESCAPE_NIGHT_BLEND_START, ESCAPE_NIGHT_BLEND_END]`:
 * - 0.0 at `escape.s12` (0.55) and all inactive scenes (zero daylight leak).
 * - Smooth twilight crossfade across `0.58 -> 0.90` (eliminates the 1-frame snap).
 * - 1.0 at `escape.s13a` (0.92) and `escape.s13b` (1.00).
 */
export function computeEscapeNightBlend(active: boolean, progress: number): number {
  if (!active || progress <= ESCAPE_NIGHT_BLEND_START) return 0;
  if (progress >= ESCAPE_NIGHT_BLEND_END) return 1;
  const u = (progress - ESCAPE_NIGHT_BLEND_START) / (ESCAPE_NIGHT_BLEND_END - ESCAPE_NIGHT_BLEND_START);
  return u * u * (3 - 2 * u);
}

export const ESCAPE_NIGHT_SPEC = {
  fogColorHex: 0x0b1526,
  fogNear: 48,
  fogFar: 225,
  fogExpDensity: 0.0082,
  hemiSkyHex: 0x80a2d4,
  hemiGroundHex: 0x52627c,
  hemiIntensity: 1.25,
  moonColorHex: 0xc2d8fc,
  moonIntensity: 2.35,
  moonPosition: [-5.5, 22.0, 38.0] as readonly [number, number, number],
  moonTarget: [0, -0.8, 12] as readonly [number, number, number],
  facadeSpotColorHex: 0xc8dcf8,
  facadeSpotIntensity: 28.0,
  facadeSpotPosition: [-2.2, 6.2, 10.5] as readonly [number, number, number],
  facadeSpotTarget: [0.0, 4.8, 1.0] as readonly [number, number, number],
  campLampColorHex: 0xff9b38,
  campLampIntensity: 18.0,
  campLampDistance: 24.0,
} as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Creates a banding-free analytic midnight sky + soft diagonal Milky Way dome.
 * Uses only cheap dot products + exponentials (no noise loops) and draws with
 * `depthTest: true, depthWrite: false, renderOrder: 890` so pixels occluded by
 * terrain/mesas are rejected by depth test.
 */
export function createNightSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(190, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Deep midnight zenith -> indigo mid-sky -> cool slate-blue horizon
        vec3 horizonCol = vec3(0.085, 0.145, 0.265);
        vec3 midCol     = vec3(0.032, 0.068, 0.150);
        vec3 zenithCol  = vec3(0.012, 0.026, 0.068);
        vec3 col = mix(horizonCol, midCol, smoothstep(0.0, 0.24, h));
        col = mix(col, zenithCol, smoothstep(0.20, 0.78, h));

        // Subtle warm-blue Milky Way diagonal arc crossing the s13b / s13b_walk sky
        vec3 mwNormal = normalize(vec3(-0.66, 0.44, 0.608));
        float distBand = abs(dot(d, mwNormal));
        float band = exp(-distBand * distBand * 34.0) * smoothstep(0.02, 0.16, h);
        // Modulate along the arc with cheap trig (zero loops) for cloud structure
        float along = dot(d, normalize(vec3(0.55, 0.72, 0.42)));
        float cloud = 0.62 + 0.38 * sin(along * 11.0 + d.x * 7.0) * cos(along * 6.5 - d.z * 5.0);
        float core = exp(-pow(along - 0.55, 2.0) * 6.0);
        vec3 mwCool = vec3(0.16, 0.24, 0.42);
        vec3 mwWarm = vec3(0.30, 0.24, 0.22);
        col += mix(mwCool, mwWarm, core * 0.55) * band * cloud * 0.48;

        // Subtle dark dust lane near galactic center
        float dust = exp(-pow(distBand - 0.025, 2.0) * 320.0) * core * smoothstep(0.05, 0.18, h);
        col *= (1.0 - 0.32 * dust);

        // 1-bit triangular screen-space dither to eliminate 8-bit sky banding
        float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        col += dither / 255.0;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'escape_night_sky_dome';
  mesh.position.set(0, 0, 30);
  mesh.frustumCulled = false;
  mesh.renderOrder = 890;
  return mesh;
}

/**
 * Creates a crisp, low-cost `THREE.Points` starfield on the upper celestial
 * hemisphere (radius 185, centered near the canyon mouth). Includes a dense
 * Milky Way arc and low-elevation stars so both the 23 deg telephoto s13b view
 * and the wide walking view show a rich, sharp desert night sky.
 */
export function createNightStarfieldPoints(seed = 1): THREE.Points {
  const rand = mulberry32((seed ^ 42913013) >>> 0);
  const starCount = 3800;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const radius = 184;

  const mwNormal = new THREE.Vector3(-0.66, 0.44, 0.608).normalize();
  const dir = new THREE.Vector3();

  let idx = 0;
  while (idx < starCount) {
    const inBand = idx < Math.floor(starCount * 0.42);
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    // Bias slightly toward lower elevations (2..55 deg) where horizon cameras look.
    const sinPhi = 0.035 + Math.pow(v, 1.35) * 0.965;
    const cosPhi = Math.sqrt(Math.max(0, 1 - sinPhi * sinPhi));
    dir.set(Math.cos(theta) * cosPhi, sinPhi, Math.sin(theta) * cosPhi);

    if (inBand) {
      const bandDist = Math.abs(dir.dot(mwNormal));
      if (bandDist > 0.18) continue;
    }

    positions[idx * 3] = dir.x * radius;
    positions[idx * 3 + 1] = dir.y * radius;
    positions[idx * 3 + 2] = 30 + dir.z * radius;

    const mag = rand();
    const size = mag > 0.97 ? 3.4 + rand() * 1.3 : mag > 0.85 ? 2.2 + rand() * 0.8 : 1.15 + rand() * 0.75;
    sizes[idx] = size;

    const brightness = (mag > 0.97 ? 1.0 : mag > 0.85 ? 0.84 : 0.42 + rand() * 0.34)
      * THREE.MathUtils.smoothstep(dir.y, 0.03, 0.13);
    const tint = rand();
    let r = 0.93;
    let g = 0.96;
    let b = 1.0;
    if (tint < 0.28) {
      r = 0.75; g = 0.88; b = 1.0; // cool blue-white
    } else if (tint > 0.82) {
      r = 1.0; g = 0.90; b = 0.75; // warm gold-white
    }
    colors[idx * 3] = r * brightness;
    colors[idx * 3 + 1] = g * brightness;
    colors[idx * 3 + 2] = b * brightness;
    idx++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 24.0);
        float halo = exp(-d * d * 7.0) * 0.32;
        gl_FragColor = vec4(vColor * (core + halo), 1.0);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.name = 'escape_night_stars';
  points.frustumCulled = false;
  points.renderOrder = 900;
  return points;
}

interface SavedMaterialColor {
  mat: THREE.MeshStandardMaterial;
  color: THREE.Color;
}

interface SavedSceneState {
  scene: THREE.Scene;
  background: THREE.Color | THREE.Texture | THREE.CubeTexture | null;
  fog: THREE.Fog | THREE.FogExp2 | null;
  sunLight: THREE.DirectionalLight | null;
  sunIntensity: number | null;
  sunVisible: boolean | null;
  sunCastShadow: boolean | null;
  hemiLight: THREE.HemisphereLight | null;
  hemiColor: THREE.Color | null;
  hemiGroundColor: THREE.Color | null;
  hemiIntensity: number | null;
  lampLight: THREE.PointLight | null;
  lampIntensity: number | null;
  lampDistance: number | null;
  lampColor: THREE.Color | null;
  savedGroundColors: SavedMaterialColor[];
}

function findAncestorScene(obj: THREE.Object3D): THREE.Scene | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if ((cur as THREE.Scene).isScene) return cur as THREE.Scene;
    cur = cur.parent;
  }
  return null;
}

/**
 * Stateful controller that applies and cleanly restores exterior night
 * atmosphere on the ancestor THREE.Scene without modifying any other unit.
 */
export class EscapeNightAtmosphereController {
  private readonly seed: number;
  private skyBgColor: THREE.Color | null = null;
  private skyDome: THREE.Mesh | null = null;
  private starfield: THREE.Points | null = null;
  private framing: ExteriorNightFramingBundle | null = null;
  private nightFog: THREE.Fog | null = null;
  private nightApplied = false;
  private currentBlend = 0;
  private saved: SavedSceneState | null = null;
  private readonly tmpNightFogColor = new THREE.Color(ESCAPE_NIGHT_SPEC.fogColorHex);
  private readonly tmpNightHemiSky = new THREE.Color(ESCAPE_NIGHT_SPEC.hemiSkyHex);
  private readonly tmpNightHemiGround = new THREE.Color(ESCAPE_NIGHT_SPEC.hemiGroundHex);
  private readonly tmpNightLampColor = new THREE.Color(ESCAPE_NIGHT_SPEC.campLampColorHex);
  private readonly tmpNightGroundColor = new THREE.Color(0x6d788b);
  private readonly tmpDayBgFallback = new THREE.Color(0xd8b88c);

  constructor(seed = 1) {
    this.seed = seed;
  }

  public isApplied(): boolean {
    return this.nightApplied;
  }

  public getBlend(): number {
    return this.currentBlend;
  }

  public apply(anchor: THREE.Object3D, enableOrBlend: boolean | number): void {
    const raw = typeof enableOrBlend === 'boolean' ? (enableOrBlend ? 1 : 0) : enableOrBlend;
    const blend = Math.max(0, Math.min(1, raw));
    if (blend <= 0.001) {
      this.restore();
      return;
    }
    if (this.nightApplied && Math.abs(blend - this.currentBlend) < 1e-4) return;

    const scene = findAncestorScene(anchor);
    if (!scene) return;

    if (!this.saved) {
      const sunObj = scene.getObjectByName('camp_sunset_sun');
      const sunLight = sunObj instanceof THREE.DirectionalLight ? sunObj : null;
      const hemiObj = scene.getObjectByName('camp_open_sky');
      const hemiLight = hemiObj instanceof THREE.HemisphereLight ? hemiObj : null;
      const lampObj = scene.getObjectByName('camp_oil_lamp_light');
      const lampLight = lampObj instanceof THREE.PointLight ? lampObj : null;

      const savedGroundColors: SavedMaterialColor[] = [];
      const seenMats = new Set<THREE.MeshStandardMaterial>();
      const registerSandMesh = (node: THREE.Object3D): void => {
        if (!(node instanceof THREE.Mesh)) return;
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial && !seenMats.has(m)) {
            seenMats.add(m);
            savedGroundColors.push({ mat: m, color: m.color.clone() });
          }
        }
      };
      for (const groundName of ['front_canyon_court_ground', 'camp_sand_ground']) {
        const groundObj = scene.getObjectByName(groundName);
        if (groundObj) {
          groundObj.traverse(registerSandMesh);
        }
      }
      // Also tint Blender hero sand/ground meshes in camp/front when loaded in browser
      scene.traverse((node) => {
        if (
          node instanceof THREE.Mesh &&
          /^(camp|front|tomb_front).*?(sand|ground|court)/i.test(node.name)
        ) {
          registerSandMesh(node);
        }
      });

      this.saved = {
        scene,
        background: scene.background,
        fog: scene.fog,
        sunLight,
        sunIntensity: sunLight ? sunLight.intensity : null,
        sunVisible: sunLight ? sunLight.visible : null,
        sunCastShadow: sunLight ? sunLight.castShadow : null,
        hemiLight,
        hemiColor: hemiLight ? hemiLight.color.clone() : null,
        hemiGroundColor: hemiLight ? hemiLight.groundColor.clone() : null,
        hemiIntensity: hemiLight ? hemiLight.intensity : null,
        lampLight,
        lampIntensity: lampLight ? lampLight.intensity : null,
        lampDistance: lampLight ? lampLight.distance : null,
        lampColor: lampLight ? lampLight.color.clone() : null,
        savedGroundColors,
      };
    }

    const s = this.saved;
    const dayBg = s.background instanceof THREE.Color ? s.background : this.tmpDayBgFallback;
    if (!this.skyBgColor) {
      this.skyBgColor = new THREE.Color();
    }
    this.skyBgColor.lerpColors(dayBg, this.tmpNightFogColor, blend);
    scene.background = this.skyBgColor;

    const dayFogColor =
      s.fog && 'color' in s.fog && s.fog.color instanceof THREE.Color
        ? s.fog.color
        : dayBg;
    const dayFogNear = s.fog instanceof THREE.Fog ? s.fog.near : 60;
    const dayFogFar = s.fog instanceof THREE.Fog ? s.fog.far : 280;
    if (!this.nightFog) {
      this.nightFog = new THREE.Fog(
        ESCAPE_NIGHT_SPEC.fogColorHex,
        ESCAPE_NIGHT_SPEC.fogNear,
        ESCAPE_NIGHT_SPEC.fogFar,
      );
    }
    this.nightFog.color.lerpColors(dayFogColor, this.tmpNightFogColor, blend);
    this.nightFog.near = dayFogNear + (ESCAPE_NIGHT_SPEC.fogNear - dayFogNear) * blend;
    this.nightFog.far = dayFogFar + (ESCAPE_NIGHT_SPEC.fogFar - dayFogFar) * blend;
    scene.fog = this.nightFog;

    const isMidFade = blend < 0.999;

    if (!this.skyDome) {
      this.skyDome = createNightSkyDome();
    }
    if (this.skyDome.parent !== scene) {
      scene.add(this.skyDome);
    }
    this.skyDome.visible = true;
    const skyMat = this.skyDome.material as THREE.MeshBasicMaterial;
    if (skyMat.transparent !== isMidFade) {
      skyMat.transparent = isMidFade;
      skyMat.needsUpdate = true;
    }
    skyMat.opacity = blend;

    if (!this.starfield) {
      this.starfield = createNightStarfieldPoints(this.seed);
    }
    if (this.starfield.parent !== scene) {
      scene.add(this.starfield);
    }
    this.starfield.visible = true;
    const starMat = this.starfield.material as THREE.PointsMaterial;
    starMat.opacity = blend;

    if (!this.framing) {
      this.framing = createExteriorNightFraming(this.seed);
    }
    if (this.framing.group.parent !== scene) {
      scene.add(this.framing.group);
    }
    this.framing.group.visible = true;
    this.framing.group.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const mat = node.material;
      if (!(mat instanceof THREE.Material)) return;
      if (node.name.includes('mist')) {
        if (mat.userData.baseOpacity === undefined) {
          mat.userData.baseOpacity = mat.opacity;
        }
        mat.opacity = (mat.userData.baseOpacity as number) * blend;
      } else {
        if (mat.transparent !== isMidFade) {
          mat.transparent = isMidFade;
          mat.needsUpdate = true;
        }
        mat.opacity = blend;
      }
    });

    for (const entry of s.savedGroundColors) {
      entry.mat.color.lerpColors(entry.color, this.tmpNightGroundColor, blend);
    }

    if (s.sunLight && s.sunIntensity !== null) {
      s.sunLight.intensity = s.sunIntensity * (1 - blend);
      const sunOff = !isMidFade;
      if (s.sunVisible !== null) {
        s.sunLight.visible = sunOff ? false : s.sunVisible;
      }
      if (s.sunCastShadow !== null) {
        s.sunLight.castShadow = sunOff ? false : s.sunCastShadow;
      }
    }
    if (s.hemiLight && s.hemiColor && s.hemiGroundColor && s.hemiIntensity !== null) {
      s.hemiLight.color.lerpColors(s.hemiColor, this.tmpNightHemiSky, blend);
      s.hemiLight.groundColor.lerpColors(s.hemiGroundColor, this.tmpNightHemiGround, blend);
      s.hemiLight.intensity =
        s.hemiIntensity + (ESCAPE_NIGHT_SPEC.hemiIntensity - s.hemiIntensity) * blend;
    }
    if (s.lampLight && s.lampIntensity !== null && s.lampDistance !== null && s.lampColor) {
      s.lampLight.intensity =
        s.lampIntensity + (ESCAPE_NIGHT_SPEC.campLampIntensity - s.lampIntensity) * blend;
      s.lampLight.distance =
        s.lampDistance + (ESCAPE_NIGHT_SPEC.campLampDistance - s.lampDistance) * blend;
      s.lampLight.color.lerpColors(s.lampColor, this.tmpNightLampColor, blend);
    }

    this.nightApplied = true;
    this.currentBlend = blend;
  }

  public restore(): void {
    if (!this.nightApplied || !this.saved) return;
    const s = this.saved;
    s.scene.background = s.background;
    s.scene.fog = s.fog;
    if (this.skyDome && this.skyDome.parent === s.scene) {
      s.scene.remove(this.skyDome);
    }
    if (this.starfield && this.starfield.parent === s.scene) {
      s.scene.remove(this.starfield);
    }
    if (this.framing && this.framing.group.parent === s.scene) {
      s.scene.remove(this.framing.group);
    }
    for (const entry of s.savedGroundColors) {
      entry.mat.color.copy(entry.color);
    }
    if (s.sunLight && s.sunIntensity !== null) {
      s.sunLight.intensity = s.sunIntensity;
      if (s.sunVisible !== null) s.sunLight.visible = s.sunVisible;
      if (s.sunCastShadow !== null) s.sunLight.castShadow = s.sunCastShadow;
    }
    if (s.hemiLight && s.hemiColor && s.hemiGroundColor && s.hemiIntensity !== null) {
      s.hemiLight.color.copy(s.hemiColor);
      s.hemiLight.groundColor.copy(s.hemiGroundColor);
      s.hemiLight.intensity = s.hemiIntensity;
    }
    if (s.lampLight && s.lampIntensity !== null && s.lampDistance !== null && s.lampColor) {
      s.lampLight.intensity = s.lampIntensity;
      s.lampLight.distance = s.lampDistance;
      s.lampLight.color.copy(s.lampColor);
    }
    this.saved = null;
    this.nightApplied = false;
    this.currentBlend = 0;
  }

  public dispose(): void {
    this.restore();
    if (this.skyDome) {
      this.skyDome.geometry.dispose();
      (this.skyDome.material as THREE.Material).dispose();
      this.skyDome = null;
    }
    if (this.starfield) {
      this.starfield.geometry.dispose();
      (this.starfield.material as THREE.Material).dispose();
      this.starfield = null;
    }
    if (this.framing) {
      this.framing.dispose();
      this.framing = null;
    }
    this.skyBgColor = null;
    this.nightFog = null;
  }
}
