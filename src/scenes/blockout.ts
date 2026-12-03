// Grey stand-in blockout of the entire Desert Tomb Expedition route (Areas 1..9, including 4a treasury).
// Every dimension and coordinate is read directly from world/layout.json via src/scenes/colliders.ts.
// Every mesh flags itself as a stand-in (userData.standin = true).
// Deterministic: no wall clock, no Math.random.

import * as THREE from 'three';
import {
  LAYOUT_AREAS,
  buildLayoutColliders,
  type BoxCollider,
  type LayoutArea,
  type LayoutSolid,
} from './colliders';
import {
  BLADE_Z_POSITIONS,
  type EscapeRoomId,
  type MechanismState,
} from './mechanisms';
import {
  ALL_TOOL_IDS,
  INITIAL_TOOL_POSITIONS,
  IRON_TORCH_HOLDERS,
  createFloatingWordSprite,
  type ToolId,
  type ToolSystemState,
  type WorldMessagePlacement,
} from '../hands/tools';
import {
  buildGalleryLookSample,
  type GalleryBuildResult,
} from '../world/gallery';

const DEG2RAD = Math.PI / 180;

/** Matte grey palette by solid kind so every room and prop is readable on stand-ins. */
const GREY_BY_KIND: Record<string, number> = {
  floor: 0x6f6f6f,
  platform: 0x7c7c7c,
  step: 0x868686,
  wall: 0x5c5c5c,
  ceiling: 0x454545,
  pillar: 0x8a8a8a,
  plinth: 0x7a7a7a,
  statue: 0x9b9b9b,
  prop: 0x8f8f8f,
  rock: 0x545454,
  void: 0x161616,
};

export interface AreaBlockout {
  areaId: string;
  unit: string;
  name: string;
  group: THREE.Group;
  meshes: THREE.Mesh[];
  lights: THREE.Light[];
  bounds: LayoutArea['bounds'];
}

export interface MechanismVisualRefs {
  tombDoorSlab: THREE.Mesh | null;
  tombDoorBaseY: number;
  pillarsFarDoorLeft: THREE.Mesh | null;
  pillarsFarDoorRight: THREE.Mesh | null;
  pillarsFarDoorBaseX: [number, number];
  mirrors: THREE.Mesh[];
  bridgePlatform: THREE.Mesh | null;
  bridgeBasePos: THREE.Vector3;
  blades: THREE.Mesh[];
  bladeBaseY: number[];
  keyRoomEntrySlab: THREE.Mesh | null;
  keyRoomFarSlab: THREE.Mesh | null;
  keyRoomCeilingSlab: THREE.Mesh | null;
  keyRoomSpikes: THREE.Mesh | null;
  keyRoomKey: THREE.Mesh | null;
  keyRoomBaseY: { entry: number; far: number; ceiling: number; spikes: number };
  scorpionMesh: THREE.Mesh | null;
  sarcophagusLid: THREE.Mesh | null;
  sarcophagusLidBaseX: number;
  burialMaskMesh: THREE.Mesh | null;
  escapeOnlyMeshes: THREE.Mesh[];
  risingSandPlanes: Map<Exclude<EscapeRoomId, 'outside'>, THREE.Mesh>;
}

export class BlockoutScene {
  readonly root = new THREE.Group();
  readonly areas = new Map<string, AreaBlockout>();
  readonly colliders: BoxCollider[];
  readonly colliderHelpersGroup = new THREE.Group();
  readonly holdersGroup = new THREE.Group();
  readonly toolsGroup = new THREE.Group();
  readonly messagesGroup = new THREE.Group();
  readonly refs: MechanismVisualRefs;
  readonly toolMeshes = new Map<ToolId, THREE.Mesh>();
  readonly stats = { triangles: 0, meshes: 0, textureMb: 0, lights: 0 };

  private materials = new Map<string, THREE.MeshStandardMaterial>();
  private disposables: Array<{ dispose(): void }> = [];
  private messageSprites = new Map<string, THREE.Sprite>();
  private hemiLight: THREE.HemisphereLight | null = null;
  private sunLight: THREE.DirectionalLight | null = null;
  private galleryLookSample: GalleryBuildResult | null = null;

  constructor() {
    this.root.name = 'desert-tomb-blockout';
    this.colliders = buildLayoutColliders();
    this.refs = {
      tombDoorSlab: null,
      tombDoorBaseY: 1.6,
      pillarsFarDoorLeft: null,
      pillarsFarDoorRight: null,
      pillarsFarDoorBaseX: [-0.7, 0.7],
      mirrors: [],
      bridgePlatform: null,
      bridgeBasePos: new THREE.Vector3(0, -7.25, -63.3),
      blades: [],
      bladeBaseY: [],
      keyRoomEntrySlab: null,
      keyRoomFarSlab: null,
      keyRoomCeilingSlab: null,
      keyRoomSpikes: null,
      keyRoomKey: null,
      keyRoomBaseY: { entry: -0.2, far: -0.5, ceiling: -0.275, spikes: -0.8 },
      scorpionMesh: null,
      sarcophagusLid: null,
      sarcophagusLidBaseX: 0,
      burialMaskMesh: null,
      escapeOnlyMeshes: [],
      risingSandPlanes: new Map(),
    };

    this.buildAllAreas();
    this.buildIronHolders();
    this.buildToolStandIns();
    this.buildRisingSandStandIns();
    this.buildColliderHelpers();
    this.buildBasicLighting();
    this.computeStats();

    this.colliderHelpersGroup.name = 'blockout-colliders';
    this.colliderHelpersGroup.visible = false;
    this.holdersGroup.name = 'iron-torch-holders';
    this.toolsGroup.name = 'tool-standins';
    this.messagesGroup.name = 'world-messages';

    this.root.add(this.holdersGroup);
    this.root.add(this.toolsGroup);
    this.root.add(this.colliderHelpersGroup);
    this.root.add(this.messagesGroup);
  }

  private getMaterial(kind: string): THREE.MeshStandardMaterial {
    let mat = this.materials.get(kind);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: GREY_BY_KIND[kind] ?? 0x777777,
        roughness: kind === 'void' ? 1.0 : 0.88,
        metalness: 0.05,
      });
      this.materials.set(kind, mat);
      this.disposables.push(mat);
    }
    return mat;
  }

  private makeSolidMesh(area: LayoutArea, solid: LayoutSolid, index: number): THREE.Mesh {
    const [sx, sy, sz] = solid.size;
    const geom =
      solid.shape === 'cylinder'
        ? new THREE.CylinderGeometry(sx / 2, sx / 2, sy, 16)
        : new THREE.BoxGeometry(sx, sy, sz);
    this.disposables.push(geom);

    const mesh = new THREE.Mesh(geom, this.getMaterial(solid.kind));
    mesh.name = `${area.unit}_${index}_${solid.name}`;
    mesh.position.set(solid.centre[0], solid.centre[1], solid.centre[2]);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = (solid.turn_y_deg ?? 0) * DEG2RAD;
    mesh.rotation.x = (solid.tilt_x_deg ?? 0) * DEG2RAD;
    mesh.rotation.z = (solid.tilt_z_deg ?? 0) * DEG2RAD;

    const escapeOnly = Boolean(solid.only_in && solid.only_in.length > 0);
    if (escapeOnly) {
      mesh.visible = false;
      this.refs.escapeOnlyMeshes.push(mesh);
    }

    mesh.userData = {
      standin: true,
      areaId: area.id,
      unit: area.unit,
      solidName: solid.name,
      kind: solid.kind,
      moves: Boolean(solid.moves),
      escapeOnly,
    };

    this.bindMechanismRef(area.id, solid, mesh);
    return mesh;
  }

  private bindMechanismRef(areaId: string, solid: LayoutSolid, mesh: THREE.Mesh): void {
    const n = solid.name;
    if (areaId === '2' && /^Door slab with the socket ring/i.test(n)) {
      this.refs.tombDoorSlab = mesh;
      this.refs.tombDoorBaseY = solid.centre[1];
    } else if (areaId === '4' && /^Far door leaf, left/i.test(n)) {
      this.refs.pillarsFarDoorLeft = mesh;
      this.refs.pillarsFarDoorBaseX[0] = solid.centre[0];
    } else if (areaId === '4' && /^Far door leaf, right/i.test(n)) {
      this.refs.pillarsFarDoorRight = mesh;
      this.refs.pillarsFarDoorBaseX[1] = solid.centre[0];
    } else if (areaId === '4' && /^Bronze mirror on a stand/i.test(n)) {
      this.refs.mirrors.push(mesh);
    } else if (areaId === '5' && /^Stone bridge, no rails/i.test(n)) {
      this.refs.bridgePlatform = mesh;
      this.refs.bridgeBasePos.set(solid.centre[0], solid.centre[1], solid.centre[2]);
    } else if (areaId === '5' && /^Bronze blade \d/i.test(n)) {
      this.refs.blades.push(mesh);
      this.refs.bladeBaseY.push(solid.centre[1]);
    } else if (areaId === '6' && /^Entry door slab/i.test(n)) {
      this.refs.keyRoomEntrySlab = mesh;
      this.refs.keyRoomBaseY.entry = solid.centre[1];
    } else if (areaId === '6' && /^Far door slab/i.test(n)) {
      this.refs.keyRoomFarSlab = mesh;
      this.refs.keyRoomBaseY.far = solid.centre[1];
    } else if (areaId === '6' && /^Spiked ceiling slab/i.test(n)) {
      this.refs.keyRoomCeilingSlab = mesh;
      this.refs.keyRoomBaseY.ceiling = solid.centre[1];
    } else if (areaId === '6' && /^Bronze spikes under the slab/i.test(n)) {
      this.refs.keyRoomSpikes = mesh;
      this.refs.keyRoomBaseY.spikes = solid.centre[1];
    } else if (areaId === '6' && /^Key on the pedestal/i.test(n)) {
      this.refs.keyRoomKey = mesh;
    } else if (areaId === '7' && /^Giant scorpion/i.test(n)) {
      this.refs.scorpionMesh = mesh;
    } else if (areaId === '8' && /^Sarcophagus lid/i.test(n)) {
      this.refs.sarcophagusLid = mesh;
      this.refs.sarcophagusLidBaseX = solid.centre[0];
    } else if (areaId === '8' && /^Gold burial mask/i.test(n)) {
      this.refs.burialMaskMesh = mesh;
    }
  }

  private buildAllAreas(): void {
    for (const area of LAYOUT_AREAS) {
      if (area.id === '7') {
        const gallery = buildGalleryLookSample({ seed: 1 });
        this.galleryLookSample = gallery;
        this.disposables.push(gallery);
        this.refs.scorpionMesh = gallery.scorpionMesh;
        this.root.add(gallery.group);
        this.areas.set(area.id, {
          areaId: area.id,
          unit: area.unit,
          name: area.name,
          group: gallery.group,
          meshes: gallery.meshes,
          lights: [...gallery.lights],
          bounds: area.bounds,
        });
        continue;
      }
      const group = new THREE.Group();
      group.name = `area_${area.id}_${area.unit}`;
      const meshes: THREE.Mesh[] = [];
      area.solids.forEach((solid, idx) => {
        const mesh = this.makeSolidMesh(area, solid, idx);
        group.add(mesh);
        meshes.push(mesh);
      });
      this.root.add(group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group,
        meshes,
        lights: [],
        bounds: area.bounds,
      });
    }
  }

  private buildIronHolders(): void {
    const mat = new THREE.MeshStandardMaterial({ color: 0x2c2c2c, roughness: 0.7, metalness: 0.5 });
    const geom = new THREE.CylinderGeometry(0.05, 0.05, 0.28, 10);
    this.disposables.push(mat, geom);
    for (const h of IRON_TORCH_HOLDERS) {
      const m = new THREE.Mesh(geom, mat);
      m.name = h.id;
      m.position.set(h.position[0], h.position[1], h.position[2]);
      m.userData = { standin: true, areaId: h.areaId, unit: h.unit, holderId: h.id };
      this.holdersGroup.add(m);
    }
  }

  private buildToolStandIns(): void {
    const specs: Array<{ id: ToolId; geom: THREE.BufferGeometry; color: number }> = [
      { id: 'torch', geom: new THREE.CylinderGeometry(0.035, 0.025, 0.55, 10), color: 0x9c7b55 },
      { id: 'prybar', geom: new THREE.BoxGeometry(0.05, 0.04, 0.55), color: 0x70757a },
      { id: 'disc', geom: new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18), color: 0xb89c60 },
      { id: 'brush', geom: new THREE.BoxGeometry(0.07, 0.03, 0.22), color: 0x8f7a60 },
      { id: 'key', geom: new THREE.BoxGeometry(0.05, 0.02, 0.16), color: 0xb89c60 },
      { id: 'mask', geom: new THREE.BoxGeometry(0.24, 0.3, 0.2), color: 0xc2a866 },
    ];
    for (const spec of specs) {
      const mat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.75, metalness: 0.2 });
      this.disposables.push(spec.geom, mat);
      const mesh = new THREE.Mesh(spec.geom, mat);
      const p = INITIAL_TOOL_POSITIONS[spec.id];
      mesh.position.set(p[0], p[1], p[2]);
      mesh.name = `tool_standin_${spec.id}`;
      mesh.visible = spec.id === 'torch' || spec.id === 'prybar' || spec.id === 'disc';
      mesh.userData = { standin: true, unit: 'hands', toolId: spec.id };
      this.toolsGroup.add(mesh);
      this.toolMeshes.set(spec.id, mesh);
    }
  }

  private computeStats(): void {
    let meshes = 0;
    let triangles = 0;
    let lights = 0;
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshes += 1;
        const g = obj.geometry;
        let baseTris = 0;
        if (g.index) baseTris = Math.floor(g.index.count / 3);
        else if (g.attributes.position) baseTris = Math.floor(g.attributes.position.count / 3);
        triangles += obj instanceof THREE.InstancedMesh ? baseTris * obj.count : baseTris;
      } else if (obj instanceof THREE.Light) {
        lights += 1;
      }
    });
    this.stats.meshes = meshes;
    this.stats.triangles = triangles;
    this.stats.textureMb = this.galleryLookSample ? this.galleryLookSample.stats.textureMb : 0;
    this.stats.lights = lights;
  }

  private buildRisingSandStandIns(): void {
    const sandMat = new THREE.MeshStandardMaterial({
      color: 0xa08e72,
      roughness: 0.95,
      metalness: 0.0,
    });
    this.disposables.push(sandMat);

    const roomAreas: Array<{ room: Exclude<EscapeRoomId, 'outside'>; areaId: string }> = [
      { room: 'burial', areaId: '8' },
      { room: 'gallery', areaId: '7' },
      { room: 'keyroom', areaId: '6' },
      { room: 'bridge', areaId: '5' },
      { room: 'pillars', areaId: '4' },
      { room: 'ramp', areaId: '3' },
    ];
    for (const { room, areaId } of roomAreas) {
      const area = this.areas.get(areaId);
      if (!area) continue;
      const w = Math.max(1, area.bounds.max[0] - area.bounds.min[0]);
      const d = Math.max(1, area.bounds.max[2] - area.bounds.min[2]);
      const cx = (area.bounds.min[0] + area.bounds.max[0]) / 2;
      const cz = (area.bounds.min[2] + area.bounds.max[2]) / 2;
      const geom = new THREE.BoxGeometry(w, 0.12, d);
      this.disposables.push(geom);
      const mesh = new THREE.Mesh(geom, sandMat);
      mesh.name = `escape_sand_${room}`;
      mesh.position.set(cx, area.bounds.min[1] - 0.5, cz);
      mesh.visible = false;
      mesh.userData = { standin: true, areaId: '9', unit: 'escape', escapeSandRoom: room };
      this.root.add(mesh);
      this.refs.risingSandPlanes.set(room, mesh);
    }
  }

  private buildColliderHelpers(): void {
    const wallMat = new THREE.MeshBasicMaterial({ color: 0x00cc88, wireframe: true });
    this.disposables.push(wallMat);
    for (const c of this.colliders) {
      if (c.category !== 'wall' && c.category !== 'obstacle') continue;
      const geom = new THREE.BoxGeometry(c.size[0], c.size[1], c.size[2]);
      this.disposables.push(geom);
      const mesh = new THREE.Mesh(geom, wallMat);
      mesh.position.set(c.centre[0], c.centre[1], c.centre[2]);
      mesh.rotation.y = c.turnYRad;
      mesh.name = `col_${c.id}`;
      this.colliderHelpersGroup.add(mesh);
    }
  }

  /** Basic readable lighting for every area (1..9 including 4a) so no room is pitch black on blockout. */
  private buildBasicLighting(): void {
    const hemi = new THREE.HemisphereLight(0xe8e0d5, 0x3b3630, 0.65);
    hemi.name = 'blockout_hemi';
    this.hemiLight = hemi;
    this.root.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1dc, 1.15);
    sun.name = 'blockout_sun';
    sun.position.set(28, 32, 48);
    this.sunLight = sun;
    this.root.add(sun);

    for (const area of LAYOUT_AREAS) {
      const ab = this.areas.get(area.id);
      if (!ab) continue;
      if (area.id === '9' || area.id === '7') continue;
      const cx = (area.bounds.min[0] + area.bounds.max[0]) / 2;
      const cy = Math.min(area.bounds.max[1] - 0.6, area.floor_level + 2.8);
      const cz = (area.bounds.min[2] + area.bounds.max[2]) / 2;
      const range = Math.max(
        14,
        Math.hypot(
          area.bounds.max[0] - area.bounds.min[0],
          area.bounds.max[2] - area.bounds.min[2],
        ) * 0.9,
      );
      const light = new THREE.PointLight(0xffebd2, 1.2, range, 1.2);
      light.name = `blockout_light_${area.unit}`;
      light.position.set(cx, cy, cz);
      ab.group.add(light);
      ab.lights.push(light);
    }
  }

  setShowColliders(visible: boolean): void {
    this.colliderHelpersGroup.visible = visible;
  }

  /** Switch lighting for the Phase 2 step 4 message reading test (bright sunlit camp vs dark unlit tomb entry). */
  setReadingTestLighting(mode: 'default' | 'bright' | 'dark'): void {
    if (mode === 'bright') {
      if (this.hemiLight) this.hemiLight.intensity = 1.05;
      if (this.sunLight) this.sunLight.intensity = 1.65;
      for (const ab of this.areas.values()) {
        if (ab.areaId === '7') continue;
        for (const l of ab.lights) l.intensity = ab.areaId === '1' ? 1.5 : 1.0;
      }
    } else if (mode === 'dark') {
      if (this.hemiLight) this.hemiLight.intensity = 0.06;
      if (this.sunLight) this.sunLight.intensity = 0.04;
      for (const ab of this.areas.values()) {
        if (ab.areaId === '7') continue;
        for (const l of ab.lights) l.intensity = ab.areaId === '2' || ab.areaId === '3' ? 0.0 : 0.2;
      }
    } else {
      if (this.hemiLight) this.hemiLight.intensity = 0.65;
      if (this.sunLight) this.sunLight.intensity = 1.15;
      for (const ab of this.areas.values()) {
        if (ab.areaId === '7') continue;
        for (const l of ab.lights) l.intensity = 1.2;
      }
    }
  }

  /** Sync visible stand-in tool meshes from ToolSystemState. */
  syncTools(tools: ToolSystemState): void {
    for (const id of ALL_TOOL_IDS) {
      const mesh = this.toolMeshes.get(id);
      if (!mesh) continue;
      const state = tools.inventory[id];
      const pos = tools.positions[id];
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.visible =
        state.location === 'camp_crate' ||
        state.location === 'ground' ||
        state.location === 'door_seal_holder' ||
        state.location === 'door_slab_embedded';
    }
  }

  /** Sync every mechanism mesh, collider, and floating world-space message from deterministic simulation state. */
  syncFromMechanisms(m: MechanismState, messages: readonly WorldMessagePlacement[] = []): void {
    // Area 2: tomb door slab grinds 3.2 m down into floor
    if (this.refs.tombDoorSlab) {
      this.refs.tombDoorSlab.position.y = this.refs.tombDoorBaseY - m.tombDoorOpenProgress * 3.2;
    }

    // Area 4: far door leaves slide apart 1.4 m each
    if (this.refs.pillarsFarDoorLeft && this.refs.pillarsFarDoorRight) {
      this.refs.pillarsFarDoorLeft.position.x =
        this.refs.pillarsFarDoorBaseX[0] - m.pillarsFarDoorOpenProgress * 1.4;
      this.refs.pillarsFarDoorRight.position.x =
        this.refs.pillarsFarDoorBaseX[1] + m.pillarsFarDoorOpenProgress * 1.4;
    }

    // Area 4: four mirrors rotate when aligned
    this.refs.mirrors.forEach((mirror, i) => {
      mirror.rotation.y = m.mirrorsAligned[i] ? Math.PI * 0.25 : 0;
    });

    // Area 5: bridge swings up from stowed position into place at y = -3.7, z = -59.75
    if (this.refs.bridgePlatform) {
      const t = m.bridgeSwingProgress;
      this.refs.bridgePlatform.position.set(
        this.refs.bridgeBasePos.x,
        THREE.MathUtils.lerp(this.refs.bridgeBasePos.y, -3.7, t),
        THREE.MathUtils.lerp(this.refs.bridgeBasePos.z, -59.75, t),
      );
      this.refs.bridgePlatform.visible = !m.escapeActive || m.escapeBridgeSegmentsBroken < 5;
    }

    // Area 5: four swinging blades (pendulums; drop into shaft during escape)
    this.refs.blades.forEach((blade, i) => {
      if (m.bladeFallen[i]) {
        blade.position.y = -14.0;
      } else {
        const angle = m.bladeAnglesRad[i] ?? 0;
        blade.position.x = Math.sin(angle) * 2.2;
        blade.position.y = (this.refs.bladeBaseY[i] ?? -2.95) + (1 - Math.cos(angle)) * 1.2;
        blade.position.z = BLADE_Z_POSITIONS[i] ?? blade.position.z;
        blade.rotation.z = angle;
      }
    });

    // Area 6: key room doors, spiked ceiling, and key
    if (this.refs.keyRoomEntrySlab) {
      this.refs.keyRoomEntrySlab.position.y =
        this.refs.keyRoomBaseY.entry - m.keyRoomDoorDropProgress * 2.2;
    }
    if (this.refs.keyRoomFarSlab) {
      this.refs.keyRoomFarSlab.position.y =
        this.refs.keyRoomBaseY.far - m.keyRoomDoorDropProgress * 2.0;
    }
    if (this.refs.keyRoomCeilingSlab) {
      this.refs.keyRoomCeilingSlab.position.y =
        this.refs.keyRoomBaseY.ceiling - m.keyRoomCeilingDropM;
    }
    if (this.refs.keyRoomSpikes) {
      this.refs.keyRoomSpikes.position.y =
        this.refs.keyRoomBaseY.spikes - m.keyRoomCeilingDropM;
    }
    if (this.refs.keyRoomKey) {
      this.refs.keyRoomKey.visible = !m.keyTaken;
    }

    // Area 7: gallery wall torches + scorpion position & defeated tilt
    if (this.galleryLookSample) {
      this.galleryLookSample.setLitTorches(m.galleryTorchesLit);
    }
    if (this.refs.scorpionMesh) {
      this.refs.scorpionMesh.position.set(
        m.scorpionPosition[0],
        m.scorpionPosition[1],
        m.scorpionPosition[2],
      );
      this.refs.scorpionMesh.rotation.z = m.scorpionDefeated ? Math.PI : 0;
    }

    // Area 8: sarcophagus lid slides half its width (0.75 m) & burial mask visibility
    if (this.refs.sarcophagusLid) {
      this.refs.sarcophagusLid.position.x =
        this.refs.sarcophagusLidBaseX + m.sarcophagusLidOpenProgress * 0.75;
    }
    if (this.refs.burialMaskMesh) {
      this.refs.burialMaskMesh.visible = !m.maskLifted;
    }

    // Area 9: escape-only debris & rising sand planes
    for (const em of this.refs.escapeOnlyMeshes) {
      em.visible = m.escapeActive;
    }
    for (const [room, plane] of this.refs.risingSandPlanes.entries()) {
      const level = m.escapeSandLevelM[room];
      plane.visible = m.escapeActive && level > 0.01;
      if (plane.visible) {
        const floorY = room === 'burial' ? -3.5 : room === 'ramp' ? -3.5 : -3.5;
        plane.position.y = floorY + level;
      }
    }

    // Sync collider active flags for opened doors and escape debris
    for (const c of this.colliders) {
      if (c.escapeOnly) {
        c.active = m.escapeActive;
      } else if (c.areaId === '2' && /^Door slab with the socket ring/i.test(c.name)) {
        c.active = m.tombDoorOpenProgress < 0.85;
      } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
        c.active = m.pillarsFarDoorOpenProgress < 0.85;
      } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
        c.active = m.keyRoomDoorDropProgress > 0.35;
      }
    }

    // Sync floating world-space messages (cache sprites by key so live mode does not re-upload textures every frame)
    const wantedKeys = new Set<string>();
    for (const msg of messages) {
      const key = `${msg.thing}|${msg.kind}|${msg.text}|${msg.strongShadow ? 1 : 0}`;
      wantedKeys.add(key);
      let sprite = this.messageSprites.get(key);
      if (!sprite) {
        sprite = createFloatingWordSprite(msg);
        this.messageSprites.set(key, sprite);
        this.messagesGroup.add(sprite);
      } else {
        sprite.position.set(msg.worldPosition[0], msg.worldPosition[1], msg.worldPosition[2]);
      }
    }
    for (const [key, sprite] of this.messageSprites.entries()) {
      if (!wantedKeys.has(key)) {
        this.messagesGroup.remove(sprite);
        if (sprite.material instanceof THREE.SpriteMaterial) {
          sprite.material.map?.dispose();
          sprite.material.dispose();
        }
        this.messageSprites.delete(key);
      }
    }
  }

  dispose(): void {
    for (const sprite of this.messageSprites.values()) {
      this.messagesGroup.remove(sprite);
      if (sprite.material instanceof THREE.SpriteMaterial) {
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
    }
    this.messageSprites.clear();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    this.materials.clear();
  }
}
