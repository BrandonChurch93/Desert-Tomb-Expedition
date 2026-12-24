import { describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import {
  MIX_CONFIG,
  buildRoomImpulse,
  busForCue,
  busGainLinear,
  isBehindShutDoor,
  roomAcousticsForUnit,
  unitForArea,
} from './mixBuses';
import { SoundEngine } from './soundEngine';

function makeSim() {
  return new WalkSimulation(showcaseConfig.seed);
}

describe('Order 495ap Item 2: live mix sub-buses, mix.rooms, and 800 Hz shut-door muffle', () => {
  it('routes cues to beds/life/events sub-buses and sets beds exactly mix.bedsBelowEventsDb (18 dB) under events', () => {
    expect(MIX_CONFIG.bedsBelowEventsDb).toBe(18);
    expect(MIX_CONFIG.muffle.shutDoorHz).toBe(800);
    expect(busForCue('A01', 'loop')).toBe('beds');
    expect(busForCue('A12', 'loop')).toBe('beds');
    expect(busForCue('L08', 'shot')).toBe('life');
    expect(busForCue('F04', 'shot')).toBe('events');
    expect(busForCue('M18', 'loop')).toBe('events');
    expect(busForCue('P09', 'shot')).toBe('events');

    const bedsGain = busGainLinear('beds');
    const eventsGain = busGainLinear('events');
    const lifeGain = busGainLinear('life');
    const dbDiff = 20 * Math.log10(bedsGain / eventsGain);
    expect(dbDiff).toBeCloseTo(-18, 5);
    expect(lifeGain).toBeGreaterThan(bedsGain);
    expect(lifeGain).toBeLessThan(eventsGain);
  });

  it('derives room acoustics for every unit in mix.rooms (including escape stretches)', () => {
    expect(unitForArea('1', 53)).toBe('camp');
    expect(unitForArea('2', 15)).toBe('front');
    expect(unitForArea('3', -14)).toBe('ramp');
    expect(unitForArea('4', -38)).toBe('pillars');
    expect(unitForArea('4a', -38)).toBe('treasury');
    expect(unitForArea('5', -59.5)).toBe('bridge');
    expect(unitForArea('6', -68)).toBe('keyroom');
    expect(unitForArea('7', -88)).toBe('gallery');
    expect(unitForArea('8', -110)).toBe('burial');
    expect(unitForArea('9', -38)).toBe('pillars');
    expect(unitForArea('9', -14)).toBe('ramp');
    expect(unitForArea('9', 20, 'escape_canyon_mouth')).toBe('front');

    const camp = roomAcousticsForUnit('camp');
    const front = roomAcousticsForUnit('front');
    const keyroom = roomAcousticsForUnit('keyroom');
    const pillars = roomAcousticsForUnit('pillars');
    const bridge = roomAcousticsForUnit('bridge');

    expect(camp.openAir).toBe(true);
    expect(camp.wetGain).toBe(0);
    expect(front.openAir).toBe(true);
    expect(front.wetGain).toBeGreaterThan(0);
    expect(keyroom.openAir).toBe(false);
    expect(pillars.openAir).toBe(false);
    expect(pillars.rt60S).toBeGreaterThan(keyroom.rt60S);
    expect(bridge.rt60S).toBeGreaterThan(keyroom.rt60S);

    // Deterministic stereo impulse response from seed
    const irA = buildRoomImpulse(48000, pillars, showcaseConfig.seed);
    const irB = buildRoomImpulse(48000, pillars, showcaseConfig.seed);
    expect(irA.left.length).toBeGreaterThan(1000);
    expect(irA.left).toEqual(irB.left);
    expect(irA.right).toEqual(irB.right);
  });

  it('detects sources behind shut doors (tomb front, pillars far, keyroom dropped) for 800 Hz muffling', () => {
    const sim = makeSim();

    // 1. Tomb front door (z = 0) shut
    sim.state.mechanisms.tombDoorOpenProgress = 0;
    expect(isBehindShutDoor([0, 1.6, 5], [0, -2, -10], sim.state)).toBe(true);
    expect(isBehindShutDoor([0, 1.6, 5], [0, 1.6, 10], sim.state)).toBe(false);
    sim.state.mechanisms.tombDoorOpenProgress = 0.5;
    expect(isBehindShutDoor([0, 1.6, 5], [0, -2, -10], sim.state)).toBe(false);

    // 2. Pillars far door (z = -48) shut
    sim.state.mechanisms.pillarsFarDoorOpenProgress = 0;
    expect(isBehindShutDoor([0, -2.7, -40], [0, -3.5, -55], sim.state)).toBe(true);
    sim.state.mechanisms.pillarsFarDoorOpenProgress = 0.8;
    expect(isBehindShutDoor([0, -2.7, -40], [0, -3.5, -55], sim.state)).toBe(false);

    // 3. Keyroom dropped doors (z in [-71, -65])
    sim.state.mechanisms.keyRoomDoorsDropped = true;
    sim.state.mechanisms.keyRoomDoorsLockedOpen = false;
    expect(isBehindShutDoor([0, -3.5, -68], [0, -3.5, -60], sim.state)).toBe(true);
    expect(isBehindShutDoor([0, -3.5, -68], [0, -3.5, -67], sim.state)).toBe(false);
    sim.state.mechanisms.keyRoomDoorsLockedOpen = true;
    expect(isBehindShutDoor([0, -3.5, -68], [0, -3.5, -60], sim.state)).toBe(false);
  });

  it('tracks currentRoomUnit and muffleHz in SoundEngine.status()', () => {
    const engine = new SoundEngine({ seed: showcaseConfig.seed, enabled: false });
    const sim = makeSim();
    const cam = new PerspectiveCamera();

    sim.state.areaId = '1';
    sim.state.walker.z = 53;
    engine.step(null, sim.snapshot(), cam);
    expect(engine.status().currentRoomUnit).toBe('camp');
    expect(engine.status().muffleHz).toBe(800);

    const prev = sim.snapshot();
    sim.state.areaId = '6';
    sim.state.walker.z = -68;
    engine.step(prev, sim.snapshot(), cam);
    expect(engine.status().currentRoomUnit).toBe('keyroom');
    engine.dispose();
  });
});
