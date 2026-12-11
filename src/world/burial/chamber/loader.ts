// Loader for the burial chamber's hall and sarcophagus (Area 8), built in Blender by
// pipeline/blender/burial/build_burial.py. Meshes, map sets and the sheet of baked firelight lie under
// public/assets/burial/chamber/. Nothing is fetched from another host; nothing here needs bpy.
//
// - Three meshes: the hall, the sarcophagus base with its plinth, and the lid. The lid's origin is its rest
//   centre, so it is hung under the unit's own lid group and slides with setLidSlide() as before.
// - Map sets (albedo, normal, orm) wrap on the first UV set. The baked firelight lies on the second UV set and
//   is shown only while the fires burn (every fire starts unlit; nothing but fire glows: emissive stays zero).

import * as THREE from 'three';
import { isPartStandIn, resolveObjectPartId } from '../../../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BURIAL_CHAMBER_BASE_URL = '/assets/burial/chamber';

/** CHOSEN: how strongly the baked firelight is shown (times the sheet's own scale, times pi for irradiance). */
export const BURIAL_CHAMBER_LIGHT_GAIN = 1.0;
/** CHOSEN: share of the baked firelight that polished metal throws back (the gold walls). */
export const BURIAL_CHAMBER_METAL_SHARE = 1.0;

/** The staging meshes in code that the loaded hall and sarcophagus stand in for (src/world/burial/geometry.ts). */
export const BURIAL_CHAMBER_STAGING_MESH_NAMES: readonly string[] = [
  'burial_floor_sandstone',
  'burial_floor_grit',
  'burial_walls_gold',
  'burial_sun_discs',
  'burial_star_ceiling_and_band',
  // the staging's vault ribs and carved borders belong to its vaulted ceiling; the built ceiling is the layout's flat one
  'burial_hieroglyph_stone',
  'burial_door_jambs',
  'burial_dais_stone',
  'burial_sarcophagus_box',
  'burial_sarcophagus_lid',
  'burial_braziers_iron',
  // the staging's cone flames and flat smoke sheets: the built chamber brings its own trench fire and haze (fire.ts)
  'burial_flame_cores',
  'burial_flame_outer',
  'burial_ceiling_smoke',
  // the staging's cobwebs are plain see-through sheets with hard edges (two hang in the far upper corners)
  'burial_cobwebs',
];

export interface BurialChamberMaterialDef {
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
  readonly emissive: readonly [number, number, number];
}

export interface BurialChamberManifest {
  readonly unit: 'burial';
  readonly areaId: '8';
  readonly meshes: Record<string, { readonly glb: string; readonly triangles: number; readonly moves: boolean }>;
  readonly materials: Record<string, BurialChamberMaterialDef>;
  readonly light: {
    readonly file: string;
    readonly uvSet: number;
    readonly scale: number;
    readonly width: number;
    readonly height: number;
  };
  readonly lid: { readonly mesh: string; readonly restCentre: readonly [number, number, number]; readonly slides: string };
  readonly budget: { readonly trianglesMax: number; readonly bytesMax: number };
  readonly totals: { readonly triangles: number; readonly bytes: number; readonly megabytes: number };
  readonly files: readonly {
    readonly path: string;
    readonly kind: string;
    readonly bytes: number;
    readonly sha256: string;
    readonly triangles?: number;
  }[];
}

/** Hides the staging hall and sarcophagus among the unit's meshes. Nothing is deleted. Returns the names it hid. */
export function hideBurialChamberStaging(stagingMeshes: readonly THREE.Object3D[]): string[] {
  const hidden: string[] = [];
  for (const mesh of stagingMeshes) {
    if (BURIAL_CHAMBER_STAGING_MESH_NAMES.includes(mesh.name)) {
      mesh.visible = false;
      mesh.userData.hiddenBy = 'burial.chamber';
      hidden.push(mesh.name);
    }
  }
  return hidden;
}

/** The strength at which the sheet of baked firelight is shown: zero while the fires are unlit. */
export function burialLightIntensity(lightScale: number, lit: boolean, flicker = 1): number {
  if (!lit) return 0;
  return lightScale * Math.PI * BURIAL_CHAMBER_LIGHT_GAIN * Math.max(0, flicker);
}

/** Whether the manifest's totals stay inside its own budget. */
export function burialChamberWithinBudget(manifest: BurialChamberManifest): boolean {
  return (
    manifest.totals.triangles <= manifest.budget.trianglesMax && manifest.totals.bytes < manifest.budget.bytesMax
  );
}

export interface LoadedBurialChamber {
  /** The hall and the sarcophagus base, in world coordinates. */
  readonly group: THREE.Group;
  /** The lid, with its origin at its rest centre: add it under the unit's lid group. */
  readonly lid: THREE.Group;
  readonly manifest: BurialChamberManifest;
  readonly triangles: number;
  readonly materials: readonly THREE.MeshStandardMaterial[];
  readonly setFiresLit: (lit: boolean, flicker?: number) => void;
  readonly dispose: () => void;
}

export interface LoadBurialChamberOptions {
  readonly baseUrl?: string;
  readonly lit?: boolean;
}

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean): Promise<THREE.Texture> {
  return loader.loadAsync(url).then((t) => {
    t.flipY = false;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

export async function loadBurialChamber(options: LoadBurialChamberOptions = {}): Promise<LoadedBurialChamber> {
  const base = options.baseUrl ?? BURIAL_CHAMBER_BASE_URL;
  const res = await fetch(`${base}/manifest.json`);
  if (!res.ok) throw new Error(`burial chamber manifest: ${res.status}`);
  const manifest = (await res.json()) as BurialChamberManifest;

  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const disposables: { dispose: () => void }[] = [];

  const light = await loadTexture(texLoader, `${base}/${manifest.light.file}`, true);
  light.wrapS = THREE.ClampToEdgeWrapping;
  light.wrapT = THREE.ClampToEdgeWrapping;
  light.channel = manifest.light.uvSet;
  disposables.push(light);

  const materials = new Map<string, THREE.MeshStandardMaterial>();
  await Promise.all(
    Object.entries(manifest.materials).map(async ([name, def]) => {
      const [albedo, normal, orm] = await Promise.all([
        loadTexture(texLoader, `${base}/${def.albedo}`, true),
        loadTexture(texLoader, `${base}/${def.normal}`, false),
        loadTexture(texLoader, `${base}/${def.orm}`, false),
      ]);
      disposables.push(albedo, normal, orm);
      const mat = new THREE.MeshStandardMaterial({
        name,
        map: albedo,
        normalMap: normal,
        roughnessMap: orm,
        metalnessMap: orm,
        roughness: 1,
        metalness: 1,
        lightMap: light,
        lightMapIntensity: 0,
        emissive: new THREE.Color(def.emissive[0], def.emissive[1], def.emissive[2]),
        emissiveIntensity: 0,
      });
      // Metal has no diffuse share, so the baked firelight would not show on the gold: let metal throw back its
      // share of the same sheet (a blurred mirror of the room's firelight), still zero when the fires are out.
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
          #ifdef USE_LIGHTMAP
            reflectedLight.indirectSpecular += texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity
              * RECIPROCAL_PI * material.specularColor * ${BURIAL_CHAMBER_METAL_SHARE.toFixed(3)};
          #endif`,
        );
      };
      mat.customProgramCacheKey = () => 'burial.chamber.metalShare';
      disposables.push(mat);
      materials.set(name, mat);
    }),
  );

  const group = new THREE.Group();
  group.name = 'burial_chamber_built';
  group.userData = { standin: false, builtBy: 'blender', areaId: '8', unit: 'burial', state: 'in work' };
  const lid = new THREE.Group();
  lid.name = 'burial_sarcophagus_lid_built';
  lid.userData = { ...group.userData, kind: 'sarcophagus_lid', moves: true };

  let triangles = 0;
  for (const [meshName, def] of Object.entries(manifest.meshes)) {
    const gltf = await gltfLoader.loadAsync(`${base}/${def.glb}`);
    const target = def.moves ? lid : group;
    gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const srcName = (m.material as THREE.Material).name;
      const mat = materials.get(srcName);
      (m.material as THREE.Material).dispose();
      if (mat) m.material = mat;
      m.castShadow = false;
      m.receiveShadow = false;
      m.userData = {
        builtBy: 'blender',
        areaId: '8',
        unit: 'burial',
        part: meshName,
        moves: def.moves,
        material: srcName,
      };
      const resolved = resolveObjectPartId(m);
      const standin = isPartStandIn(resolved);
      m.userData = {
        ...m.userData,
        ...(resolved ? { partId: resolved } : {}),
        standin,
        isStandIn: standin,
      };
      disposables.push(m.geometry);
    });
    gltf.scene.name = meshName;
    target.add(gltf.scene);
    triangles += def.triangles;
  }

  let vaultMatRef: THREE.MeshLambertMaterial | null = null;
  const setFiresLit = (lit: boolean, flicker = 1): void => {
    const v = burialLightIntensity(manifest.light.scale, lit, flicker);
    for (const m of materials.values()) m.lightMapIntensity = v;
    const starMat = materials.get('burial_star');
    if (starMat) {
      starMat.emissive.setHex(lit ? 0x3b65b4 : 0x000000);
      starMat.emissiveIntensity = lit ? 0.52 : 0;
    }
    if (vaultMatRef) {
      vaultMatRef.emissive.setHex(lit ? 0x3b65b4 : 0x000000);
      vaultMatRef.emissiveIntensity = lit ? 0.48 : 0;
    }
  };
  setFiresLit(options.lit ?? false);

  // Flanking hammered-gold rayed sun disks on the left and right walls (S10), merged into 1 draw call
  const goldBase = materials.get('burial_gold');
  if (goldBase) {
    const diskMat = new THREE.MeshStandardMaterial({
      name: 'burial_side_sun_disk_gold',
      color: new THREE.Color(0xffdfa0),
      map: goldBase.map,
      normalMap: goldBase.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: goldBase.roughnessMap,
      metalnessMap: goldBase.metalnessMap,
      aoMap: goldBase.aoMap,
      roughness: 0.42,
      metalness: 0.88,
    });
    disposables.push(diskMat);

    const domeTemplate = new THREE.SphereGeometry(0.24, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    domeTemplate.rotateX(Math.PI / 2);
    domeTemplate.scale(1, 1, 0.34);
    const outerRingTemplate = new THREE.TorusGeometry(0.255, 0.024, 10, 24);
    const innerRingTemplate = new THREE.TorusGeometry(0.215, 0.012, 8, 22);
    const backPlateTemplate = new THREE.CylinderGeometry(0.275, 0.29, 0.022, 22);
    backPlateTemplate.rotateX(Math.PI / 2);
    const rayLongTemplate = new THREE.ConeGeometry(0.032, 0.40, 4);
    rayLongTemplate.scale(1, 1, 0.35);
    const rayShortTemplate = new THREE.ConeGeometry(0.026, 0.28, 4);
    rayShortTemplate.scale(1, 1, 0.35);

    const diskGeos: THREE.BufferGeometry[] = [];
    const tmpObj = new THREE.Object3D();
    const pushPart = (tpl: THREE.BufferGeometry, side: -1 | 1, lx: number, ly: number, lz: number, rz = 0) => {
      const g = tpl.index ? tpl.toNonIndexed() : tpl.clone();
      tmpObj.position.set(lx, ly, lz);
      tmpObj.rotation.set(0, 0, rz);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      g.applyMatrix4(tmpObj.matrix);
      // Transform from disk-local into chamber world space
      tmpObj.position.set(side * 3.035, -1.68, -110.65);
      tmpObj.rotation.set(0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      tmpObj.updateMatrix();
      g.applyMatrix4(tmpObj.matrix);
      diskGeos.push(g);
    };

    for (const side of [-1, 1] as const) {
      pushPart(backPlateTemplate, side, 0, 0, 0.011);
      pushPart(domeTemplate, side, 0, 0, 0.016);
      pushPart(outerRingTemplate, side, 0, 0, 0.028);
      pushPart(innerRingTemplate, side, 0, 0, 0.036);
      const rayCount = 28;
      for (let i = 0; i < rayCount; i++) {
        const ang = (i / rayCount) * Math.PI * 2;
        const isLong = i % 2 === 0;
        const len = isLong ? 0.40 : 0.28;
        const rMid = 0.26 + len * 0.46;
        pushPart(isLong ? rayLongTemplate : rayShortTemplate, side, Math.cos(ang) * rMid, Math.sin(ang) * rMid, 0.02, ang - Math.PI / 2);
      }
    }
    domeTemplate.dispose();
    outerRingTemplate.dispose();
    innerRingTemplate.dispose();
    backPlateTemplate.dispose();
    rayLongTemplate.dispose();
    rayShortTemplate.dispose();

    const mergedDisks = mergeGeometries(diskGeos, false);
    for (const g of diskGeos) g.dispose();
    if (mergedDisks) {
      disposables.push(mergedDisks);
      const diskMesh = new THREE.Mesh(mergedDisks, diskMat);
      diskMesh.name = 'burial_side_sun_disks';
      diskMesh.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };
      group.add(diskMesh);
    }
  }

  // Vaulted blue starry ceiling coves (S10), merged into 1 draw call; cool zenith glow baked into emissive (0 extra lights)
  const starBase = materials.get('burial_star');
  if (starBase) {
    const vaultMat = new THREE.MeshLambertMaterial({
      name: 'burial_star_vault_cove',
      color: new THREE.Color(0x6c92c8),
      map: starBase.map,
      side: THREE.FrontSide,
    });
    vaultMatRef = vaultMat;
    disposables.push(vaultMat);

    const segs = 10;
    const zMin = -112.46;
    const zMax = -105.04;
    const coveGeos: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1] as const) {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const theta = t * (Math.PI / 2);
        const x = side * (1.55 + Math.cos(theta) * 1.55);
        const y = -0.18 + Math.sin(theta) * 0.86;
        positions.push(x, y, zMin, x, y, zMax);
        uvs.push(t * 1.2, 0, t * 1.2, 3.2);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        if (side < 0) {
          indices.push(a, c, b, b, c, d);
        } else {
          indices.push(a, b, c, b, d, c);
        }
      }
      const coveGeo = new THREE.BufferGeometry();
      coveGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      coveGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      coveGeo.setIndex(indices);
      coveGeo.computeVertexNormals();
      coveGeos.push(coveGeo);
    }
    const mergedCoves = mergeGeometries(coveGeos, false);
    for (const g of coveGeos) g.dispose();
    if (mergedCoves) {
      disposables.push(mergedCoves);
      const coveMesh = new THREE.Mesh(mergedCoves, vaultMat);
      coveMesh.name = 'burial_vault_coves';
      coveMesh.userData = { unit: 'burial', areaId: '8', isStandIn: false, standin: false };
      group.add(coveMesh);
    }
    setFiresLit(options.lit ?? false);
  }

  return {
    group,
    lid,
    manifest,
    triangles,
    materials: [...materials.values()],
    setFiresLit,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
