import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

describe('Order 398: Scorpion fight & defeat warm-up during Gallery approach', () => {
  function makeHarness() {
    const scene = new THREE.Scene();
    const galleryGroup = new THREE.Group();
    const scorpionRoot = new THREE.Group();
    const burialGroup = new THREE.Group();

    const scorpionTex = new THREE.DataTexture(new Uint8Array([255, 180, 90, 255]), 1, 1);
    const dustTex = new THREE.DataTexture(new Uint8Array([120, 90, 60, 255]), 1, 1);
    const burialTex = new THREE.DataTexture(new Uint8Array([200, 170, 80, 255]), 1, 1);

    const carapaceMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: scorpionTex }),
    );
    carapaceMesh.name = 'scorpion_carapace';

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ map: dustTex, transparent: true }),
    );
    contactShadow.name = 'scorpion_contact_shadow';
    contactShadow.visible = false;
    contactShadow.userData.scorpionFx = true;

    scorpionRoot.add(carapaceMesh, contactShadow);
    galleryGroup.add(scorpionRoot);

    const galleryFloor = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.2, 2),
      new THREE.MeshStandardMaterial(),
    );
    galleryFloor.name = 'gallery_floor';
    galleryGroup.add(galleryFloor);

    const burialSarcophagus = new THREE.Mesh(
      new THREE.BoxGeometry(2, 1, 1),
      new THREE.MeshStandardMaterial({ map: burialTex }),
    );
    burialSarcophagus.name = 'burial_sarcophagus';
    burialSarcophagus.layers.mask = 0;
    burialGroup.add(burialSarcophagus);

    scene.add(galleryGroup, burialGroup);

    const initTexture = vi.fn();
    const observedContactShadowMasks: number[] = [];
    const renderedCameras: THREE.Vector3[] = [];
    const render = vi.fn((_s: THREE.Scene, cam: THREE.Camera) => {
      renderedCameras.push(cam.position.clone());
      if (contactShadow.visible) {
        observedContactShadowMasks.push(contactShadow.layers.mask);
      }
    });

    const prewarmMessageSprite = vi.fn((_msg: any) => true);
    const engine = Object.create(Engine.prototype) as Record<string, any>;
    engine.scene = scene;
    engine.camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
    engine.sampler = { exposure: 1.0 };
    engine.renderer = {
      xr: { enabled: false },
      shadowMap: { autoUpdate: false },
      toneMapping: THREE.NoToneMapping,
      toneMappingExposure: 1.0,
      autoClear: true,
      initTexture,
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      getViewport: (v: THREE.Vector4) => v.set(0, 0, 128, 128),
      setViewport: () => {},
      getScissor: (v: THREE.Vector4) => v.set(0, 0, 128, 128),
      setScissor: () => {},
      getScissorTest: () => false,
      setScissorTest: () => {},
      clear: () => {},
      clearDepth: () => {},
      render,
    };
    engine.applyPointLightCullingFor = vi.fn();
    engine.pointLightPool = { restore: vi.fn() };
    engine.deferredEventCooldown = 0;
    engine.deferredEventTexQueue = [];
    engine.deferredEventTexIndex = 0;
    engine.deferredEventMeshQueue = [];
    engine.deferredEventMeshIndex = 0;
    engine.deferredGalleryEnvPending = false;
    engine.deferredGalleryLightSumPending = false;
    engine.deferredGalleryPostEnvPending = false;
    engine.deferredWarmedMeshes = new WeakSet<THREE.Object3D>();
    engine.deferredUploadedTextures = new WeakSet<THREE.Texture>();
    engine.scorpionWarmupStage = 0;
    engine.scorpionStageQueued = false;
    engine.scorpionPromptIndex = 0;
    engine.postEntryEnqueuedMeshes = new WeakSet<THREE.Object3D>();
    engine.postEntryEnqueuedTextures = new WeakSet<THREE.Texture>();
    engine.scorpionWarmupTexQueue = [];
    engine.scorpionWarmupTexIndex = 0;
    engine.scorpionWarmupMeshQueue = [];
    engine.scorpionWarmupMeshIndex = 0;
    engine.scorpionFightWarmupCam = null;
    engine.burialDefeatWarmupCam = null;
    engine.stereoWarmupRt = null;
    engine.headsetAllAreasWarmed = false;
    engine.lastRoomVisibility = { standingIn: ['pillars'] };
    engine.walkSim = { state: { walker: { z: -30 } } };
    engine.blockout = {
      areas: new Map([
        ['7', { group: galleryGroup }],
        ['8', { group: burialGroup }],
      ]),
      scorpionRig: { root: scorpionRoot },
      prewarmMessageSprite,
    };

    return {
      engine,
      scorpionRoot,
      contactShadow,
      carapaceMesh,
      burialSarcophagus,
      scorpionTex,
      dustTex,
      burialTex,
      initTexture,
      render,
      prewarmMessageSprite,
      observedContactShadowMasks,
      renderedCameras,
    };
  }

  it('does not run before Key Room / Gallery approach, then warms scorpion, contact shadow with WARMUP_LAYER_BIT, fight cue sprites, Gallery, and Burial Door-5 meshes', () => {
    const h = makeHarness();
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, -1.85, -30);

    // Not near Gallery yet -> does nothing
    h.engine.stepDeferredEventWarmup(cam);
    expect(h.initTexture).not.toHaveBeenCalled();
    expect(h.render).not.toHaveBeenCalled();
    expect(h.prewarmMessageSprite).not.toHaveBeenCalled();

    // Enter Gallery approach (z = -74)
    h.engine.lastRoomVisibility = { standingIn: ['gallery'] };
    h.engine.walkSim.state.walker.z = -74;
    cam.position.set(0, -1.85, -74);

    // Order 426: yields to deferredGalleryEnvPending before warming prompts/meshes
    h.engine.deferredGalleryEnvPending = true;
    h.engine.blockout.galleryUnit = {
      getEnvCaptureStats: () => ({ zoneCaptureCount: 0 }),
      prepareEnvCapture: vi.fn(),
    };
    h.engine.stepDeferredEventWarmup(cam);
    expect(h.prewarmMessageSprite).not.toHaveBeenCalled();
    expect(h.engine.blockout.galleryUnit.prepareEnvCapture).toHaveBeenCalledTimes(1);
    h.engine.deferredGalleryEnvPending = false;
    h.engine.deferredEventCooldown = 0;

    // Order 426: warms strictly 1 prompt sprite per idle slice (not all 8 in 1 frame)
    h.engine.stepDeferredEventWarmup(cam);
    expect(h.prewarmMessageSprite).toHaveBeenCalledTimes(1);
    expect(h.engine.deferredEventCooldown).toBe(1);

    // Run remaining slices (respecting cooldown = 1) until all stages finish
    for (let i = 0; i < 80; i++) {
      h.engine.stepDeferredEventWarmup(cam);
    }

    // Fight cue sprites warmed (including the torch-ward / pry-bar fight cue with exact torch|leftBehind key)
    expect(h.prewarmMessageSprite).toHaveBeenCalledTimes(8);
    const torchCueCall = h.prewarmMessageSprite.mock.calls.find(
      (c: any[]) => c[0]?.text === 'Hold your lit torch in hand to drive it back; strike with the pry bar.',
    );
    expect(torchCueCall?.[0]?.thing).toBe('torch');
    expect(torchCueCall?.[0]?.kind).toBe('leftBehind');

    // All 3 textures uploaded once each via initTexture, with dustTex FIRST (Stage 0 contact shadow)
    expect(h.initTexture).toHaveBeenCalledTimes(3);
    expect(h.initTexture.mock.calls[0]?.[0]).toBe(h.dustTex);
    expect(h.initTexture.mock.calls.map((c: any[]) => c[0])).toEqual(
      expect.arrayContaining([h.scorpionTex, h.dustTex, h.burialTex]),
    );

    // scorpion_contact_shadow was rendered with WARMUP_LAYER_BIT (1 << 30) set and restored afterwards
    expect(h.observedContactShadowMasks.length).toBeGreaterThan(0);
    expect((h.observedContactShadowMasks[0]! & (1 << 30)) !== 0).toBe(true);
    expect(h.contactShadow.visible).toBe(false);
    expect((h.contactShadow.layers.mask & (1 << 30)) === 0).toBe(true);

    // Both fight camera (z = -96) and burial defeat camera (z = -102.5) were used,
    // with Area 7 Gallery (Stage 1, z = -96) warmed BEFORE Area 8 Burial (Stage 2, z = -102.5)
    expect(h.renderedCameras.some((p) => Math.abs(p.z - -96.0) < 0.01)).toBe(true);
    expect(h.renderedCameras.some((p) => Math.abs(p.z - -102.5) < 0.01)).toBe(true);
    expect(h.renderedCameras[h.renderedCameras.length - 1]!.z).toBeCloseTo(-102.5, 2);

    // All 4 meshes rendered strictly 1 mesh per slice (4 separate renders)
    expect(h.render).toHaveBeenCalledTimes(4);

    // All meshes tracked as warmed; further calls are no-ops
    expect(h.engine.scorpionWarmupStage).toBe(3);
    const renderCountBefore = h.render.mock.calls.length;
    h.engine.stepDeferredEventWarmup(cam);
    expect(h.render.mock.calls.length).toBe(renderCountBefore);

    // If a late hero GLB mesh arrives on scorpionRoot, it is paused while scorpionEmerged === true
    // and picked up once not in active fight.
    const lateHeroMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshStandardMaterial(),
    );
    lateHeroMesh.name = 'scorpion_telson_mesh';
    h.scorpionRoot.add(lateHeroMesh);
    h.engine.walkSim.state.mechanisms = { scorpionEmerged: true };
    h.engine.stepDeferredEventWarmup(cam);
    expect(h.render.mock.calls.length).toBe(renderCountBefore);
    h.engine.walkSim.state.mechanisms = { scorpionEmerged: false };
    h.engine.deferredEventCooldown = 0;
    h.engine.stepDeferredEventWarmup(cam);
    expect(h.render.mock.calls.length).toBe(renderCountBefore + 1);
  });

  it('Order 426: enqueuePostEntryEventWarmup skips scorpion meshes so scorpion_chelicera never links during Bridge', () => {
    const h = makeHarness();
    const chelicera = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.3, 0.3),
      new THREE.MeshPhysicalMaterial({ name: 'scorpion_chelicera_chitin_pbr' }),
    );
    chelicera.name = 'scorpion_chelicera_jaw_L';
    h.scorpionRoot.add(chelicera);

    h.engine.enqueuePostEntryEventWarmup(h.scorpionRoot.parent);
    const queuedNames = h.engine.deferredEventMeshQueue.map((e: any) => e.mesh.name);
    expect(queuedNames).not.toContain('scorpion_chelicera_jaw_L');
    expect(queuedNames).not.toContain('scorpion_carapace');
    expect(queuedNames).toContain('gallery_floor');
  });
});
