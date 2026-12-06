// Key room, look round 1: shapes and light that follow the approved picture S07 (staging in code, stand-in).
// The firelight is taken from the gallery's recipe (config/look.json `galleryLighting.flameColorLinear`, read by
// src/world/gallery/lighting.ts) and the cobweb thread colour from the gallery's polish (GALLERY_POLISH).
// Pure Three.js, deterministic, no outside file, no bpy.

import * as THREE from 'three';
import { GALLERY_LIGHTING_CONFIG } from '../gallery/lighting';
import { GALLERY_POLISH } from '../gallery/polish';
import { KEYROOM_BOUNDS, KEYROOM_DOORS, KEYROOM_GEAR_RECESS, KEYROOM_INNER_BACK_Z, KEYROOM_LINING, KEYROOM_PEDESTAL, KEYROOM_TORCHES } from './spec';

/** The gallery's fire colour (linear RGB), taken as it stands for the two wall torches of the key room. */
export const KEYROOM_LOOK_FIRE_LINEAR: readonly [number, number, number] = GALLERY_LIGHTING_CONFIG.flameColorLinear;

/** The gallery's cobweb thread colour in full firelight (linear RGB). */
export const KEYROOM_LOOK_COBWEB_LINEAR: readonly [number, number, number] = GALLERY_POLISH.cobwebColor;

/**
 * How the key room's surfaces are set this round. Verdigris is a crust on the bronze, not bare metal, and the
 * room has no reflection capture: at the metalness of bare bronze the green parts draw as black shapes.
 */
/** The right wall torch's flame (look round 17: the right wall's stone is darker away from it). */
const KR_RIGHT_FLAME = (KEYROOM_TORCHES.find((t) => t.wallNormal[0] < 0) ?? KEYROOM_TORCHES[0]).flamePos;

export const KEYROOM_LOOK = {
  /** Lift on the torches' light (fires.kinds.wallTorch gives 3.6): the still measured a third darker than S07. */
  /**
   * Round 4: 3.2 with `fireDecay` 2.6 and a fire body of 1.0 m (round 3: 5.6, 3.5): the wall behind a torch stood
   * white. The pool round a flame is broad in S07; the shade comes from what stands in the light's way.
   */
  /** Look round 6 (the lead: flat; spread 13.7 against S07's 20.0): 6.6 with `fireDecay` 3.0, a fire body of 0.8 m and a bounce of 0.1: bright by the flames, dark a few steps off. */
  // look round 8 (S07: the pedestal's top the brightest stone; measured 48 against a wall patch of 91): a larger fire
  // body and a gentler fall, so the stone beside a fire stands less far above the stone a few steps off
  // look round 10 (the lead: one even tan; S07: a dark room lit by two torches, a fast falloff): a steeper fall, a smaller fire body, less thrown back
  // look round 13 (with the right torch's own shade and the soot the frame stood at L 26.6 against S07's 32.2): 12.3 before
  // look round 14 (the stone made deeper and the slab's underside shaded: whole frame L 28.8 against S07's 32.2): 19.3 before
  torchLift: 23.6,
  patinaMetalness: 0.22,
  patinaRoughness: 0.62,
  /** Cool grey-tan over the Blender-made ochre stone (the far wall's face toward the gallery only, since round 5). */
  stoneTint: 0x9aa0cc,
  /**
   * Look round 5. The room's stone, its base colours in linear RGB, set whole: no picture lies under them (the
   * Blender-made speckled ochre map is taken off the copies), and every mark the shader makes on them (tone of a
   * block, beds, blotches, grain, pits, stains, soot, dust) only darkens. None stands above the hall's limestone
   * ([0.291, 0.261, 0.221] its slabs, [0.363, 0.332, 0.281] its plinths). The warmth comes from the fires.
   */
  stoneBase: {
    // look round 6 (the lead: flat and pinkish; S07: sandstone): less blue and green in every one; none is raised
    // look round 9 (the lead: flat brown; S07: pale warm sandstone)
    // look round 12 (the lead: clean beige; S07: darker ochre-brown, stained and sooty; a dark dusty floor)
    // look round 13 (chroma 24.8 against S07's 23.5; the left third 22.6 against 17.5): greyer, the same weight ([0.262, 0.207, 0.15] and [0.028, 0.0228, 0.018] before)
    // (S07's stone lies yellower than ours: a* 7 to 9 against 13 to 15 on the left wall and the flags: less red)
    // look round 14 (the lead: pale grey-tan; S07: warm golden-brown; back wall L 60 C 33 against S07's 48 and 38): deeper and yellower ([0.232, 0.178, 0.114] before)
    wall: [0.222, 0.16, 0.086],
    // look round 7 (S07: the floor dark brown under the pale block)
    // look round 14 (S07: a dark worn floor): darker and browner ([0.0238, 0.0238, 0.021] before)
    // look round 15 (the lead: a bright floor): [0.015, 0.0136, 0.0109] before
    floor: [0.015, 0.0136, 0.0109], // ([0.011, 0.01, 0.008] tried: right of the block L 35.2 against S07's 46.1) // (second pass: the flags still drew pale: [0.0192, 0.0174, 0.014])
    // look round 14 (the lead: a heavy sooty sill): [0.18, 0.14, 0.1] before
    shelf: [0.17, 0.125, 0.075], // look round 16 (a grey beam; S07: the wall's own stone, sooted on top): [0.125, 0.1, 0.078] before
    slab: [0.22, 0.18, 0.135],
    // look round 7 (S07: a pale block with a light top; a dark doorway recess)
    // look round 9 (the lead: pale yellow, no texture; S07: the walls' own sandstone, rough)
    // look round 10 (S07: the pedestal's top the palest stone, L 73.5 by code; ours 43)
    // look round 11 (top L 52.6 against 73.5): paler by a quarter
    // look round 14 (the block's front, the floor's middle patch: L 29.5 against S07's 33.8): [0.19, 0.145, 0.095] before
    // look round 16 (the block's front, the floor's middle patch: L 45.0 against S07's 33.8 once the blotches were evened): [0.225, 0.172, 0.112] before; the top keeps its pale (`pedestalTopLift`)
    pedestal: [0.158, 0.121, 0.079],
    door: [0.17, 0.128, 0.083], // second pass (the frame's middle right L 34.7 against 48.4): [0.12, 0.09, 0.058] // look round 16 (the frame's middle L 30.4 against 46.2): [0.075, 0.056, 0.036] before // look round 15 (the lead: a pale back wall; S07: the door a dark slab): [0.2, 0.15, 0.1] before
  } as Readonly<Record<'wall' | 'floor' | 'shelf' | 'slab' | 'pedestal' | 'door', readonly [number, number, number]>>,
  /** The bottom of the joints between the walls' facing blocks: dark. */
  /** Look round 6 (joints as form, not as drawn lines): the stone's own colour in shade, not ink (round 5: 0x130f0b; 0x5c452c drew as orange lines by the fires: the joints take no shade). */
  // look round 10 (the lead: thick black drawn lines; S07: thin soft joints with depth): the stone in deep shade
  // look round 12 (the lead: crisp pale joints; S07: deep joints): with the stone's sheen off the joints stood paler than the blocks: darker (0x21170e before)
  // look round 13 (the joints drew as red lines brighter than the shaded stone beside them): darker, less red (0x1c130c before)
  // look round 15 (the lead: drawn dark joints; 0x201910 drew orange lines in the slab's shadow): the joints now stand in the slab's and the bank's
  // shadow as the stone does (index.ts), so they can be nearer the stone's own colour: 0x1a1510 before
  // (0x2a1f15, shaded, drew black lines: a joint in the stone's own shade wants about two fifths of the stone's colour)
  jointTint: 0x3a2d1d, // look round 16 (the lead: soft even joints; S07: deep dark joints; back wall 9.05 % of pixels darker than their surround against our 2.49): 0x625036 before
  // look round 14: 0x2a1f15 tried: the joints drew as orange lines by the fires (they take no shade); kept
  /** Dust lying in the floor's joints (S07): paler than the flags. */
  floorDustTint: 0x130e09, // look round 15 (shaded with the flags, 0x1e160e drew no joint at all): about half the dusty flag's colour
  /** Grey clay stills: the two fires' light, white, at this share of full (so the form reads and nothing burns out). */
  clayLight: 0.22,
  /** The lead's ruling of 7:07 PM, Dec 4: S07's key spans nearly half the pedestal's top (the layout's 0.36 m is two fifths). */
  // look round 15 (the lead's ruling: the key's scale 1.61; 6.4 % of the frame's width against S07's 11.8): 1.2 before
  keyScale: 1.61,
  /** Dark sea-green over the bronze sheet for the spikes, the key and the gears made in code. */
  patinaTint: 0x4f9a8e,
  /** Drifted sand and fallen stone: a shade under the floor's, so heaps do not read as plaster. */
  sandColor: 0x857c62,
  /** Hanging dust: radius of a grain (m) and its additive colour. */
  moteRadiusM: [0.0022, 0.0055] as readonly [number, number],
  moteColor: 0x8a6a42,
  moteOpacity: 0.34,
  /** Look round 7 (S07: webs as soft grey sheets): the sheets' colour and their densest opacity. */
  webSheetColor: 0x8a867e,
  // look round 9: the sheets stood as pale panes over the cogs; thinner
  webSheetOpacity: 0.26,
  /** Look round 11: the gilded bronze of the way in, seen from the bridge. */
  entryGiltColor: 0xc08a34,
  /** Look round 7: the torches' brackets and bowls, dark bronze (linear). */
  bracketBronzeLinear: [0.46, 0.25, 0.1] as readonly [number, number, number],
  /**
   * Look round 11 (the lead: a pale cross-shaped peg; S07: an iron bracket holding a tall wrapped torch, in dark
   * iron): bracket, shaft and bound head are one mesh, one material; these are its colours by part (linear).
   */
  // look round 19 (the right-edge holder: at 0.05 the wall plate drew pale lilac and at 0.16 the shaft bright tan, a hand's width
  // from their own fire; S07: a dark iron bracket, a dark brown cone): iron 0.05, 0.043, 0.038 and wood 0.16, 0.095, 0.05 before
  // (tried at preview size: iron 0.016, 0.014, 0.012 left the plate mid grey; wood 0.055, 0.03, 0.015 a shade light)
  torchIronLinear: [0.006, 0.0055, 0.005] as readonly [number, number, number],
  torchWoodLinear: [0.042, 0.022, 0.011] as readonly [number, number, number],
  torchClothLinear: [0.42, 0.33, 0.22] as readonly [number, number, number],
  // look round 11 (the fit camera stands 1.6 m from the right torch; its flame measured 33.9% of the frame's height against S07's 17.0%)
  flameScale: 1.2,
  /** Look round 5 (S07: a tall flame): foot radius and height of the flame's core and of its outer body, before `flameScale` (round 4: 0.038 by 0.16, 0.068 by 0.28). */
  // look round 10 (the lead: small and pale; S07: a tall orange flame, blue at its foot)
  // look round 16 (the lead: a tall thin spindle; S07: a broad torn flame, 0.41 as wide as tall): [0.026, 0.27], [0.044, 0.43] before
  flameCore: [0.054, 0.27] as readonly [number, number],
  flameOuter: [0.1, 0.42] as readonly [number, number],
  /** The flame's colours on this unit's own copies of the shared plume materials: yellow-white at the heart (S07). */
  flameCoreHex: [0xffe9a8, 0xffb648, 0xff7a14] as readonly [number, number, number],
  /** A flame is brighter than the stone it lights: the core's and the outer body's colours times these (before the picture's tone curve). */
  flameGain: [3.6, 3.4] as readonly [number, number],
  /** Look round 5: the plume's crest across its card (a floor and a span; the shared plume has 0.30 and 0.62). */
  flameCrest: [0.38, 0.74] as readonly [number, number],
  /** Look round 5: where across its card the plume's sides fall away (the shared plume has 0.45 to 1.0): a narrower flame. */
  flameSide: [0.08, 0.96] as readonly [number, number],
  /** Look round 5: the share of the card's height at which the flame begins (the torch's head stands at about 0.23 of it). */
  flameRoot: [0.17, 0.26] as readonly [number, number],
  /** Look round 5: how much higher on its card the pale core begins than the outer body (the blue root shows under it). */
  flameCoreRootLift: 0.18,
  /** Look round 5 (S07): the blue of the flame's root, linear. It is fire: it goes out with the flame. */
  flameRootBlueLinear: [0.06, 0.2, 0.9] as readonly [number, number, number],
  /** Hanging dust before the far door: number of soft puffs, the opacity of one, and the share of the fire colour. */
  doorHazePuffs: 34,
  // look round 15 (the lead: a pale back wall; found by a ray from the fit eye: the pale wash right of the door, L 69 to 78 where S07 has 40, is this haze, not the stone): 0.058 before
  doorHazeOpacity: 0.012, // look round 20 (the lead's ruling: the far door dark aged stone; its middle and foot stood at L 69 and 77 under the veil against S07's 40 and 34; now 38 and 41 at preview): 0.065 before // look round 14 (the frame's middle C 22 against S07's 35: a pale veil before the back wall): 0.075 before
  doorHazeShare: 0.85,
  /** Lift (linear RGB) on the baked dark bronze of the key and the gear pair, toward S07's lit green crust. */
  heroPatinaLift: [1.3, 1.5, 1.2] as readonly [number, number, number],
  /** The same for the key alone: S07 shows it the brightest green thing in the room. */
  // look round 7 (the lead: dark and lost against the wall; S07: the frame's hero, bright verdigris, lit)
  // look round 11 (the lead: a small dark key that hardly shows; S07: read at once)
  // look round 12 (the lead: small and green; S07: a bronze key): warmer, the crust less
  // look round 13 (the lead: pale gold; S07: verdigris green): the crust again, darker than round 11's
  // look round 15 (the key, larger now, drew mint-pale: L 70.7 against S07's 50.9): [2.3, 2.7, 1.6] before
  keyPatinaLift: [1.2, 1.5, 1.0] as readonly [number, number, number],
  /**
   * Where a torch's light sits in its own fire: out from the wall and up from the head (m). It stays below the
   * slab's underside at rest (-1.2): 0.16 m up it stood above that plane and the underside and the spikes went black.
   */
  /**
   * A fire is a body, not a point: stone nearer than this to a torch's fire takes d²/(d²+r²) of the point light's
   * strength (m), so the wall behind a torch glows and does not burn out to white. Look round 6: the share is
   * d^p/(d^p+r^p) with p the fires' own `fireDecay`, so the light is level within the fire's body at any decay.
   */
  // look round 9 (S07: a warm pool on the wall round each flame): a smaller body, so the stone by a fire is brighter
  // look round 11 (S07: the wall's pool by the torch L 46.4, the frame's middle 46.2: the light carries farther and
  // burns less at the wall): a larger body and a fall nearer a bare point's
  fireBodyRadiusM: 1.3,
  /** Look round 7: the bowl's shade under each fire, as the slope (y of the way from the fire, -1 straight down) between which it fades. */
  // look round 8: the torches are plain cones (S07), no bowl under the fire: nothing is hidden below it
  // look round 13 (S07: the wall and the flags under the right wall's tall torch stand dark; ours L 38.4 against 17.8 there):
  // the tall wrapped head of the right wall's torch stands under its own flame; the far wall's small torch keeps none
  bowlShade: [-0.92, -0.5] as readonly [number, number],
  /**
   * How fast the torches' light falls with distance (the power of the distance; 2 is a bare point) and where it
   * ends (m). S07's room is bright by its two flames and dark a few steps off. No light is added.
   */
  // look round 7 (the lead: one flat orange-tan; S07: a dark room): the fall-off stays steep; the right wall's large
  // torch throws more and the far wall's small torch less (forms.ts, torch.lightShare)
  // look round 12 (the lead: bright and even; S07: a dark room lit by two flames): a steeper fall, brighter by the fire (2.4 before)
  // look round 13 (the back wall by the door L 37 against S07's 48 while the stone by the right torch stood equal: the light carries farther in S07; the dark now comes from the torch's own shade and the soot): 2.7 before
  fireDecay: 2.45,
  fireReachM: 7.5,
  /**
   * Look round 3. The two fires' light thrown back by the wall of the way in (its stone stands 0.75 m before the
   * slab's front face, which no fire can reach: both stand behind its plane). The wall is taken as six patches
   * (three side by side, two high, of its 4 m by 3 m); each gives back this share of what the two fires throw on it.
   * No lamp: it is worked out from the two fires alone, carries their colour and goes out with them.
   */
  // look round 13 (the frame's share under L 20 stood at 35.2 % against S07's 32.3 %, mean L 29.9 against 32.2): 0.03 before
  // look round 14 (the frame under L 10: 19.0 % against S07's 14.3; the spikes' shadow halves L 12.8 against 15.8): 0.12 before; within ruling A's 0.45
  wallBounceReflectance: 0.15,
  /** Shafts of the right torch's light in the hanging dust: where each ends and how wide it is there (m). */
  // look round 11 (the lead: broad pale streaks, like scratches on glass; soft shafts or none): none. Round 9's four
  // broad ones ended at [-0.2, -3.3, -69.6], [-1.6, -2.9, -69.3], [-2.3, -2.3, -68.4] and [0.6, -3.4, -69.9].
  // look round 12 (the lead: dusty shafts of light across the back; they are the room's, drawn in every view):
  // three broad soft shafts from the right torch's fire down across the back door; a sheet seen on edge fades out
  // (materials.ts), so no shaft shows as a line from anywhere in the room
  // look round 13 (the lead: one flat pale wedge; S07: slanting rays through dust): four narrow rays, not three broad (a fifth stood 83 triangles over the limit of 35,000)
  // ones ([-0.35, -3.3, -69.85, 1.1], [0.45, -2.7, -69.95, 0.9], [-1.1, -3.0, -69.6, 1.0] before)
  // look round 14 (the lead: two hard pale rays; S07: one soft hazy shaft from the upper right): one broad shaft of ten
  // sheets (four narrow rays of four before: [-0.2, -3.4, -69.9, 0.42], [0.55, -2.9, -69.95, 0.3], [-0.9, -3.2, -69.7, 0.36], [-1.6, -3.45, -69.2, 0.3])
  // look round 15 (the lead: no shafts of dusty light; S07: three broad soft shafts fanning from the right torch): three of six sheets (one of ten before)
  shaftTargets: [
    // (second pass: the three lay over one another right of the door as one pale wash, L 74 in a box where S07 has 40: narrower, fanned wider, thinner)
    // look round 17 (the lining, a trial; S07: dust in falling light in the tall recess): the first ends on the lining's
    // face left of the recess, the second falls into the recess to its floor ([-1.0, -2.4, -69.95, 0.32], [-0.1, -3.1, -69.95, 0.4] before)
    [-1.0, -2.4, -69.36, 0.32],
    [0.05, -3.4, -69.85, 0.44],
    [0.5, -3.5, -69.2, 0.36],
  ] as ReadonlyArray<readonly [number, number, number, number]>,
  /** Sheets the one shaft is made of, turned about its line. */
  shaftSheets: 6,
  /** Look round 12: how much fuller a shaft is than the haze over the floor (the two lie in one mesh, one material). */
  shaftGain: 2.3, // look round 17 (the frame's middle right L 29.7 against S07's 48.4): 2.0 before //
  /** Look round 12: a sheet of lit dust seen on edge fades out between these (the cosine of its slope to the eye). */
  shaftEdgeFade: [0.1, 0.62] as readonly [number, number],
  // look round 13 (the frame's middle: ours C 19.8 against S07's 35.0): the lit dust more of the fire's colour ([0.8, 0.55, 0.3] before)
  shaftColorLinear: [0.8, 0.44, 0.18] as readonly [number, number, number],
  shaftOpacity: 0.042, // look round 15: 0.058 before (0.085 and 0.072 tried: the floor's right patch rose to L 51.1 and 49.6 against S07's 38.8)
  /** Look round 9: a shaft's width where it leaves the fire (m). */
  shaftStartM: 0.28, // look round 15 (three shafts lay over one another by the torch as one pale blot): 0.4 before
  /** Look round 9 (S07: haze over the floor): level sheets of lit dust over the flags: heights over the floor (m) and their fullness beside a shaft's. */
  floorHazeM: [0.1, 0.24, 0.4] as readonly number[],
  // look round 12 (the lead: a pale smooth floor; S07: a dark dusty floor): the haze lay over every flag as a pale film (1.1 before)
  floorHazeGain: 0.3, // look round 15: 0.3 before (the shafts' fullness is raised; the haze over the flags is not)
  /** Look round 9 (S07: sand at the walls' feet): its colour (linear), how far from a wall it lies (m), its share. */
  // look round 15 (the sand at the back wall's foot drew as a pale shelf, L 78 in a box where S07 has 40): [0.34, 0.26, 0.155] and 0.85 before
  footSandLinear: [0.15, 0.115, 0.07] as readonly [number, number, number],
  footSandReachM: 0.42,
  footSandShare: 0.45, // look round 16 (drew as a pale kerb along the wall): 0.7 before
  /** Look round 9: the share of the fires' light the lying key hides from the pedestal's top right under it. */
  keyShadowShare: 0.85,
  /** Look round 5: sand trickling from the slab's two ends (S07): where each stream falls (x, z) and how wide it is (m). */
  sandStreams: [
    // look round 13 (the lead: S07 has streams of falling sand at the slab's ends; ours drew as pale bars): half as wide
    // and (the thin ones drew as ruled pale lines from slab to floor): the four nearest the way in are left out, the
    // four that stay are broad and soft and thin out before the floor (geometry.ts)
    // look round 15 (the lead: no falling sand; S07: soft veils of sand at the slab's two ends): broader (0.09 to 0.12 before), the right ones just off the slab's end (0.85, 0.87 before: they fell among the last spikes)
    // look round 16 (found by a ray: the left streams stood as a flat grey sheet before the recess's post; S07: thin streaks): 0.16, 0.18, 0.24, 0.3 wide before
    [-2.04, -67.8, 0.07],
    [-2.07, -68.75, 0.08],
    [0.95, -67.9, 0.13],
    [0.96, -68.9, 0.15],
  ] as ReadonlyArray<readonly [number, number, number]>,
  /** How much fuller a stream of sand is than a ray through dust (the two lie in one mesh, one material). */
  // look round 11 (the lead: pale streaks across the frame): fainter
  // look round 13 (the lead: S07 has streams of falling sand at the slab's ends; ours hardly show): 0.9 before
  // look round 15 (the lead: no falling sand): 1.6 before
  sandStreamGain: 2.8, // second pass 4.5 (the near left stream still stood as a pale panel before the recess's post) // look round 16 (the left streams drew as a flat grey sheet before the recess): 6.0 before
  /** The spikes' bronze (linear RGB over the bronze sheet): bare brown metal, verdigris crust, pale streaks. */
  /** Round 4: dark aged bronze, almost black-green, matt; dull pale verdigris in streaks only (S07). */
  spikeBronzeLinear: [0.075, 0.055, 0.032] as readonly [number, number, number],
  /**
   * Look round 10 (S07: dark needles of bronze under green patina, a pale line down each): the crust is worn off
   * in streaks that run down a spike, and the dark metal shows there. Worked out in the metal's shader from the
   * place on the spike (no picture, no file): cells a metre across and along, and the share of the crust's colour
   * left where it is worn through. Only on the spikes (metal at the bank's height under the slab); it is colour, not light.
   */
  spikeWear: { acrossPerM: 58, alongPerM: 3.2, bareShare: 0.22, edge: [0.41, 0.59] as readonly [number, number] },
  /** Look round 5 (S07): a spike darkens toward its tip by this share. */
  // look round 11 (the lead: bright green; S07: dark green-black bronze): darker toward the tip, a duller crust
  spikeTipDark: 0.48,
  /** Look round 6 (S07: dull verdigris with one line of sheen; round 5's film had 10.3% green against S07's 2.9%): greyer, darker crust, a smoother skin. */
  // look round 7 (the lead: matte bronze with verdigris, lighter, no white glints)
  // look round 10 (S07's lit side measures L 56.5; ours 34.7): a paler crust; the shade comes from the bank
  // look round 12 (the lead: pale green; S07: dark verdigris-bronze): a darker, duller crust
  // look round 13 (the lead: dark; S07: dark green-black needles; ours' green share 22.0 % of the bank's box against 14.0): a darker crust ([0.5, 1.3, 2.9] and [0.6, 1.2, 2.0] before)
  // look round 14 (the lead: paler; S07: dark green-black): deeper, less of the red ([0.3, 0.8, 1.75], [0.7, 1.35, 1.9] and the tip's [1.1, 1.5, 1.6] before)
  // look round 15 (the lead: bright green cones with flat shading; S07: dark teal metal with a narrow sheen): [0.1, 0.45, 0.86] and [0.3, 0.8, 1.1] before
  // second pass ([0.06, 0.27, 0.45], [0.22, 0.52, 0.66]: the bank's green share fell to 4.6 % against S07's 14.0)
  // third pass (the back rows drew black, lit half L 30.7 against S07's 59.1): greyer and fuller, less blue; the metal's share back down
  // look round 16 (the lead: bright green toys; S07: dark teal under the warm light, pale streaks): bluer and darker
  // second pass (green pixels' mean sRGB 53, 73, 35 against S07's 58, 72, 44: too yellow a green under the warm light): [0.07, 0.33, 0.56] and [0.2, 0.55, 0.78] before
  // look round 17 (lit half L 37.7 against S07's 59.1): paler ([0.085, 0.27, 0.72], [0.24, 0.5, 0.95], the tip's share 0.6 and the metal's 0.38 before)
  spikeVerdigrisLinear: [0.115, 0.35, 0.85] as readonly [number, number, number],
  spikeStreakLinear: [0.33, 0.62, 1.05] as readonly [number, number, number],
  /** Look round 15: the gears' and the other made bronze's crust and streaks, apart from the spikes' (they shared them, and the niche's near-black share rose from 45.4 to 69.2 % when the spikes went dark; S07's gears: L 32.2, green 3.0 % of the niche's box): greyer, paler. */
  // look round 16 (the lead: green; S07: brown iron under a dull green crust, green 3.0 % of the niche box against our 11.9)
  // second pass (green pixels' mean sRGB 74, 86, 32 against S07's 65, 74, 47; L 41.3 against 32.2): duller, darker, bluer under the warm light ([0.42, 0.5, 0.44] and [0.7, 0.82, 0.7] before)
  gearVerdigrisLinear: [0.28, 0.32, 0.72] as readonly [number, number, number],
  gearStreakLinear: [0.5, 0.58, 0.9] as readonly [number, number, number],
  /** Look round 13 (the lead: rusty streaks and pale sharp tips, as S07 shows): the rust and the point's colour (over the bronze sheet). */
  spikeRustLinear: [0.34, 0.15, 0.05] as readonly [number, number, number],
  spikeTipLinear: [0.3, 0.55, 0.7] as readonly [number, number, number],
  // look round 10 (S07: a small bright highlight down each lit side)
  spikeRoughness: 0.28, // look round 15: 0.33 before
  /** Look round 10 (S07: dark needles with a bright line down the lit side): bronze under its crust, so its body is dark and its sheen carries the light. */
  spikeMetalness: 0.3, // look round 17 (lit half L 33.2 against S07's 59.1; the crust is bluer now, so less metal no longer turns it yellow-green): 0.5 before // // look round 15: 0.5 before (0.72 and 0.6 tried: the rows turned from the fire drew black)
  /**
   * Look round 4. The bank of spikes stops the fires' light as a thing in the room does (the scene draws no shadow
   * maps): the dense part of the bank is taken as a box under the slab (this deep, set in this far from the
   * slab's edges) and a fire's light falls by exp(-density x the length of its way through the box). No light is
   * added: it only takes away, and with both fires out nothing changes.
   */
  bankDepthM: 0.55,
  bankInsetM: 0.35,
  /** Look round 10: the same at the slab's front edge (the way in's side): the front row stands before the bank, in the right torch's light. */
  bankInsetFrontM: 0.72,
  // look round 7: 45 slender spikes stop far less than round 4's 153 (0.8 a metre; inset to the closer field)
  // look round 10: 78 spikes, closely set
  bankDensityPerM: 0.6, // look round 15 (80 spikes in a narrower bank; the back rows drew black): 1.6 before
  /** The same on the spikes themselves (a spike deep in the bank stands in its neighbours' shadow). */
  bankSelfDensityPerM: 0.7, // look round 17 (near-black 17 % of the frame's middle against S07's 2: the bank's far rows): 1.3 before // look round 16 (the back rows drew black; S07's stand dark teal): 9.0 before // (look round 15: 5.0 tried, no change by the measure; kept)
  /** Bronze behind the left wall's face (the gears in their recess) keeps this share of the fires' light. */
  // look round 11 (the lead: bright gears in a lit recess; S07: dark gears deep in a dark niche): 0.8 before
  // look round 12 (S07: two big bronze gears seen in the recess; ours' green L 16.4 against 32.2)
  // look round 17, the lead's note of 8:21 PM (larger and nearer, under a stronger far fire, the wheels drew gold: L 53
  // against S07's 32): 0.9 before
  // look round 18 (the lead: the wheels overbright): 0.6 before, and its fade moved from inside the recess to just outside the recess's mouth (addBronzeShade).
  // The nearer wheel's box, median L: 7 at 0.5, 24 at 0.6 (S07's wheels: 12); the wheels' light falls steeply under 0.6, so small steps only
  bronzeRecessShare: 0.55,
  /**
   * The room's motes and hanging dust are drawn for a walker in or at the room: they fade between these two
   * distances from the eye (m), so none shows as a speck through the doorway from the bridge (the lead's note).
   */
  moteFadeM: [6.0, 8.5] as readonly [number, number],
  /** Look round 3: the gears' crust beside the spikes' (S07's gears are a paler, greyer green in the fire). */
  /** Look round 7 (S07: two dark bronze cogs): the share of a cog left bare of crust, and its colour's lift. */
  // look round 12 (the lead: green; S07: bronze gears; green share of the niche 23.5 % against S07's 3.0)
  gearBare: 0.9,
  // look round 9 (the lead: mint-bright; S07: dark bronze with verdigris)
  // look round 10 (the lead: pale; S07: dark patinated bronze)
  // look round 12 (the lead: green; S07: bronze): the bare metal warm and lit, the crust in patches
  // look round 14 (the gears drew gold; S07: dark verdigris): [2.0, 1.5, 0.75] before
  gearCrustLift: [0.95, 1.18, 0.8] as readonly [number, number, number],
  /**
   * Look round 19 (the lead: the wheels less orange, more oxidized green bronze). The two wheels' own crust, apart
   * from the key's rays (which keep gearBare, gearVerdigrisLinear, gearStreakLinear and gearCrustLift): less metal
   * left bare, a darker and less red crust. S07's wheels, the lit 40 % of their box: L 28.0, a 2.8, b 17.6; round
   * 18's: L 40.3, a 11.7, b 28.6 (0.9 bare, the gears' crust and lift).
   */
  wheelBare: 0.45,
  // tried at preview size: [0.2, 0.3, 0.6] (bright, full green; green share of the niche's box 22.7 %) and [0.08, 0.12, 0.26] (dull, 12.2 %)
  wheelVerdigrisLinear: [0.14, 0.215, 0.44] as readonly [number, number, number],
  wheelStreakLinear: [0.27, 0.38, 0.62] as readonly [number, number, number],
  wheelCrustLift: [0.95, 1.18, 0.8] as readonly [number, number, number],
  /**
   * The hewn face of the room's stone, worked out in the surface's shader in world space (no picture, no file):
   * cells a metre of the three sizes of mark, how deep the marks stand (m), and the shares of colour that the
   * blotches, the grain and the pits take.
   */
  hewnFreq: [1.3, 3.1, 7.0] as readonly [number, number, number],
  // look round 11 (the lead: smooth tan card; S07: rough, pitted blocks): deeper working and pocks in the height (no speckle in the colour)
  // look round 12 (S07: weathered faces): deeper still (0.014 before)
  // look round 13 (the lead: less stylised; fine contrast 6.5 and 9.3 against S07's 2.7 and 5.2): shallower (0.026 before)
  hewnDepthM: 0.11, // third pass 0.085 (the walls take the relief the pedestal's sides had) // second pass 0.07 // look round 16 (smooth; S07: rough): 0.048 before // look round 14 (the lead: smooth; S07: rough): 0.024 before
  /** Look round 16 (the lead: pale and foggy; the soft dark blotches read as fog lying on every face): how much of the blotches' swing is left about their middle; the stone's mean colour stays. */
  hewnBlotchSwing: 0.45,
  hewnBlotch: 0.7, // look round 16 (the lead: pale and foggy): 0.5 tried (the darks went: whole L 34.1 against S07's 32.2, the walls paler); kept at 0.7, the blotches half as broad (shader)
  // look round 10 (the lead: the same leopard speckle on every block; S07: no repeated speckle, large soft stains): no pits, no pocks, a faint grain
  // look round 13 (S07: mottled faces; ours stood as clean cards between ruled joints): 0.16 before
  hewnGrain: 0.48, // look round 16: 0.38 before // look round 14 (the lead: smooth; S07: rough): 0.2 before
  // look round 9 (the lead: smooth, like plastic; S07: pitted and stained faces)
  // look round 12 (the lead: clean beige blocks; S07: weathered, stained): fine pits again, in broad soft patches, a quarter of round 9's share
  hewnPit: 0.03, // look round 14 (the lead: black speckles): 0.1 before
  /** Round 4: beds of the stone lying level (strata) and stains running down: shares of colour. */
  hewnStrata: 0.2, // look round 16 (S07: level beds and chisel lines show in the blocks): 0.1 before
  hewnStain: 0.66,
  /** Look round 4: dust on what faces up (the pedestal's top, the shelf, ledges, the flags): its most, and its lift. */
  hewnDust: 0.7,
  hewnDustLift: 8.6,
  /** Look round 15 (the lead: a bright floor of clean tiles; S07: a dark worn floor): the share of that dust that lies on the floor's flags (the pedestal's and the sill's tops keep theirs). */
  floorDustShare: 0.42, // third pass 0.3 (floor's left L 33.9 against 39.3); second pass 0.4 (floor's middle L 44.6 against 33.8) // look round 16 (in drifts now; the floor's middle L 42.7 against 33.8 at 0.5)
  /** Look round 15 (the lead: a pale back wall; back wall L 64 against S07's 48, the wall right of the door 78 against 40): the back wall's stone darker, as a share of its colour left. Colour, not light: it stays when the fires are out. */
  /** Look round 17 (the lining, a trial; S07: a tall dark recess in the back wall with dust in falling light): the stone inside the recess, behind the lining's face, darker, as a share of its colour left. Colour, not light: a named approximation; it stays when the fires are out. */
  recessShare: 0.55,
  /** Look round 17 (the lead: a darker right wall, bright only near its torch; L 46 against S07's 28): the right wall's stone darker away from its torch, as a share of its colour left, whole within `nearM` of the flame and at its least from `farM`. Colour, not light: a named approximation; it stays when the fires are out. */
  rightWallShare: { share: 0.37, nearM: 0.1, farM: 1.1 }, // (0.5, 0.5, 1.7 gave L 34.2; 0.32, 0.05, 0.9 left 31 % of the frame's lower right near-black) // second pass (L 34.2 against 28.3 at 0.5, 0.5, 1.7)
  backWallShare: 0.47, // look round 18 (the lead: the back wall overbright; L 58 against S07's 48): 0.8 before // // the lead's note of 8:21 PM (the far torch in its slot: its light stands in the lining's plane and no longer falls on the lining's face; L 38 against 48 at 0.3): 0.3 before // // look round 17 (L 65 beside the far torch against 48): 0.5 before // look round 16: 0.58 before // (0.72 tried: the wall right of the door stayed at L 71 to 74)
  /**
   * Look round 5: the soot stain on the ledge under the gears (S07), made in the stone's shader so it has no edge:
   * its middle and half sizes on the ledge's top (m; the ledge is KEYROOM_FORMS.shelf, top at y -2.68), and the
   * share of the stone's colour it takes at its darkest.
   */
  ledgeSoot: { centerXZ: [-2.6, -68.825] as readonly [number, number], halfXZ: [0.42, 1.08] as readonly [number, number], topY: -2.68, share: 0.93 },
  /** Round 4: soot and grime inside the gear recess (share of the stone's colour left). */
  recessSoot: 0.11,
  /** Look round 6 (S07, the kit): soot on the stone above each fire: the share of the stone's colour it takes at its darkest, how high it reaches and how wide it is (m). */
  // look round 16 (the frame's top right L 14.6 against S07's 35.0: S07's wall over the right torch is lit, not black): 0.88 and 1.6 m before
  fireSoot: { share: 0.5, reachM: 1.0, halfM: 0.8 },
  /** Look round 6 (S07: dark corners): grime where two faces of the room meet (its corners, the foot of its walls, under its ceiling): the share of the stone's colour it takes at its darkest and how far it reaches (m). It only darkens. */
  cornerGrime: { share: 0.62, reachM: 1.15 }, // look round 16 (the frame's bottom right L 40.8 against S07's 17.8; S07: deep brown at the walls' feet): 0.5 and 0.9 m before // // look round 14 (the floor's far left L 19.7 against 33.6): 0.8 before
  /** Look round 12 (S07: sooty stone, dark overhead): soot on the walls' upper courses, ragged, from this height up to that (m), as a share taken off. It is a stain: it stays when the fires are out. */
  // look round 14 (the top quarter L 30.5 against S07's 24.8; its far left 15.7 against 8.1, its far right 42.8 against 35.0): 0.74 before
  wallSoot: { share: 0.7, fromY: -2.05, toY: -1.2 }, // look round 14: a little higher up (from -2.3 before): the walls' middle L 41 to 43 against S07's 46 to 48
  /** Look round 13 (S07: the recess's wall stands darker and greyer than the others; ours L 30.7 against 22.0 by the way in): soot and grime on the left wall's own face, ragged, as a share taken off. A stain: it stays when the fires are out. */
  leftWallSoot: 0.5, // second pass 0.3 // look round 16 (the left wall's middle L 31.3 against S07's 22.0): 0.05 before
  /** Look round 13: the colour of soot over the stone's own (only darkens; most where the stone is darkest). */
  sootCool: [0.74, 0.9, 1.0] as readonly [number, number, number],
  /**
   * Look round 12 (the lead: a pale smooth floor, a clean room; S07: dark dusty stone). Found by code: with the floor's
   * colour set to nothing the flags still drew at L 31: the pale film was the fires' sheen on the stone, not its colour.
   * Dry dusty sandstone has next to none: the share of the sheen that is left.
   */
  stoneSheen: 0.2,
  /** Look round 12: the stain on the slab's end by the recess (see the shader): from this x full to that x none (m), and its share. */
  // look round 13 (the patch over the recess L 22.9 against S07's 30.6): shorter (from -2.1 to -0.6, 0.82 before)
  slabEndShade: { fromX: -1.95, toX: -1.0, share: 0.9 }, // look round 14 (top far left): to -1.3 and 0.86 before
  /**
   * Look round 13 (S07: the slab's front a pale worn face lit warm, its underside dark; ours' front measured 9.5 L
   * under). No fire reaches the front (both stand behind its plane): only what the way in's wall throws back lights
   * it. The front's own stone is taken paler (a cleaner face than the walls', which are sooted); it is worn: a dark ragged lower edge, stains running down from its top, broad soft patches.
   * All of it is colour on the slab's own stone, not light: an approximation, and it stays when the fires are out.
   */
  /**
   * Look round 14 (the top quarter L 27.2 against S07's 24.8; found by projection: the pale sheet in the frame's upper
   * right is the slab's underside beside the right torch, which stands 0.4 m off its end and 0.1 m under it). Soot on
   * the underside toward that torch, as a share taken off between these x: colour, not light: an approximation, it
   * stays when the fires are out.
   */
  slabUnderRight: { fromX: -0.5, toX: 0.6, share: 0.5 },
  // look round 15 (the lead: a dark flat ceiling plane, its front face does not show; S07: a pale lit front face over a dark underside): lift 2.2, edgeShare 0.65, runShare 0.5, patchShare 0.42, underShare 0.5 before
  slabFront: { lift: 2.4, edgeM: 0.11, edgeShare: 0.25, runShare: 0.38, patchShare: 0.3, pitShare: 0, reliefGain: 3.0, underShare: 0.8, underRelief: 0.35 }, // look round 17 (the lead: one thick rough beam; the frame's top middle L 32.7 against S07's 19.8): lift 3.0, relief 2.2 and the underside's 0.15 before // // look round 14: no pits (0.28 before); the underside in its own shade (new)
  /** Look round 12 (S07: a rough-hewn pitted block): pits in the pedestal's own stone only (round 10: none on the walls), as a share of colour taken. */
  // look round 13 (the lead: black sponge-like speckles): 0.6 before
  /** Look round 16 (the lead: a smooth box; S07: a rough block with a pale worn top): the pedestal's stone worked rougher (the hewn slope times this), its top's colour lifted (colour, not light: a named approximation). */
  pedestalRelief: 1.0,
  pedestalTopLift: 1.75,
  pedestalPit: 0, // look round 14 (the lead: the speckles gone): 0.28 before
  /** Look round 7 (S07: dark overhead): soot on what faces down (the ceiling, the slab's underside), as a share taken off. */
  // look round 9 (the lead: the spikes hang in a dark void; S07: the slab's underside lit warm by the fires)
  // look round 10 (the lead: near black under the slab)
  ceilingSoot: 0.5,
  /** Look round 3: pocks a thumb wide (S07's stone is pitted): how deep they stand in the hewn height (share). */
  hewnPock: 0.02, // look round 14 (the lead: black speckles): 0.08 before
  // look round 12 (S07: warm orange on the wall a torch stands on, a pool about it): the light stands farther off its wall (0.3 before)
  fireLightOutM: 0.5,
  fireLightUpM: 0.02,
  /** Round 3: the key stands on its ray tips and bit, leaning back (S07). Round 2 laid it flat (0) on the lead's word. Radians from flat. */
  // look round 9 (the lead's ruling): the key lies on the pedestal's top
  // look round 14 (the lead's ruling: the bow may stand up, so that it reads as S07's spoked ring seen nearly round)
  keyLeanRad: 1.2,
  /**
   * The far wall's face toward the gallery (the gallery unit has no wall at this end: from its aisle the eye saw
   * past the room to the sky, and the raised far door hung in the open). Set false to leave it out.
   */
  galleryFaceWall: true,
  /** Cobweb threads: opacity in the still. */
  // look round 12 (S07: cobwebs in the corners and the recess): 0.06 before
  cobwebOpacity: 0.26, // look round 16 (S07: cobwebs over the gears and in the corners): 0.16 before // look round 14 (the lead: cobwebs, as S07's): 0.11 before
  /**
   * Look round 20 (the lead's ruling on the far door, S07): dark aged stone with a faint shallow relief and no
   * stamped bright outline. `baseLinear` is the face's stone (round 19: stoneBase.door, a pale slab); the relief is a
   * picture of shade only (createFarDoorReliefTexture): cut lines `grooveShade` darker, their lit lip `lipLift`
   * lighter, worn away in places (`wear`), under streaks and a dark foot. `rimSnapM`: the slab's rim within this of
   * the box's side stands on the side (geometry.ts).
   */
  farDoor: {
    baseLinear: [0.2, 0.15, 0.1] as readonly [number, number, number],
    grooveShade: 0.6,
    jointShade: 0.55,
    lipLift: 0.14,
    wear: 0.6,
    streakShade: 0.16,
    footShade: 0.22,
    rimSnapM: 0.05,
    size: [256, 512] as readonly [number, number],
  },
  /**
   * Look round 21 (a trial; the lead's brief: the far doorway's own inner stone faces wash out as the walker leaves by
   * torchlight, and the stone meets the carved face abruptly). Only the doorway's two reveals and its head are
   * touched: x within the opening, y under its head, z from `roomZ` (the carved surround's room-side face) to
   * `galleryZ` (the far wall's gallery side); the floor and every other face are left as they were. Two things:
   *  - their stone: the reveals in the far wall's thickness carried the gallery's pale block stone (the mesh is
   *    `keyroom_far_wall_gallery_face`), unshaded. They take the room's wall stone (`stoneBase.wall`, the block
   *    stone's own joints kept), aged, darker toward the carved face: the colour's share falls from the tall recess's
   *    own (`recessShare`) at `roomZ` to `deepShare` at `faceZ` (the installed carved exit's face: the door's z, less
   *    the loader's 0.08 m recess, plus half its 0.88 depth) and stays there behind it;
   *  - the far wall torch's light: the scene draws no shadow maps, and that torch lights the right reveal squarely
   *    through the solid lining between its slot and the tall recess, as it lights the recess's own right side.
   *    `farTorchShare` is the share of it kept on those faces, a named approximation standing in for the light the
   *    lining would let round it (MEASURED at the walker's eye, half size: whole, the reveal drew L 56 to 69, paler
   *    than the recess's side beside it; taken wholly away it drew black, L 6 to 12; at 0.3 it draws L 30 to 33 by
   *    the wall torches, the recess's side beside it within a tenth).
   * No light is added; the far room's fires, the right wall torch, the carried torch and the exposure are untouched.
   */
  farJamb: {
    on: true,
    roomZ: -69.9,
    faceZ: KEYROOM_DOORS.exit.z - 0.08 + (KEYROOM_DOORS.exit.depth * 0.88) / 2,
    galleryZ: KEYROOM_DOORS.exit.z - 0.05,
    deepShare: 0.40,
    farTorchShare: 0.3,
    /**
     * Look round 23 (a trial, one treatment): an aged edge round the far doorway, on this wall's own stone only (the
     * face toward the gallery beside and over the opening, and the doorway's two sides and head from the gallery's
     * edge inward). S07's doorway is rough stone whose edges are worn and darker than the faces; the round 21 jamb
     * drew its sides as flat strips and, with the carried torch a step away, the face beside the opening near white
     * (MEASURED on the return, half size: L 88 within 0.15 m of the opening on the torch's side).
     *  - `widthM`: how far the worn band reaches from the opening's edge at its widest (it is broken by the stone's
     *    grain: between 0.2 and 1.8 of this);
     *  - `share`: the stone's colour kept in the band at the edge itself, `tint` the grime's colour;
     *  - `chipShare`: the colour taken from the nicks along the edge;
     *  - `mottle`: the unevenness given to the doorway's sides (0 = flat);
     *  - `inwardM`: the treatment fades out between these two depths into the doorway, counted from the gallery's
     *    edge, so the room's end of the two sides stands as round 21 left it. The gallery's end of the sides does
     *    show from inside the room (MEASURED on the approach to the doorway, half size, first strength: a strip
     *    of the frame differs, 1.8 to 2.2 % of its pixels by over 12 levels).
     * No light is added or removed, no geometry changes, and nothing beyond `widthM` x 1.8 of the opening changes.
     * First strength tried: widthM 0.12, share 0.42, chipShare 0.5, mottle 0.3 (MEASURED on the return at z -72.0,
     * half size, carried torch: the face within 0.15 m of the opening drew L 56.5 and 53.0 where round 21 drew 63.6
     * and 57.3; by eye the band hardly read against the torch-lit face). This is the second, stronger strength.
     * Third form (the second strength's colour unchanged): `reliefM`, a worked relief within the band and on the
     * doorway's two sides and head, the surface's slope taken from a height as the room's own walls take theirs
     * (the far wall's stone toward the gallery had none: at full size the second strength read as soft smudges on
     * a flat face, by eye); `lip` is the share of that height by which the worn band lies below the face. 0 = off.
     */
    agedEdge: { on: true, widthM: 0.17, share: 0.24, tint: [1.0, 0.84, 0.66], chipShare: 0.65, mottle: 0.45, inwardM: [0.1, 0.17], reliefM: 0.012, lip: 0.5 },
  },
} as const;

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(iz | 0, 2147483647) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

/** Smooth value noise in [-1, 1]; the same point always gives the same value (shared edges stay closed). */
export function keyroomNoise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  let v = 0;
  for (let dz = 0; dz <= 1; dz++) {
    for (let dy = 0; dy <= 1; dy++) {
      for (let dx = 0; dx <= 1; dx++) {
        const w = (dx ? ux : 1 - ux) * (dy ? uy : 1 - uy) * (dz ? uz : 1 - uz);
        v += w * hash3(ix + dx, iy + dy, iz + dz, seed);
      }
    }
  }
  return v * 2 - 1;
}

/**
 * Look round 20: the far door's face as a picture of shade (linear, 1 = the stone as it is): a cut panel border, an
 * inner frame, a ringed disc above the middle, two bands and three short strokes below, all shallow and worn, under
 * rain streaks and a dark foot. Laid over the slab's own 0..1 face (1.0 x 2.0 m). Made in code, the same every time.
 */
export function createFarDoorReliefTexture(): THREE.DataTexture {
  const f = KEYROOM_LOOK.farDoor;
  const [w, h] = f.size;
  const cut = new Float32Array(w * h);
  const line = (d: number, half: number): number => Math.exp(-(d * d) / (half * half));
  const box = (x: number, y: number, hx: number, hy: number): number => {
    const dx = Math.abs(x) - hx;
    const dy = Math.abs(y) - hy;
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
  };
  const seg = (x: number, y: number, ax: number, ay: number, bx: number, by: number): number => {
    const px = x - ax;
    const py = y - ay;
    const ex = bx - ax;
    const ey = by - ay;
    const t = Math.min(1, Math.max(0, (px * ex + py * ey) / (ex * ex + ey * ey)));
    return Math.hypot(px - ex * t, py - ey * t);
  };
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / w - 0.5; // metres across, -0.5..0.5
      const y = ((j + 0.5) / h) * 2 - 1; // metres up, -1..1
      let c = line(box(x, y, 0.4, 0.9), 0.011);
      c = Math.max(c, 0.6 * line(box(x, y, 0.33, 0.83), 0.007));
      const r = Math.hypot(x, y - 0.3);
      c = Math.max(c, 0.9 * line(r - 0.2, 0.009), 0.6 * line(r - 0.135, 0.007), 0.75 * line(r - 0.05, 0.008));
      c = Math.max(c, 0.7 * line(seg(x, y, -0.33, -0.1, 0.33, -0.1), 0.008), 0.55 * line(seg(x, y, -0.33, 0.62, 0.33, 0.62), 0.007));
      for (const sx of [-0.15, 0, 0.15]) c = Math.max(c, 0.6 * line(seg(x, y, sx, -0.62, sx, -0.3), 0.009));
      // worn away in places: the relief is old
      const worn = 0.5 + 0.5 * keyroomNoise3(x * 5.5 + 3.1, y * 5.5 - 1.7, 0.37, 20011);
      cut[j * w + i] = c * (1 - f.wear * Math.min(1, Math.max(0, (worn - 0.35) / 0.4)));
    }
  }
  const data = new Uint8Array(w * h * 4);
  const at = (i: number, j: number): number => cut[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / w - 0.5;
      const y = ((j + 0.5) / h) * 2 - 1;
      const c = cut[j * w + i];
      // the cut's wall toward the light (from the right and above) is a little lighter, the far wall darker
      const slope = (at(i + 1, j) - at(i - 1, j)) * 0.8 + (at(i, j + 1) - at(i, j - 1)) * 0.6;
      const streak = Math.max(0, keyroomNoise3(x * 11 + 0.7, y * 0.9 + 4.2, 1.9, 20023)) * (0.4 + 0.6 * Math.max(0, keyroomNoise3(x * 3.1, y * 2.3, 7.7, 20029) + 0.5));
      const blotch = 0.5 + 0.5 * keyroomNoise3(x * 2.6 - 4.4, y * 2.6 + 1.2, 3.3, 20047);
      const foot = Math.min(1, Math.max(0, (-0.35 - y) / 0.65));
      const rimD = Math.min(0.5 - Math.abs(x), 1 - Math.abs(y));
      const edge = Math.exp(-rimD / 0.045);
      const joint = Math.exp(-(rimD * rimD) / (0.012 * 0.012)); // the dark joint between the slab and the doorway
      let v = (1 - f.grooveShade * c) * (1 + f.lipLift * Math.max(-1, Math.min(1, slope * 2.2)));
      v *= (1 - f.streakShade * Math.min(1, streak * 1.6)) * (0.86 + 0.14 * blotch) * (1 - f.footShade * foot * foot) * (1 - 0.18 * edge) * (1 - f.jointShade * joint);
      const b = Math.round(255 * Math.min(1, Math.max(0, v * 0.92)));
      const o = (j * w + i) * 4;
      data[o] = b;
      data[o + 1] = b;
      data[o + 2] = b;
      data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.name = 'keyroom_far_door_relief';
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export interface RoughBoxOptions {
  readonly seed: number;
  readonly segments: readonly [number, number, number];
  /** Surface wander (m). */
  readonly amp: number;
  /** How far a corner or an edge is knocked back at most (m). */
  readonly chip: number;
  /** Width of the band along an edge that the chipping reaches (m). */
  readonly chipBand: number;
  /** Noise cells per metre. */
  readonly freq: number;
  /** Leave the underside flat and uncut (it stands on the floor). */
  readonly flatBottom?: boolean;
}

/**
 * A hewn stone block: a box, centred on the origin, whose faces wander a little and whose edges and corners
 * are knocked back unevenly. It stays inside the box it is given.
 */
export function createRoughHewnBoxGeometry(w: number, h: number, d: number, o: RoughBoxOptions): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, o.segments[0], o.segments[1], o.segments[2]);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const band = Math.max(1e-4, o.chipBand);
  const near = (half: number, v: number): number => Math.min(1, Math.max(0, 1 - (half - Math.abs(v)) / band));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tx = near(hw, x);
    const tz = near(hd, z);
    const tyTop = y > 0 ? near(hh, y) : 0;
    const tyBot = y < 0 && !o.flatBottom ? near(hh, y) : 0;
    const ty = Math.max(tyTop, tyBot);
    const big = 0.35 + 0.65 * Math.abs(keyroomNoise3(x * o.freq * 0.45 + 9.1, y * o.freq * 0.45 - 3.7, z * o.freq * 0.45 + 5.3, o.seed + 11));
    const fine = 0.5 + 0.5 * keyroomNoise3(x * o.freq * 2.3, y * o.freq * 2.3, z * o.freq * 2.3, o.seed + 23);
    const cut = o.chip * big * (0.55 + 0.45 * fine);
    // edges: where two faces meet; corners: where three meet (cut most)
    const eXZ = tx * tz;
    const eXY = tx * ty;
    const eZY = tz * ty;
    let nx = x - Math.sign(x) * cut * Math.max(eXZ, eXY);
    let ny = y - Math.sign(y) * cut * 0.8 * Math.max(eXY, eZY);
    let nz = z - Math.sign(z) * cut * Math.max(eXZ, eZY);
    // faces wander inward only, so the block keeps to its box
    const wander = o.amp * (0.5 + 0.5 * keyroomNoise3(x * o.freq + 1.3, y * o.freq + 7.9, z * o.freq - 2.1, o.seed));
    if (Math.abs(x) >= hw - 1e-6) nx -= Math.sign(x) * wander;
    if (Math.abs(z) >= hd - 1e-6) nz -= Math.sign(z) * wander;
    if (y >= hh - 1e-6) ny -= wander * 0.6;
    if (o.flatBottom && y <= -hh + 1e-6) ny = -hh;
    pos.setXYZ(i, nx, ny, nz);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/**
 * One slender spike, unit length along -y from y = 0 (scaled in y per instance): a seating collar at the slab,
 * a band a little below it, a long shank and a drawn point, as S07 shows them.
 */
export function createSlimSpikeParts(radialSegments: number): Array<{ geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }> {
  const seg = Math.max(6, radialSegments);
  const at = (y: number): THREE.Matrix4 => new THREE.Matrix4().makeTranslation(0, y, 0);
  return [
    { geometry: new THREE.CylinderGeometry(0.05, 0.043, 0.05, seg, 1), matrix: at(-0.025) },
    { geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.05, seg, 1), matrix: at(-0.16) },
    { geometry: new THREE.CylinderGeometry(0.03, 0.023, 0.6, seg, 1, true), matrix: at(-0.3) },
    { geometry: new THREE.CylinderGeometry(0.023, 0.0015, 0.4, seg, 1, false), matrix: at(-0.8) },
  ];
}

/** A cylinder set between two points (its own axis is +y). */
export function strutMatrix(from: readonly [number, number, number], to: readonly [number, number, number]): { matrix: THREE.Matrix4; length: number } {
  const a = new THREE.Vector3(from[0], from[1], from[2]);
  const b = new THREE.Vector3(to[0], to[1], to[2]);
  const dir = b.clone().sub(a);
  const length = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return { matrix: new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)), length };
}

/** A low heap of drifted sand: the upper half of a ball, flattened, with an uneven foot. Sits on y = 0. */
export function createSandHeapGeometry(rx: number, height: number, rz: number, seed: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    // the foot runs out further on some sides; the crown is soft, not a dome
    const reach = 1 + 0.22 * Math.sin(a * 2 + seed * 0.7) + 0.12 * Math.sin(a * 5 + seed * 1.9);
    const flat = 1 - y; // 0 at the crown, 1 at the foot
    const r = 1 + (reach - 1) * flat;
    const crown = Math.pow(y, 1.6);
    pos.setXYZ(i, x * rx * r, crown * height - 0.004, z * rz * r);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** The look of a green bronze part that stands in this room: a matte crust that takes the firelight. */
export function applyPatinaLook(material: THREE.Material): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  if (material.userData.keyroomPatina) return;
  material.userData.keyroomPatina = true;
  material.metalness = Math.min(material.metalness, KEYROOM_LOOK.patinaMetalness);
  material.roughness = Math.max(material.roughness, KEYROOM_LOOK.patinaRoughness);
  material.needsUpdate = true;
}

/** Applies the patina look to every surface under a root that carries a metal (metalness over 0.5). */
export function applyPatinaLookUnder(root: THREE.Object3D, lift?: readonly [number, number, number]): number {
  let n = 0;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (m instanceof THREE.MeshStandardMaterial && m.metalness > 0.5 && !m.userData.keyroomPatina) {
        applyPatinaLook(m);
        if (lift) m.color.setRGB(m.color.r * lift[0], m.color.g * lift[1], m.color.b * lift[2]);
        n++;
      }
    }
  });
  return n;
}


/**
 * A wall with one doorway, as boxes, with stone laid to the metre (u, v = place / tileM) so a tiled stone set
 * keeps its block size. `z0` is the face toward the gallery, `z1` the back; `pocket` is the housing the raised
 * door slab stands in, proud of the face.
 */
export function createDoorWallGeometry(o: {
  x0: number; x1: number; y0: number; y1: number; z0: number; z1: number;
  doorX: number; doorW: number; doorTopY: number; tileM: number;
  pocket?: { halfW: number; y0: number; y1: number; z: number };
}): THREE.BufferGeometry {
  const boxes: Array<[number, number, number, number, number, number]> = [
    [o.x0, o.doorX - o.doorW / 2, o.y0, o.y1, o.z0, o.z1],
    [o.doorX + o.doorW / 2, o.x1, o.y0, o.y1, o.z0, o.z1],
    [o.doorX - o.doorW / 2, o.doorX + o.doorW / 2, o.doorTopY, o.y1, o.z0, o.z1],
  ];
  if (o.pocket) boxes.push([o.doorX - o.pocket.halfW, o.doorX + o.pocket.halfW, o.pocket.y0, o.pocket.y1, o.pocket.z, o.z0]);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (const [xa, xb, ya, yb, za, zb] of boxes) {
    const g = new THREE.BoxGeometry(Math.abs(xb - xa), Math.abs(yb - ya), Math.abs(zb - za));
    g.translate((xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const base = positions.length / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      positions.push(x, y, z);
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      if (Math.abs(n.getZ(i)) > 0.5) uvs.push(x / o.tileM, y / o.tileM);
      else if (Math.abs(n.getX(i)) > 0.5) uvs.push(z / o.tileM, y / o.tileM);
      else uvs.push(x / o.tileM, z / o.tileM);
    }
    const idx = g.getIndex()!;
    for (let i = 0; i < idx.count; i++) index.push(base + idx.getX(i));
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setIndex(index);
  return out;
}

/** What the slab's own shadow reads each frame: the slab's box and the two fires (place, strength). */
export interface KeyroomSlabShade {
  readonly krSlabMin: { value: THREE.Vector3 };
  readonly krSlabMax: { value: THREE.Vector3 };
  readonly krFireA: { value: THREE.Vector4 };
  readonly krFireB: { value: THREE.Vector4 };
  /** The fires' colour (linear), as their lights carry it. */
  readonly krFireColor: { value: THREE.Color };
  /** 1 while the key lies on the pedestal, 0 once it is taken (its contact shadow goes with it). */
  readonly krKeyOn: { value: number };
}

export function createSlabShade(): KeyroomSlabShade {
  return {
    krSlabMin: { value: new THREE.Vector3() },
    krSlabMax: { value: new THREE.Vector3() },
    krFireA: { value: new THREE.Vector4() },
    krFireB: { value: new THREE.Vector4() },
    krFireColor: { value: new THREE.Color(1, 1, 1) },
    krKeyOn: { value: 1 },
  };
}

/**
 * Look round 21 (a trial), GLSL shared by addSlabShade and addFarJambShade. `krFarJamb`: 1 on the far doorway's own
 * reveals and head (inside the opening, through the wall's thickness), 0 elsewhere; `face` is the surface's own
 * normal toward the eye. `krFarJambShare`: the colour's share there, by depth into the doorway.
 */
const FAR_JAMB_GLSL = (): string => `
float krFarJamb(vec3 p, vec3 face) {
  float inside = step(abs(p.x - ${KEYROOM_DOORS.exit.x.toFixed(3)}), ${(KEYROOM_DOORS.exit.width / 2 + 0.012).toFixed(3)}) * step(p.y, ${(KEYROOM_BOUNDS.floorLevel + KEYROOM_DOORS.exit.height + 0.012).toFixed(3)}) * step(p.z, ${(KEYROOM_LOOK.farJamb.roomZ + 0.004).toFixed(3)}) * step(${(KEYROOM_LOOK.farJamb.galleryZ - 0.004).toFixed(3)}, p.z);
  return inside * max(smoothstep(0.5, 0.8, abs(face.x)), smoothstep(0.5, 0.8, -face.y));
}
float krFarJambShare(vec3 p) {
  float t = clamp((${KEYROOM_LOOK.farJamb.roomZ.toFixed(3)} - p.z) / ${(KEYROOM_LOOK.farJamb.roomZ - KEYROOM_LOOK.farJamb.faceZ).toFixed(3)}, 0.0, 1.0);
  return mix(${KEYROOM_LOOK.recessShare.toFixed(2)}, ${KEYROOM_LOOK.farJamb.deepShare.toFixed(2)}, t * t * (3.0 - 2.0 * t));
}
// 1 for the far wall's torch (x ${KEYROOM_TORCHES[0].flamePos[0].toFixed(2)}), 0 for the right wall's (x ${KEYROOM_TORCHES[1].flamePos[0].toFixed(2)})
float krIsFarTorch(vec4 fire) {
  return 1.0 - step(0.5, fire.x);
}
`;

/**
 * Look round 21 (a trial): the far doorway's reveals on a stone that does not carry the room's shade (the far
 * wall's face toward the gallery: its two doorway sides and its head lie in the key room's doorway). On those faces
 * only (krFarJamb) the stone becomes the room's wall stone, aged (krFarJambShare; the stone's own picture keeps its
 * joints), and the far wall torch's own light is taken away (it would have to pass through the lining). Elsewhere
 * the material draws as before.
 */
export function addFarJambShade(material: THREE.Material, u: KeyroomSlabShade): void {
  if (!KEYROOM_LOOK.farJamb.on || !(material instanceof THREE.MeshStandardMaterial)) return;
  const before = material.onBeforeCompile;
  const beforeKey = material.customProgramCacheKey;
  material.onBeforeCompile = (shader, renderer): void => {
    before.call(material, shader, renderer);
    shader.uniforms.krFireA = u.krFireA;
    shader.uniforms.krFireB = u.krFireB;
    shader.uniforms.krFireColor = u.krFireColor;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKrJambW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvKrJambW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vKrJambW;
uniform vec4 krFireA;
uniform vec4 krFireB;
uniform vec3 krFireColor;
${FAR_JAMB_GLSL()}
float krJambFire(vec4 fire, vec3 nW) {
  vec3 l = fire.xyz - vKrJambW;
  float d = sqrt(max(dot(l, l), 1e-6));
  float fall = 1.0 / max(pow(d, ${KEYROOM_LOOK.fireDecay.toFixed(3)}), 0.01);
  float edge = clamp(1.0 - pow(d / ${KEYROOM_LOOK.fireReachM.toFixed(3)}, 4.0), 0.0, 1.0);
  return ${(1 - KEYROOM_LOOK.farJamb.farTorchShare).toFixed(2)} * krIsFarTorch(fire) * fire.w * clamp(dot(nW, l) / d, 0.0, 1.0) * fall * edge * edge;
}
float krAgeHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float krAgeNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(krAgeHash(i), krAgeHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(krAgeHash(i + vec3(0.0, 1.0, 0.0)), krAgeHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(krAgeHash(i + vec3(0.0, 0.0, 1.0)), krAgeHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(krAgeHash(i + vec3(0.0, 1.0, 1.0)), krAgeHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}
// look round 23: metres from the far doorway's edge, on the face toward the gallery
float krAgeOut(vec3 p) {
  return length(max(vec2(abs(p.x - ${KEYROOM_DOORS.exit.x.toFixed(3)}) - ${(KEYROOM_DOORS.exit.width / 2).toFixed(3)}, p.y - ${(KEYROOM_BOUNDS.floorLevel + KEYROOM_DOORS.exit.height).toFixed(3)}), 0.0));
}
// the worn band (0..1), as the colour takes it
float krAgeWear(vec3 p) {
  float o = krAgeOut(p);
  float i = max(p.z - ${KEYROOM_LOOK.farJamb.galleryZ.toFixed(3)}, 0.0);
  float nearG = 1.0 - smoothstep(${KEYROOM_LOOK.farJamb.agedEdge.inwardM[0].toFixed(3)}, ${KEYROOM_LOOK.farJamb.agedEdge.inwardM[1].toFixed(3)}, i);
  return nearG * (1.0 - smoothstep(0.0, ${KEYROOM_LOOK.farJamb.agedEdge.widthM.toFixed(3)} * (0.2 + 1.6 * krAgeNoise(p * 5.0 + 1.7)), sqrt(o * o + i * i) + 0.03 * (krAgeNoise(p * 37.0 + 11.0) - 0.5)));
}
// the worked height there (about 0..1): rough where worn and on the doorway's sides (side), the worn band a lip lower
float krAgeHeight(vec3 p, float side) {
  float rough = 0.5 * krAgeNoise(p * 9.0 + 2.0) + 0.3 * krAgeNoise(p * 23.0 + 7.3) + 0.2 * krAgeNoise(p * 61.0 - 3.1);
  float w = krAgeWear(p);
  return max(w, side) * rough - ${KEYROOM_LOOK.farJamb.agedEdge.lip.toFixed(2)} * w;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
	{
		// this wall's own back (toward the room, behind the shell) is room-side stone as well: it shows as a sliver round the opening
		float krJ = max(krFarJamb(vKrJambW, normalize(cross(dFdx(vKrJambW), dFdy(vKrJambW)))), step(${(KEYROOM_LOOK.farJamb.galleryZ + 0.002).toFixed(3)}, vKrJambW.z));
		float krJointed = clamp(dot(diffuseColor.rgb, vec3(0.3333)) / max(dot(diffuse, vec3(0.3333)), 1e-4), 0.0, 1.2);
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${KEYROOM_LOOK.stoneBase.wall.map((v) => v.toFixed(4)).join(', ')}) * krJointed * krFarJambShare(vKrJambW), krJ);
	}${
          KEYROOM_LOOK.farJamb.agedEdge.on
            ? `
	{
		// look round 23 (a trial): the aged edge round the far doorway (metres from the opening's edge on the gallery's side)
		float krOut = length(max(vec2(abs(vKrJambW.x - ${KEYROOM_DOORS.exit.x.toFixed(3)}) - ${(KEYROOM_DOORS.exit.width / 2).toFixed(3)}, vKrJambW.y - ${(KEYROOM_BOUNDS.floorLevel + KEYROOM_DOORS.exit.height).toFixed(3)}), 0.0));
		float krIn = max(vKrJambW.z - ${KEYROOM_LOOK.farJamb.galleryZ.toFixed(3)}, 0.0);
		float krD = sqrt(krOut * krOut + krIn * krIn);
		float krNear = 1.0 - smoothstep(${KEYROOM_LOOK.farJamb.agedEdge.inwardM[0].toFixed(3)}, ${KEYROOM_LOOK.farJamb.agedEdge.inwardM[1].toFixed(3)}, krIn);
		float krBroad = krAgeNoise(vKrJambW * 5.0 + 1.7);
		float krFine = krAgeNoise(vKrJambW * 37.0 + 11.0);
		float krWear = krNear * (1.0 - smoothstep(0.0, ${KEYROOM_LOOK.farJamb.agedEdge.widthM.toFixed(3)} * (0.2 + 1.6 * krBroad), krD + 0.03 * (krFine - 0.5)));
		float krChip = krNear * smoothstep(0.52, 0.68, krAgeNoise(vKrJambW * 21.0 + 4.0)) * (1.0 - smoothstep(0.0, ${(KEYROOM_LOOK.farJamb.agedEdge.widthM * 0.6).toFixed(3)}, krD));
		float krSide = krNear * krFarJamb(vKrJambW, normalize(cross(dFdx(vKrJambW), dFdy(vKrJambW))));
		diffuseColor.rgb *= mix(vec3(1.0), vec3(${KEYROOM_LOOK.farJamb.agedEdge.tint.map((v) => v.toFixed(3)).join(', ')}) * ${KEYROOM_LOOK.farJamb.agedEdge.share.toFixed(3)}, krWear) * (1.0 - ${KEYROOM_LOOK.farJamb.agedEdge.chipShare.toFixed(3)} * krChip);
		diffuseColor.rgb *= mix(1.0, ${(1 - KEYROOM_LOOK.farJamb.agedEdge.mottle).toFixed(3)} + ${(2 * KEYROOM_LOOK.farJamb.agedEdge.mottle).toFixed(3)} * krAgeNoise(vKrJambW * 13.0 + 3.0), krSide);
	}`
            : ''
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>${
          KEYROOM_LOOK.farJamb.agedEdge.on && KEYROOM_LOOK.farJamb.agedEdge.reliefM > 0
            ? `
	if (krAgeOut(vKrJambW) < ${(KEYROOM_LOOK.farJamb.agedEdge.widthM * 1.8 + 0.05).toFixed(3)}) {
		// look round 23 (a trial, third form): the stone is worked within the aged edge and on the doorway's sides (slope from a height, world space)
		vec3 krAgeN = inverseTransformDirection(normal, viewMatrix);
		float krAgeSide = (1.0 - smoothstep(${KEYROOM_LOOK.farJamb.agedEdge.inwardM[0].toFixed(3)}, ${KEYROOM_LOOK.farJamb.agedEdge.inwardM[1].toFixed(3)}, max(vKrJambW.z - ${KEYROOM_LOOK.farJamb.galleryZ.toFixed(3)}, 0.0))) * krFarJamb(vKrJambW, normalize(cross(dFdx(vKrJambW), dFdy(vKrJambW))));
		float krAgeE = 0.004;
		float krAge0 = krAgeHeight(vKrJambW, krAgeSide);
		vec3 krAgeG = vec3(krAgeHeight(vKrJambW + vec3(krAgeE, 0.0, 0.0), krAgeSide) - krAge0, krAgeHeight(vKrJambW + vec3(0.0, krAgeE, 0.0), krAgeSide) - krAge0, krAgeHeight(vKrJambW + vec3(0.0, 0.0, krAgeE), krAgeSide) - krAge0) / krAgeE;
		krAgeG -= dot(krAgeG, krAgeN) * krAgeN;
		normal = normalize((viewMatrix * vec4(normalize(krAgeN - ${KEYROOM_LOOK.farJamb.agedEdge.reliefM.toFixed(4)} * krAgeG), 0.0)).xyz);
	}`
            : ''
        }`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
	{
		float krJ = krFarJamb(vKrJambW, normalize(cross(dFdx(vKrJambW), dFdy(vKrJambW))));
		vec3 krNw = inverseTransformDirection(normal, viewMatrix);
		vec3 krGone = krFireColor * krJ * (krJambFire(krFireA, krNw) + krJambFire(krFireB, krNw)) * BRDF_Lambert(material.diffuseColor);
		float krAll = dot(reflectedLight.directDiffuse, vec3(0.3333));
		reflectedLight.directSpecular *= 1.0 - clamp(dot(krGone, vec3(0.3333)) / max(krAll, 1e-5), 0.0, 1.0);
		reflectedLight.directDiffuse = max(reflectedLight.directDiffuse - krGone, vec3(0.0));
	}`,
      );
  };
  material.customProgramCacheKey = (): string => `${beforeKey.call(material)}|keyroom_far_jamb_1${KEYROOM_LOOK.farJamb.agedEdge.on ? '|aged_edge_3' : ''}`;
  material.needsUpdate = true;
}

/**
 * The shadow the hanging slab casts in the two wall torches' light, worked out in the surface's own shader
 * (the scene draws no shadow maps): the way from a point to each fire is tested against the slab's box, and the
 * two fires' own light falls by the share of it that the slab stops. No light is added; with both fires out
 * nothing changes. Look round 3: only the two fires' share is taken away (each fire's light is worked out here
 * as the renderer works it out, and what the slab stops of it is subtracted); until then every light's share was
 * cut by the fires' shadow, which left the slab's front face black wherever a fire stood behind it.
 */
export function addSlabShade(material: THREE.Material, u: KeyroomSlabShade): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  material.onBeforeCompile = (shader): void => {
    shader.uniforms.krSlabMin = u.krSlabMin;
    shader.uniforms.krSlabMax = u.krSlabMax;
    shader.uniforms.krFireA = u.krFireA;
    shader.uniforms.krFireB = u.krFireB;
    shader.uniforms.krFireColor = u.krFireColor;
    shader.uniforms.krKeyOn = u.krKeyOn;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKrWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvKrWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vKrWorld;
uniform vec3 krSlabMin;
uniform vec3 krSlabMax;
uniform vec4 krFireA;
uniform vec4 krFireB;
uniform vec3 krFireColor;
uniform float krKeyOn;
const float KR_FIRE_DECAY = ${KEYROOM_LOOK.fireDecay.toFixed(3)};
const float KR_FIRE_REACH = ${KEYROOM_LOOK.fireReachM.toFixed(3)};
const float KR_BOUNCE_Z = ${KEYROOM_BOUNDS.max[2].toFixed(3)};
const float KR_BOUNCE_SHARE = ${((KEYROOM_LOOK.wallBounceReflectance * (KEYROOM_BOUNDS.width / 3) * (KEYROOM_BOUNDS.height / 2)) / Math.PI).toFixed(4)};
const float KR_BOUNCE_X0 = ${(KEYROOM_BOUNDS.min[0] + KEYROOM_BOUNDS.width / 6).toFixed(3)};
const float KR_BOUNCE_DX = ${(KEYROOM_BOUNDS.width / 3).toFixed(3)};
const float KR_BOUNCE_Y0 = ${(KEYROOM_BOUNDS.floorLevel + KEYROOM_BOUNDS.height / 4).toFixed(3)};
const float KR_BOUNCE_DY = ${(KEYROOM_BOUNDS.height / 2).toFixed(3)};
const float KR_RECESS_X = ${KEYROOM_GEAR_RECESS.innerWallX.toFixed(3)};
const vec2 KR_RECESS_Z = vec2(${KEYROOM_GEAR_RECESS.openingZMin.toFixed(3)}, ${KEYROOM_GEAR_RECESS.openingZMax.toFixed(3)});
const vec2 KR_RECESS_Y = vec2(${KEYROOM_GEAR_RECESS.sillY.toFixed(3)}, ${KEYROOM_GEAR_RECESS.topY.toFixed(3)});
const float KR_BANK_DEPTH = ${KEYROOM_LOOK.bankDepthM.toFixed(3)};
const float KR_BANK_INSET = ${KEYROOM_LOOK.bankInsetM.toFixed(3)};
const float KR_BANK_DENSITY = ${KEYROOM_LOOK.bankDensityPerM.toFixed(3)};
const float KR_FIRE_BODY2 = ${(KEYROOM_LOOK.fireBodyRadiusM * KEYROOM_LOOK.fireBodyRadiusM).toFixed(4)};
float krBoxLen(vec3 p, vec3 q, vec3 bmin, vec3 bmax) {
  vec3 d = q - p;
  vec3 s = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), d));
  vec3 dd = s * max(abs(d), vec3(1e-5));
  vec3 t0 = (bmin - p) / dd;
  vec3 t1 = (bmax - p) / dd;
  vec3 tn = min(t0, t1);
  vec3 tf = max(t0, t1);
  float a = max(max(tn.x, tn.y), max(tn.z, 0.0));
  float b = min(min(tf.x, tf.y), min(tf.z, 1.0));
  return max(b - a, 0.0) * length(d);
}
float krInSlab(vec3 p, vec3 q) {
  return krBoxLen(p, q, krSlabMin, krSlabMax);
}
// what the bank of spikes under the slab lets by of light on its way from q to p (0..1)
float krBank(vec3 p, vec3 q) {
  vec3 bmin = vec3(krSlabMin.x + KR_BANK_INSET, krSlabMin.y - KR_BANK_DEPTH, krSlabMin.z + KR_BANK_INSET);
  vec3 bmax = vec3(krSlabMax.x - KR_BANK_INSET, krSlabMin.y, krSlabMax.z - KR_BANK_INSET);
  return exp(-KR_BANK_DENSITY * krBoxLen(p, q, bmin, bmax));
}
// look round 9: what the key lying on the pedestal's top hides of the light right under it (0..1): its ring
// and its shank, soft at the rim (the key's place: KEYROOM_PEDESTAL, look.ts keyScale)
float krKeyShadow(vec3 p) {
  vec2 q = p.xz - vec2(${KEYROOM_PEDESTAL.center[0].toFixed(3)}, ${KEYROOM_PEDESTAL.center[2].toFixed(3)});
  float s = ${KEYROOM_LOOK.keyScale.toFixed(3)};
  float ring = abs(length(q - vec2(-0.121, 0.0) * s) - 0.075 * s) - 0.045 * s;
  vec2 a = vec2(-0.07, 0.0) * s;
  vec2 b = vec2(0.17, 0.0) * s;
  vec2 pa = q - a;
  float h = clamp(dot(pa, b - a) / dot(b - a, b - a), 0.0, 1.0);
  float shank = length(pa - (b - a) * h) - 0.02 * s;
  float d = min(ring, shank);
  return (1.0 - smoothstep(-0.004, 0.03, d)) * (1.0 - smoothstep(0.004, 0.03, abs(p.y - ${KEYROOM_PEDESTAL.topY.toFixed(3)})));
}
float krHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float krNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(krHash(i), krHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(krHash(i + vec3(0.0, 1.0, 0.0)), krHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(krHash(i + vec3(0.0, 0.0, 1.0)), krHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(krHash(i + vec3(0.0, 1.0, 1.0)), krHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}
// pocks a thumb wide, thick in places and thin in others (0..1)
float krPock(vec3 p) {
  float small = smoothstep(0.66, 0.82, krNoise(p * 71.0 + 5.0)) * smoothstep(0.34, 0.66, krNoise(p * 4.1 + 2.0));
  float large = smoothstep(0.7, 0.84, krNoise(p * 29.0 + 9.0)) * smoothstep(0.5, 0.8, krNoise(p * 2.3 + 6.0));
  return max(small, large);
}
// behind the left wall's face, in the gear recess, light comes only through the recess's opening (0..1)
float krRecess(vec3 p, vec3 from) {
  if (p.x > KR_RECESS_X - 0.03) return 1.0;
  vec3 d = from - p;
  vec3 c = p + d * ((KR_RECESS_X - p.x) / max(d.x, 1e-4));
  float a = smoothstep(KR_RECESS_Z.x - 0.05, KR_RECESS_Z.x + 0.05, c.z) * (1.0 - smoothstep(KR_RECESS_Z.y - 0.05, KR_RECESS_Z.y + 0.05, c.z));
  float b = smoothstep(KR_RECESS_Y.x - 0.05, KR_RECESS_Y.x + 0.05, c.y) * (1.0 - smoothstep(KR_RECESS_Y.y - 0.05, KR_RECESS_Y.y + 0.05, c.y));
  return a * b;
}
// the hewn face of the stone: broad tool marks, a finer tooth, pits (height, about 0..1)
float krHewn(vec3 q) {
  vec3 p = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * q;
  return 0.55 * krNoise(p * ${KEYROOM_LOOK.hewnFreq[0].toFixed(1)}) + 0.3 * krNoise(p * ${KEYROOM_LOOK.hewnFreq[1].toFixed(1)} + 7.3) + 0.15 * krNoise(p * ${KEYROOM_LOOK.hewnFreq[2].toFixed(1)} - 3.1) - ${KEYROOM_LOOK.hewnPock.toFixed(2)} * krPock(p);
}
// one fire's light thrown back by the wall of the way in, on this point: the wall as six patches (three side
// by side, two high), each lit by the fire as it stands to it (the bare square of the distance, as light
// travels), each giving back the stone's share (slope at the wall, slope here, the square of the distance)
float krWallLit(vec4 fire, vec3 q) {
  vec3 f = q - fire.xyz;
  float ff = max(dot(f, f), 0.09);
  return fire.w * clamp(f.z * inversesqrt(ff), 0.0, 1.0) / ff;
}
float krWallBounce(vec4 fireA, vec4 fireB, vec3 nW) {
  float sum = 0.0;
  for (int i = 0; i < 6; i++) {
    vec3 q = vec3(KR_BOUNCE_X0 + KR_BOUNCE_DX * float(i / 2), KR_BOUNCE_Y0 + KR_BOUNCE_DY * float(i - 2 * (i / 2)), KR_BOUNCE_Z);
    // what the two fires throw on this patch (zero with both out), and what of it the slab and the recess let by
    float e = (krWallLit(fireA, q) + krWallLit(fireB, q)) * (1.0 - smoothstep(0.0, 0.3, krInSlab(vKrWorld, q))) * krRecess(vKrWorld, q) * krBank(vKrWorld, q);
    vec3 v = q - vKrWorld;
    float vv = max(dot(v, v), 1e-6);
    vec3 l = v * inversesqrt(vv);
    sum += e * clamp(l.z, 0.0, 1.0) * clamp(dot(nW, l), 0.0, 1.0) / (vv + ${((KEYROOM_BOUNDS.width / 3) * (KEYROOM_BOUNDS.height / 2) / Math.PI).toFixed(4)}); // a patch is a face, not a point: its area over pi stands with the square of the distance
  }
  return sum * KR_BOUNCE_SHARE;
}
// one fire's light on this point as the renderer works it out (a point light: strength, slope, distance), and
// in keep the share of it that arrives: what the slab does not stop, less near the fire's own body
${KEYROOM_LOOK.farJamb.on ? FAR_JAMB_GLSL() : ''}
float krFireLight(vec4 fire, vec3 nW, out float keep) {
  vec3 l = fire.xyz - vKrWorld;
  float d2 = max(dot(l, l), 1e-6);
  float d = sqrt(d2);
  float fall = 1.0 / max(pow(d, KR_FIRE_DECAY), 0.01);
  float edge = clamp(1.0 - pow(d / KR_FIRE_REACH, 4.0), 0.0, 1.0);
  keep = (1.0 - smoothstep(0.0, 0.3, krInSlab(vKrWorld, fire.xyz))) * (pow(d2, 0.5 * KR_FIRE_DECAY) / (pow(d2, 0.5 * KR_FIRE_DECAY) + pow(KR_FIRE_BODY2, 0.5 * KR_FIRE_DECAY))) * krRecess(vKrWorld, fire.xyz) * krBank(vKrWorld, fire.xyz);
  // look round 7: the torch's own bowl stands under its flame and shades what lies below it (a cone under the fire)
  keep *= mix(1.0, smoothstep(${KEYROOM_LOOK.bowlShade[0].toFixed(2)}, ${KEYROOM_LOOK.bowlShade[1].toFixed(2)}, -l.y / d), step(0.5, fire.x)); // the right wall's torch (x 1.3) alone
  ${KEYROOM_LOOK.farJamb.on && KEYROOM_LOOK.farJamb.farTorchShare < 1 ? `// look round 21 (a trial): the share of the far wall's torch kept on the far doorway's reveals (the lining stands between)
  keep *= 1.0 - ${(1 - KEYROOM_LOOK.farJamb.farTorchShare).toFixed(2)} * krIsFarTorch(fire) * krFarJamb(vKrWorld, normalize(cross(dFdx(vKrWorld), dFdy(vKrWorld))));` : ''}
  return fire.w * clamp(dot(nW, l) / d, 0.0, 1.0) * fall * edge * edge;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
	{
		// stone is not one colour: blotches a hand wide, a grain, dark pits
		// (the place is turned and bent first, so no mark follows the room's axes)
		vec3 krP = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * vKrWorld;
		krP += 0.12 * vec3(krNoise(krP * 2.0), krNoise(krP * 2.0 + 17.0), krNoise(krP * 2.0 + 31.0));
		// look round 14 (the lead: smooth, like tiles; S07: rough mottled blocks): both taken to their ends (the sums
		// of soft noise lay near their middle, so a face drew as one colour), and a finer grain with them
		float krBlotch = smoothstep(0.28, 0.72, 0.6 * krNoise(krP * 2.1 + 11.0) + 0.4 * krNoise(krP * 5.2 + 4.0));
		float krGrain = smoothstep(0.3, 0.7, 0.45 * krNoise(krP * 4.2 + 3.0) + 0.3 * krNoise(krP * 9.5 + 8.0) + 0.25 * krNoise(krP * 23.0 + 15.0));
		float krPit = smoothstep(0.62, 0.82, krNoise(krP * 70.0 + 5.0)) * smoothstep(0.3, 0.8, krNoise(krP * 4.6 + 2.0)); // look round 9: pits small, in broad soft patches (they stood as blots a hand wide)
		krPit = max(krPit, 0.4 * krPock(mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * vKrWorld)); // look round 9: the pocks' colour fainter (blots)
		// beds lying level, stains running down, soot in the gear recess
		float krStrata = krNoise(vec3(vKrWorld.x * 0.9, vKrWorld.y * 19.0, vKrWorld.z * 0.9) + 3.0) * 0.65 + krNoise(vec3(vKrWorld.x * 2.3, vKrWorld.y * 47.0, vKrWorld.z * 2.3)) * 0.35;
		float krStain = smoothstep(0.45, 0.82, krNoise(vec3(vKrWorld.x * 3.1, vKrWorld.y * 0.55, vKrWorld.z * 3.1) + 21.0));
		diffuseColor.rgb *= (1.0 - ${KEYROOM_LOOK.hewnStrata.toFixed(2)} * (1.0 - krStrata)) * (1.0 - ${KEYROOM_LOOK.hewnStain.toFixed(2)} * krStain) * mix(1.0, ${KEYROOM_LOOK.recessSoot.toFixed(2)}, step(vKrWorld.x, KR_RECESS_X - 0.03));
		diffuseColor.rgb *= (1.0 - ${KEYROOM_LOOK.hewnBlotch.toFixed(2)} * (1.0 - mix(0.5, krBlotch, ${KEYROOM_LOOK.hewnBlotchSwing.toFixed(2)}))) * (1.0 - ${KEYROOM_LOOK.hewnGrain.toFixed(2)} * (1.0 - krGrain)) * (1.0 - ${KEYROOM_LOOK.hewnPit.toFixed(2)} * krPit);
		// dust lies on what faces up (the slope is taken from the surface itself): paler and greyer, thick in places
		vec3 krFace = normalize(cross(dFdx(vKrWorld), dFdy(vKrWorld)));
		float krUp = krFace.y;
		// look round 15: the back wall's stone is darker (colour)
		diffuseColor.rgb *= mix(1.0, ${KEYROOM_LOOK.backWallShare.toFixed(2)}, step(vKrWorld.z, ${(KEYROOM_INNER_BACK_Z + 0.45).toFixed(3)}) * step(vKrWorld.x, ${KEYROOM_LINING.recessHalfW.toFixed(2)}) * (1.0 - smoothstep(0.4, 0.7, krUp))); // look round 17: only left of the tall recess's right jamb (the wall right of it stood at L 25 in the right torch's far light)
		// look round 17: the right wall's stone darker away from its torch (colour)
		diffuseColor.rgb *= mix(1.0, mix(1.0, ${KEYROOM_LOOK.rightWallShare.share.toFixed(2)}, smoothstep(${KEYROOM_LOOK.rightWallShare.nearM.toFixed(2)}, ${KEYROOM_LOOK.rightWallShare.farM.toFixed(2)}, distance(vKrWorld, vec3(${KR_RIGHT_FLAME.map((v) => v.toFixed(3)).join(', ')})))), step(${(KEYROOM_BOUNDS.max[0] - 0.2).toFixed(3)}, vKrWorld.x) * (1.0 - smoothstep(0.4, 0.7, krUp)));
		// look round 17 (the lining, a trial): the stone inside the tall recess stands in the lining's shade (colour)
		diffuseColor.rgb *= mix(1.0, ${KEYROOM_LOOK.recessShare.toFixed(2)}, step(vKrWorld.z, ${(KEYROOM_INNER_BACK_Z - 0.04).toFixed(3)}) * step(abs(vKrWorld.x), 1.0) * step(${KEYROOM_BOUNDS.min[2].toFixed(3)} - 0.05, vKrWorld.z));
		// look round 21 (a trial): the far doorway's own reveals and head, aged stone, darker toward the carved face (colour; in place of the recess's share there)
		${KEYROOM_LOOK.farJamb.on ? `diffuseColor.rgb *= mix(1.0, krFarJambShare(vKrWorld) / mix(1.0, ${KEYROOM_LOOK.recessShare.toFixed(2)}, step(vKrWorld.z, ${(KEYROOM_INNER_BACK_Z - 0.04).toFixed(3)}) * step(abs(vKrWorld.x), 1.0) * step(${KEYROOM_BOUNDS.min[2].toFixed(3)} - 0.05, vKrWorld.z)), krFarJamb(vKrWorld, krFace));` : ''}
		// look round 10: none on the small ledges of the walls' own blocks (they drew as pale dashes along every joint): only on what stands clear of the room's walls
		float krOffWall = min(min(vKrWorld.x - ${KEYROOM_BOUNDS.min[0].toFixed(3)}, ${KEYROOM_BOUNDS.max[0].toFixed(3)} - vKrWorld.x), min(vKrWorld.z - ${KEYROOM_INNER_BACK_Z.toFixed(3)}, ${KEYROOM_BOUNDS.max[2].toFixed(3)} - vKrWorld.z));
		float krDust = smoothstep(0.75, 0.95, krUp) * (0.45 + 0.55 * krNoise(vKrWorld * 2.7 + 40.0)) * ${KEYROOM_LOOK.hewnDust.toFixed(2)} * smoothstep(0.03, 0.09, krOffWall) * mix(1.0, ${KEYROOM_LOOK.floorDustShare.toFixed(2)} * (0.3 + 1.7 * smoothstep(0.35, 0.8, krNoise(vec3(vKrWorld.x * 1.3, 0.0, vKrWorld.z * 1.3) + 12.0))), step(vKrWorld.y, ${(KEYROOM_BOUNDS.floorLevel + 0.15).toFixed(3)})); // look round 16 (the lead: a clean floor; S07: sand and dust lying in drifts): the floor's dust in drifts, not even
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3333))) * vec3(1.06, 1.0, 0.8) * ${KEYROOM_LOOK.hewnDustLift.toFixed(2)}, krDust);
		diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.ceilingSoot.toFixed(2)} * smoothstep(0.75, 0.95, -krUp);
		// look round 5: the soot stain on the ledge under the gears (S07): soft, ragged, running over the ledge's front
		vec2 krSd = (vKrWorld.xz - vec2(${KEYROOM_LOOK.ledgeSoot.centerXZ[0].toFixed(3)}, ${KEYROOM_LOOK.ledgeSoot.centerXZ[1].toFixed(3)})) / vec2(${KEYROOM_LOOK.ledgeSoot.halfXZ[0].toFixed(3)}, ${KEYROOM_LOOK.ledgeSoot.halfXZ[1].toFixed(3)});
		float krSoot = 1.0 - smoothstep(0.3, 1.0, length(krSd) + 0.7 * (krNoise(vKrWorld * 7.0 + 70.0) - 0.5) + 0.3 * (krNoise(vKrWorld * 23.0 + 9.0) - 0.5));
		krSoot *= smoothstep(${(KEYROOM_LOOK.ledgeSoot.topY - 0.2).toFixed(3)}, ${(KEYROOM_LOOK.ledgeSoot.topY - 0.03).toFixed(3)}, vKrWorld.y + 0.08 * krNoise(vec3(vKrWorld.z * 14.0, 3.0, 5.0))) * step(vKrWorld.y, ${(KEYROOM_LOOK.ledgeSoot.topY + 0.06).toFixed(3)});
		diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.ledgeSoot.share.toFixed(2)} * krSoot;
		// look round 6: soot on the stone above each fire (a stain: it stays when the fire is out), ragged, fading upward
		float krFireSoot = 0.0;
${KEYROOM_TORCHES.map(
  (t) => `\t\t{
\t\t\tvec3 krFs = vKrWorld - vec3(${t.flamePos[0].toFixed(3)}, ${t.flamePos[1].toFixed(3)}, ${t.flamePos[2].toFixed(3)});
\t\t\tfloat krSide = length(krFs.xz) + 0.22 * (krNoise(vKrWorld * 5.0 + 13.0) - 0.5);
\t\t\tfloat krRise = krFs.y + 0.3 * (krNoise(vKrWorld * 3.0 + 50.0) - 0.5);
\t\t\tkrFireSoot = max(krFireSoot, smoothstep(0.0, 0.35, krRise) * (1.0 - smoothstep(${(KEYROOM_LOOK.fireSoot.reachM * 0.45).toFixed(3)}, ${KEYROOM_LOOK.fireSoot.reachM.toFixed(3)}, krRise)) * (1.0 - smoothstep(0.13, ${KEYROOM_LOOK.fireSoot.halfM.toFixed(3)}, krSide)));
\t\t}`,
).join('\n')}
		diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.fireSoot.share.toFixed(2)} * krFireSoot;
		// look round 6: grime where two faces of the room meet (the middle one of the three distances to the room's faces)
		vec3 krCd = min(abs(vKrWorld - vec3(${KEYROOM_BOUNDS.min[0].toFixed(3)}, ${KEYROOM_BOUNDS.floorLevel.toFixed(3)}, ${KEYROOM_INNER_BACK_Z.toFixed(3)})), abs(vec3(${KEYROOM_BOUNDS.max[0].toFixed(3)}, ${KEYROOM_BOUNDS.fixedCeilingUnderside.toFixed(3)}, ${KEYROOM_BOUNDS.max[2].toFixed(3)}) - vKrWorld));
		float krCorner = krCd.x + krCd.y + krCd.z - min(krCd.x, min(krCd.y, krCd.z)) - max(krCd.x, max(krCd.y, krCd.z));
		float krGrime = 1.0 - smoothstep(0.04, ${KEYROOM_LOOK.cornerGrime.reachM.toFixed(3)}, krCorner + 0.25 * (krNoise(vKrWorld * 3.3 + 80.0) - 0.5));
		diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.cornerGrime.share.toFixed(2)} * krGrime * mix(1.0, 0.4, smoothstep(0.75, 0.95, krUp)); // less on what is trodden
		// look round 12: soot on the walls' upper courses (not on what faces up), ragged at its foot
		vec3 krSlabOut = max(krSlabMin - vKrWorld, vKrWorld - krSlabMax);
		float krHighSoot = smoothstep(${KEYROOM_LOOK.wallSoot.fromY.toFixed(2)}, ${KEYROOM_LOOK.wallSoot.toY.toFixed(2)}, vKrWorld.y + 0.6 * (krNoise(vKrWorld * 1.7 + 60.0) - 0.5));
		diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.wallSoot.share.toFixed(2)} * krHighSoot * (1.0 - smoothstep(0.75, 0.95, krUp)) * step(0.05, max(krSlabOut.x, max(krSlabOut.y, krSlabOut.z))); // not the slab: it came down out of the dark
		// look round 13: soot and grime on the left wall's own face (not its ledges' tops, not inside the recess)
		float krLeftSoot = (1.0 - smoothstep(${(KEYROOM_BOUNDS.min[0] + 0.05).toFixed(3)}, ${(KEYROOM_BOUNDS.min[0] + 0.12).toFixed(3)}, vKrWorld.x)) * step(KR_RECESS_X - 0.03, vKrWorld.x) * (1.0 - smoothstep(0.75, 0.95, krUp)) * (0.55 + 0.45 * krNoise(vKrWorld * 1.3 + 44.0)) * smoothstep(-3.3, -2.5, vKrWorld.y); // less toward the wall's foot
		diffuseColor.rgb *= (1.0 - ${KEYROOM_LOOK.leftWallSoot.toFixed(2)} * krLeftSoot) * mix(vec3(1.0), vec3(${KEYROOM_LOOK.sootCool.map((v) => v.toFixed(2)).join(', ')}), krLeftSoot);
		// look round 13 (S07's dark stone lies greyer than ours: a* 7 against 14 on the left wall): soot is grey, not the stone's ochre: where soot and grime lie the red is taken down further than the blue
		diffuseColor.rgb *= mix(vec3(1.0), vec3(${KEYROOM_LOOK.sootCool.map((v) => v.toFixed(2)).join(', ')}), clamp(1.0 - dot(diffuseColor.rgb, vec3(0.3333)) / ${(0.08).toFixed(2)}, 0.0, 1.0));
		// look round 12 (S07: the slab's end by the recess stands in the dark): the scene draws no shadow maps, so that
		// end is darkened as a stain on the slab's own stone, ragged, fading toward the middle. An approximation: it is
		// colour, not light, and stays when the fires are out.
		float krSlabEnd = (1.0 - smoothstep(${KEYROOM_LOOK.slabEndShade.fromX.toFixed(2)}, ${KEYROOM_LOOK.slabEndShade.toX.toFixed(2)}, vKrWorld.x + 0.5 * (krNoise(vKrWorld * 2.1 + 33.0) - 0.5))) * (1.0 - step(0.05, max(krSlabOut.x, max(krSlabOut.y, krSlabOut.z))));
		diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.slabEndShade.share.toFixed(2)} * krSlabEnd;
		// look round 13: the slab's front face (toward the way in): paler stone, worn
		{
			float krOnSlab = 1.0 - step(0.05, max(krSlabOut.x, max(krSlabOut.y, krSlabOut.z)));
			float krFront = krOnSlab * smoothstep(0.35, 0.8, krFace.z);
			vec3 krL = vKrWorld - krSlabMin;
			float krEdge = 1.0 - smoothstep(0.0, ${KEYROOM_LOOK.slabFront.edgeM.toFixed(3)}, krL.y + 0.09 * (krNoise(vec3(krL.x * 6.0, 2.0, 7.0)) - 0.5) + 0.04 * (krNoise(vec3(krL.x * 23.0, 5.0, 1.0)) - 0.5));
			float krRun = smoothstep(0.5, 0.8, krNoise(vec3(krL.x * 7.5, krL.y * 0.9, 13.0))) * smoothstep(0.0, 0.5, krL.y / max(krSlabMax.y - krSlabMin.y, 0.01) + 0.3 * krNoise(vec3(krL.x * 3.0, 9.0, 4.0)));
			float krPatch = smoothstep(0.45, 0.75, krNoise(vec3(krL.x * 1.4, krL.y * 2.2, 27.0)));
			// look round 14 (the top quarter L 31.1 against S07's 24.8; S07: the underside dark between the spikes): the
			// underside darker, as colour (no shadow maps): an approximation, it stays when the fires are out
			diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.slabFront.underShare.toFixed(2)} * krOnSlab * smoothstep(0.35, 0.8, -krFace.y);
			diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.slabUnderRight.share.toFixed(2)} * krOnSlab * smoothstep(0.35, 0.8, -krFace.y) * smoothstep(${KEYROOM_LOOK.slabUnderRight.fromX.toFixed(2)}, ${KEYROOM_LOOK.slabUnderRight.toX.toFixed(2)}, vKrWorld.x + 0.4 * (krNoise(vKrWorld * 2.3 + 71.0) - 0.5));
			diffuseColor.rgb *= mix(1.0, ${KEYROOM_LOOK.slabFront.lift.toFixed(2)} * (1.0 - ${KEYROOM_LOOK.slabFront.edgeShare.toFixed(2)} * krEdge) * (1.0 - ${KEYROOM_LOOK.slabFront.runShare.toFixed(2)} * krRun) * (1.0 - ${KEYROOM_LOOK.slabFront.patchShare.toFixed(2)} * krPatch) * (1.0 - ${KEYROOM_LOOK.slabFront.pitShare.toFixed(2)} * max(krPit, 0.6 * smoothstep(0.55, 0.8, krNoise(krP * 19.0 + 3.0)))), krFront);
		}
		// look round 12: pits in the pedestal's stone alone
		vec3 krPedD = abs(vKrWorld - vec3(-0.465, ${(KEYROOM_PEDESTAL.topY - 0.5).toFixed(3)}, -68.150)) - vec3(0.595, 0.53, 0.61); // the block as drawn (forms.ts pedestalDrawnM, pedestalDrawnOffsetM): x -1.00 to 0.07, z -68.70 to -67.60
		diffuseColor.rgb *= mix(1.0, ${KEYROOM_LOOK.pedestalTopLift.toFixed(2)}, step(max(krPedD.x, max(krPedD.y, krPedD.z)), 0.0) * smoothstep(0.6, 0.9, krUp));
		diffuseColor.rgb *= 1.0 - ${KEYROOM_LOOK.pedestalPit.toFixed(2)} * max(krPit, 0.35 * smoothstep(0.5, 0.75, krNoise(krP * 24.0 + 21.0))) * step(max(krPedD.x, max(krPedD.y, krPedD.z)), 0.0);
		// look round 9 (S07): sand lying at the walls' feet, on the flags: pale, ragged, thick in places
		float krFootD = min(krCd.x, krCd.z) + ${KEYROOM_LOOK.footSandReachM.toFixed(3)} * (krNoise(vec3(vKrWorld.x * 1.9, 4.0, vKrWorld.z * 1.9) + 90.0) - 0.55);
		float krFootSand = (1.0 - smoothstep(0.0, ${KEYROOM_LOOK.footSandReachM.toFixed(3)}, krFootD)) * smoothstep(0.6, 0.9, krUp) * step(vKrWorld.y, ${(KEYROOM_BOUNDS.floorLevel + 0.15).toFixed(3)});
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${KEYROOM_LOOK.footSandLinear.map((v) => v.toFixed(3)).join(', ')}) * (0.78 + 0.44 * krNoise(vKrWorld * 55.0 + 12.0)), ${KEYROOM_LOOK.footSandShare.toFixed(2)} * krFootSand);
	}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
	{
		// the face is worked by hand: the surface's slope taken from the hewn height, in world space
		vec3 krN = inverseTransformDirection(normal, viewMatrix);
		float krE = 0.012;
		float kr0 = krHewn(vKrWorld);
		vec3 krG = vec3(krHewn(vKrWorld + vec3(krE, 0.0, 0.0)) - kr0, krHewn(vKrWorld + vec3(0.0, krE, 0.0)) - kr0, krHewn(vKrWorld + vec3(0.0, 0.0, krE)) - kr0) / krE;
		krG -= dot(krG, krN) * krN;
		// look round 13: the slab's own stone is worked rougher (a rough, pitted front)
		vec3 krSo = max(krSlabMin - vKrWorld, vKrWorld - krSlabMax);
		// look round 14 (the lead: black speckles under the slab): the rougher work on the front face alone
		float krOnSlabN = 1.0 - step(0.05, max(krSo.x, max(krSo.y, krSo.z)));
		float krDeep = mix(1.0, ${KEYROOM_LOOK.slabFront.reliefGain.toFixed(2)}, krOnSlabN * smoothstep(0.35, 0.8, krN.z)) * mix(1.0, ${KEYROOM_LOOK.slabFront.underRelief.toFixed(2)}, krOnSlabN * smoothstep(0.35, 0.8, -krN.y));
		vec3 krPedN = abs(vKrWorld - vec3(-0.465, ${(KEYROOM_PEDESTAL.topY - 0.5).toFixed(3)}, -68.150)) - vec3(0.595, 0.53, 0.61);
		krDeep *= mix(1.0, ${KEYROOM_LOOK.pedestalRelief.toFixed(2)}, step(max(krPedN.x, max(krPedN.y, krPedN.z)), 0.0) * (1.0 - smoothstep(0.6, 0.9, krN.y)));
		normal = normalize((viewMatrix * vec4(normalize(krN - ${KEYROOM_LOOK.hewnDepthM.toFixed(4)} * krDeep * krG), 0.0)).xyz);
	}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
	{
		vec3 krNw = inverseTransformDirection(normal, viewMatrix);
		float krKeepA;
		float krKeepB;
		float krA = krFireLight(krFireA, krNw, krKeepA);
		float krB = krFireLight(krFireB, krNw, krKeepB);
		vec3 krGone = krFireColor * (krA * (1.0 - krKeepA) + krB * (1.0 - krKeepB)) * BRDF_Lambert(material.diffuseColor);
		float krAll = dot(reflectedLight.directDiffuse, vec3(0.3333));
		reflectedLight.directSpecular *= 1.0 - clamp(dot(krGone, vec3(0.3333)) / max(krAll, 1e-5), 0.0, 1.0);
		reflectedLight.directDiffuse = max(reflectedLight.directDiffuse - krGone, vec3(0.0));
		reflectedLight.indirectDiffuse += krFireColor * krWallBounce(krFireA, krFireB, krNw) * BRDF_Lambert(material.diffuseColor);
		// look round 9: the key lies on the pedestal's top and hides the light right under it (takes only away)
		float krKs = 1.0 - ${KEYROOM_LOOK.keyShadowShare.toFixed(2)} * krKeyOn * krKeyShadow(vKrWorld);
		reflectedLight.directDiffuse *= krKs;
		reflectedLight.directSpecular *= krKs * ${KEYROOM_LOOK.stoneSheen.toFixed(2)};
		reflectedLight.indirectDiffuse *= krKs;
	}`,
      );
  };
  material.customProgramCacheKey = (): string => 'keyroom_slab_shade_hewn118';
  material.needsUpdate = true;
}

/**
 * Look round 4. The fires' light on the room's bronze (the spikes, the gears, the key's rays), in the metal's own
 * shader: the renderer's point lights know no shadow and no size of fire, so every spike stood fully lit as if
 * alone and the ones by a torch burned white. Here the two fires' light on the metal falls by what the bank of
 * spikes stops (the way to each fire through the bank, seen from above), by the fire's own body, and behind the
 * left wall's face (the recess). Nothing is added; with both fires out nothing changes.
 */
export function addBronzeShade(material: THREE.Material, u: KeyroomSlabShade): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer): void => {
    before.call(material, shader, renderer);
    shader.uniforms.krSlabMin = u.krSlabMin;
    shader.uniforms.krSlabMax = u.krSlabMax;
    shader.uniforms.krFireA = u.krFireA;
    shader.uniforms.krFireB = u.krFireB;
    shader.uniforms.krFireColor = u.krFireColor;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKrBronzeW;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
	vec4 krBw = vec4(transformed, 1.0);
	#ifdef USE_INSTANCING
		krBw = instanceMatrix * krBw;
	#endif
	vKrBronzeW = (modelMatrix * krBw).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vKrBronzeW;
uniform vec3 krSlabMin;
uniform vec3 krSlabMax;
uniform vec4 krFireA;
uniform vec4 krFireB;
uniform vec3 krFireColor;
const float KR_BOUNCE_Z = ${KEYROOM_BOUNDS.max[2].toFixed(3)};
const float KR_BOUNCE_SHARE = ${((KEYROOM_LOOK.wallBounceReflectance * (KEYROOM_BOUNDS.width / 3) * (KEYROOM_BOUNDS.height / 2)) / Math.PI).toFixed(4)};
const float KR_BOUNCE_X0 = ${(KEYROOM_BOUNDS.min[0] + KEYROOM_BOUNDS.width / 6).toFixed(3)};
const float KR_BOUNCE_DX = ${(KEYROOM_BOUNDS.width / 3).toFixed(3)};
const float KR_BOUNCE_Y0 = ${(KEYROOM_BOUNDS.floorLevel + KEYROOM_BOUNDS.height / 4).toFixed(3)};
const float KR_BOUNCE_DY = ${(KEYROOM_BOUNDS.height / 2).toFixed(3)};
// what the bank lets by of light on its way from the point q to this point of the metal (0..1), seen from above
float krHashB(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}
float krNoiseB(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(krHashB(i), krHashB(i + vec3(1.0, 0.0, 0.0)), f.x), mix(krHashB(i + vec3(0.0, 1.0, 0.0)), krHashB(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(krHashB(i + vec3(0.0, 0.0, 1.0)), krHashB(i + vec3(1.0, 0.0, 1.0)), f.x), mix(krHashB(i + vec3(0.0, 1.0, 1.0)), krHashB(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}
float krBankWay(vec3 q) {
  vec2 bmin = krSlabMin.xz + vec2(${KEYROOM_LOOK.bankInsetM.toFixed(3)});
  vec2 bmax = krSlabMax.xz - vec2(${KEYROOM_LOOK.bankInsetM.toFixed(3)}, ${KEYROOM_LOOK.bankInsetFrontM.toFixed(3)});
  vec2 d = q.xz - vKrBronzeW.xz;
  vec2 s = mix(vec2(-1.0), vec2(1.0), step(vec2(0.0), d));
  vec2 dd = s * max(abs(d), vec2(1e-5));
  vec2 t0 = (bmin - vKrBronzeW.xz) / dd;
  vec2 t1 = (bmax - vKrBronzeW.xz) / dd;
  vec2 tn = min(t0, t1);
  vec2 tf = max(t0, t1);
  float chord = max(min(min(tf.x, tf.y), 1.0) - max(max(tn.x, tn.y), 0.0), 0.0) * length(d);
  // only metal at the bank's own height stands in the bank
  float inBank = smoothstep(krSlabMin.y - 0.85, krSlabMin.y - 0.7, vKrBronzeW.y);
  return exp(-${KEYROOM_LOOK.bankSelfDensityPerM.toFixed(3)} * chord * inBank);
}
// one fire's light on this point of the metal as the renderer works it out (a point light: strength, slope,
// distance), and in keep the share of it that arrives: what the bank does not stop, less near the fire's own body
float krBronzeLight(vec4 fire, vec3 nW, out float keep) {
  vec3 l = fire.xyz - vKrBronzeW;
  float d2 = max(dot(l, l), 1e-6);
  float d = sqrt(d2);
  float fall = 1.0 / max(pow(d, ${KEYROOM_LOOK.fireDecay.toFixed(3)}), 0.01);
  float edge = clamp(1.0 - pow(d / ${KEYROOM_LOOK.fireReachM.toFixed(3)}, 4.0), 0.0, 1.0);
  keep = krBankWay(fire.xyz) * (pow(d2, ${(0.5 * KEYROOM_LOOK.fireDecay).toFixed(3)}) / (pow(d2, ${(0.5 * KEYROOM_LOOK.fireDecay).toFixed(3)}) + ${Math.pow(KEYROOM_LOOK.fireBodyRadiusM, KEYROOM_LOOK.fireDecay).toFixed(4)}));
  // look round 7: the torch's own bowl stands under its flame and shades what lies below it (a cone under the fire)
  keep *= mix(1.0, smoothstep(${KEYROOM_LOOK.bowlShade[0].toFixed(2)}, ${KEYROOM_LOOK.bowlShade[1].toFixed(2)}, -l.y / d), step(0.5, fire.x)); // the right wall's torch (x 1.3) alone
  return fire.w * clamp(dot(nW, l) / d, 0.0, 1.0) * fall * edge * edge;
}
// the two fires' light thrown back by the wall of the way in, on the metal: the stone's own working
// (krWallBounce in addSlabShade: the same six patches, the same share), less what the bank stops
float krWallLit(vec4 fire, vec3 q) {
  vec3 f = q - fire.xyz;
  float ff = max(dot(f, f), 0.09);
  return fire.w * clamp(f.z * inversesqrt(ff), 0.0, 1.0) / ff;
}
float krWallBounce(vec4 fireA, vec4 fireB, vec3 nW) {
  float sum = 0.0;
  for (int i = 0; i < 6; i++) {
    vec3 q = vec3(KR_BOUNCE_X0 + KR_BOUNCE_DX * float(i / 2), KR_BOUNCE_Y0 + KR_BOUNCE_DY * float(i - 2 * (i / 2)), KR_BOUNCE_Z);
    float e = (krWallLit(fireA, q) + krWallLit(fireB, q)) * krBankWay(q);
    vec3 v = q - vKrBronzeW;
    float vv = max(dot(v, v), 1e-6);
    vec3 l = v * inversesqrt(vv);
    sum += e * clamp(l.z, 0.0, 1.0) * clamp(dot(nW, l), 0.0, 1.0) / (vv + ${((KEYROOM_BOUNDS.width / 3) * (KEYROOM_BOUNDS.height / 2) / Math.PI).toFixed(4)}); // a patch is a face, not a point: its area over pi stands with the square of the distance
  }
  return sum * KR_BOUNCE_SHARE;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
	{
		// the worn crust: measured from the slab's underside, so it rides down with the spikes
		vec3 krWp = vec3(vKrBronzeW.x, vKrBronzeW.y - krSlabMin.y, vKrBronzeW.z) * vec3(${KEYROOM_LOOK.spikeWear.acrossPerM.toFixed(1)}, ${KEYROOM_LOOK.spikeWear.alongPerM.toFixed(1)}, ${KEYROOM_LOOK.spikeWear.acrossPerM.toFixed(1)});
		float krWear = 0.65 * krNoiseB(krWp) + 0.35 * krNoiseB(krWp * 2.3 + 17.0);
		float krOnSpike = smoothstep(krSlabMin.y - 0.85, krSlabMin.y - 0.7, vKrBronzeW.y) * step(krSlabMin.x, vKrBronzeW.x) * step(vKrBronzeW.x, krSlabMax.x) * step(krSlabMin.z, vKrBronzeW.z) * step(vKrBronzeW.z, krSlabMax.z);
		diffuseColor.rgb *= mix(1.0, mix(${KEYROOM_LOOK.spikeWear.bareShare.toFixed(3)}, 1.0, smoothstep(${KEYROOM_LOOK.spikeWear.edge[0].toFixed(2)}, ${KEYROOM_LOOK.spikeWear.edge[1].toFixed(2)}, krWear)), krOnSpike);
	}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
	{
		vec3 krNw = inverseTransformDirection(normal, viewMatrix);
		float krKa;
		float krKb;
		float krA = krBronzeLight(krFireA, krNw, krKa);
		float krB = krBronzeLight(krFireB, krNw, krKb);
		float krIn = mix(${KEYROOM_LOOK.bronzeRecessShare.toFixed(3)}, 1.0, smoothstep(${(KEYROOM_GEAR_RECESS.innerWallX + 0.05).toFixed(3)}, ${(KEYROOM_GEAR_RECESS.innerWallX + 0.2).toFixed(3)}, vKrBronzeW.x)); // look round 18: the share holds to the recess's mouth and fades just outside it (it faded from 0.14 m inside to 0.02 m outside, and the nearer wheel, 0.86 m across and turned, stood in the fade and drew gold); the slab's spikes begin 0.5 m further out
		// only the two fires' own share is taken away (the walker's light and any other stay as they are)
		vec3 krGone = krFireColor * (krA * (1.0 - krKa * krIn) + krB * (1.0 - krKb * krIn)) * BRDF_Lambert(material.diffuseColor);
		float krAll = dot(reflectedLight.directDiffuse, vec3(0.3333));
		reflectedLight.directSpecular *= 1.0 - clamp(dot(krGone, vec3(0.3333)) / max(krAll, 1e-5), 0.0, 1.0);
		reflectedLight.directDiffuse = max(reflectedLight.directDiffuse - krGone, vec3(0.0));
		reflectedLight.indirectDiffuse += krFireColor * krWallBounce(krFireA, krFireB, krNw) * krIn * BRDF_Lambert(material.diffuseColor);
	}`,
      );
  };
  material.customProgramCacheKey = (): string => 'keyroom_bronze_shade_68';
  material.needsUpdate = true;
}
