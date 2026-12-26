// Live Web Audio playback engine (kit/12-SOUND.md §8, §10).
// - Zero bytes added to first download: fetches MP3 packs lazily ONLY after first frame & user gesture.
// - Silent fallback if public/audio/ is absent (public repo deploy alone = silent world, never an error).
// - Never plays in capture mode; never plays music, walker breath/effort, or pick-up message sounds.

import type { Camera } from 'three';
import { Vector3 } from 'three';
import showcaseConfig from '../../config/showcase.json';
import { SeededRandom } from '../core/random';
import type { FullWalkState } from '../walk/simulation';
import { cueGainLinear, packGainCompLinear } from './cueGains';
import { resolvePlaybackCue } from './cueAliases';
import {
  MIX_CONFIG,
  buildRoomImpulse,
  busForCue,
  busGainLinear,
  isBehindShutDoor,
  roomAcousticsForUnit,
  unitForArea,
  type MixBusId,
} from './mixBuses';
import { SOUND_PACK_INDEX, hasPackCue } from './packs';
import {
  SoundEventRouter,
  type SoundEventLogEntry,
  type SoundLoopSpec,
  type SoundPlayEvent,
} from './soundEvents';
import type { Vec3 } from '../walk/state-table';

interface ActiveLoop {
  cue: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
  panner: PannerNode | null;
}

export interface SoundEngineStatus {
  unlocked: boolean;
  loadedPacks: string[];
  failedPacks: string[];
  playedCount: number;
  activeLoops: string[];
  lastCue: string | null;
  currentRoomUnit: string;
  muffleHz: number;
}

const PITCH_CENTS: number = (showcaseConfig as { mix?: { variation?: { pitchCents?: number } } }).mix?.variation?.pitchCents ?? 100;
const LEVEL_DB: number = (showcaseConfig as { mix?: { variation?: { levelDb?: number } } }).mix?.variation?.levelDb ?? 2;

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private buses: Record<MixBusId, GainNode> | null = null;
  private muffledBuses: Record<MixBusId, BiquadFilterNode> | null = null;
  private roomConvolver: ConvolverNode | null = null;
  private roomWetGain: GainNode | null = null;
  private currentRoomUnit = 'camp';
  private readonly seed: number;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Set<string>();
  private failed = new Set<string>();
  private pendingShots: Array<{ pack: string; ev: SoundPlayEvent; queuedAtS: number }> = [];
  private activeLoops = new Map<string, ActiveLoop>();
  private router: SoundEventRouter;
  private rng: SeededRandom;
  private rngSeq = 0;
  private playedCount = 0;
  private lastCue: string | null = null;
  private disposed = false;
  private wasUnlocked = false;
  private suspendedByVisibility = false;
  private readonly forward = new Vector3();
  private readonly up = new Vector3();
  private readonly unlockHandler = () => { void this.unlock(); };
  private readonly visibilityHandler = () => {
    if (this.disposed || !this.ctx || typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      if (this.ctx.state === 'running') {
        this.wasUnlocked = true;
        this.suspendedByVisibility = true;
        void Promise.resolve(this.ctx.suspend()).catch(() => { /* ignore suspend failure */ });
      }
    } else if (document.visibilityState === 'visible') {
      if (this.suspendedByVisibility || (this.wasUnlocked && this.ctx.state === 'suspended')) {
        this.suspendedByVisibility = false;
        void Promise.resolve(this.ctx.resume()).catch(() => { /* ignore resume failure */ });
      }
    }
  };

  constructor(opts: { seed?: number; enabled?: boolean } = {}) {
    this.seed = opts.seed ?? showcaseConfig.seed;
    this.router = new SoundEventRouter({ seed: this.seed, onlyPackCues: false });
    this.rng = new SeededRandom(this.seed ^ 0xa0d10);
    if (opts.enabled !== false && typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.unlockHandler, { passive: true });
      window.addEventListener('keydown', this.unlockHandler, { passive: true });
    }
    if (opts.enabled !== false && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  async unlock(): Promise<void> {
    if (this.disposed || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      const beds = this.ctx.createGain();
      beds.gain.value = busGainLinear('beds');
      beds.connect(this.masterGain);

      const events = this.ctx.createGain();
      events.gain.value = busGainLinear('events');
      events.connect(this.masterGain);

      const life = this.ctx.createGain();
      life.gain.value = busGainLinear('life');
      life.connect(this.masterGain);

      this.buses = { beds, events, life };

      if (typeof this.ctx.createBiquadFilter === 'function') {
        const makeMuffle = (dest: GainNode) => {
          const f = this.ctx!.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.value = MIX_CONFIG.muffle.shutDoorHz;
          f.Q.value = 0.707;
          f.connect(dest);
          return f;
        };
        this.muffledBuses = {
          beds: makeMuffle(beds),
          events: makeMuffle(events),
          life: makeMuffle(life),
        };
      }

      if (typeof this.ctx.createConvolver === 'function') {
        this.roomConvolver = this.ctx.createConvolver();
        this.roomWetGain = this.ctx.createGain();
        this.roomWetGain.gain.value = 0;
        events.connect(this.roomConvolver);
        life.connect(this.roomConvolver);
        this.roomConvolver.connect(this.roomWetGain);
        this.roomWetGain.connect(this.masterGain);
        this.applyRoomUnit(this.currentRoomUnit);
      }
    }
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch { /* autoplay policy */ }
    }
    if (this.ctx.state === 'running') {
      this.wasUnlocked = true;
      this.suspendedByVisibility = false;
      // Prefetch all lazy packs strictly after user gesture so first-shot cues never drop (0 B in first download).
      for (const packName of Object.keys(SOUND_PACK_INDEX.packs)) {
        this.ensurePackLoaded(packName);
      }
    }
  }

  private ensurePackLoaded(packName: string): AudioBuffer | null {
    const existing = this.buffers.get(packName);
    if (existing) return existing;
    if (!this.ctx || this.loading.has(packName) || this.failed.has(packName)) return null;
    const pack = SOUND_PACK_INDEX.packs[packName];
    if (!pack) {
      this.failed.add(packName);
      return null;
    }
    this.loading.add(packName);
    const url = `${import.meta.env.BASE_URL}${pack.file}`;
    void fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (this.disposed || !this.ctx) return null;
        return this.ctx.decodeAudioData(buf);
      })
      .then((decoded) => {
        if (decoded && !this.disposed) {
          this.buffers.set(packName, decoded);
          this.flushPendingShots(packName);
        }
      })
      .catch(() => {
        // Silent world fallback when public/audio/ is not deployed (kit/12-SOUND.md §10)
        this.failed.add(packName);
        this.pendingShots = this.pendingShots.filter((p) => p.pack !== packName);
      })
      .finally(() => {
        this.loading.delete(packName);
      });
    return null;
  }

  private flushPendingShots(packName: string): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const nowS = this.ctx.currentTime;
    const ready: SoundPlayEvent[] = [];
    const remaining: typeof this.pendingShots = [];
    for (const item of this.pendingShots) {
      if (nowS - item.queuedAtS > 1.5) continue;
      if (item.pack === packName) ready.push(item.ev);
      else remaining.push(item);
    }
    this.pendingShots = remaining;
    for (const ev of ready) this.playShot(ev);
  }

  private updateListener(camera: Camera): void {
    if (!this.ctx) return;
    const listener = this.ctx.listener;
    const p = camera.position;
    this.forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    this.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const now = this.ctx.currentTime;
    if (listener.positionX) {
      listener.positionX.setValueAtTime(p.x, now);
      listener.positionY.setValueAtTime(p.y, now);
      listener.positionZ.setValueAtTime(p.z, now);
      listener.forwardX.setValueAtTime(this.forward.x, now);
      listener.forwardY.setValueAtTime(this.forward.y, now);
      listener.forwardZ.setValueAtTime(this.forward.z, now);
      listener.upX.setValueAtTime(this.up.x, now);
      listener.upY.setValueAtTime(this.up.y, now);
      listener.upZ.setValueAtTime(this.up.z, now);
    }
  }

  private applyRoomUnit(unit: string): void {
    this.currentRoomUnit = unit;
    if (!this.ctx || !this.roomConvolver || !this.roomWetGain) return;
    const acoustics = roomAcousticsForUnit(unit);
    this.roomWetGain.gain.value = acoustics.wetGain;
    if (acoustics.wetGain > 0 && typeof this.ctx.createBuffer === 'function') {
      const ir = buildRoomImpulse(this.ctx.sampleRate || 48000, acoustics, this.seed);
      const buf = this.ctx.createBuffer(2, ir.left.length, this.ctx.sampleRate || 48000);
      buf.getChannelData(0).set(ir.left);
      buf.getChannelData(1).set(ir.right);
      this.roomConvolver.buffer = buf;
    }
  }

  private destinationFor(cue: string, kind: 'shot' | 'loop', muffled: boolean): AudioNode | null {
    const bus = busForCue(cue, kind);
    if (muffled && this.muffledBuses) return this.muffledBuses[bus];
    if (this.buses) return this.buses[bus];
    return this.masterGain;
  }

  private playShot(ev: SoundPlayEvent, listenerPos?: Vec3, state?: FullWalkState): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (ev.silent || !hasPackCue(ev.cue)) return;
    const resolvedCue = resolvePlaybackCue(ev.cue);
    const entry = SOUND_PACK_INDEX.cues[resolvedCue];
    if (!entry || entry.takes.length === 0) return;
    const buffer = this.ensurePackLoaded(entry.pack);
    if (!buffer) {
      if (!this.failed.has(entry.pack)) {
        this.pendingShots.push({ pack: entry.pack, ev, queuedAtS: this.ctx.currentTime });
        if (this.pendingShots.length > 16) this.pendingShots.shift();
      }
      return;
    }

    const take = entry.takes[Math.floor(this.rng.at('take', this.rngSeq++) * entry.takes.length)] ?? entry.takes[0];
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    // Seeded pitch & level variation (kit/12-SOUND.md §8)
    const cents = (this.rng.at('pitch', this.rngSeq++) * 2 - 1) * PITCH_CENTS;
    src.playbackRate.value = Math.pow(2, cents / 1200);
    const dbOffset = (this.rng.at('level', this.rngSeq++) * 2 - 1) * LEVEL_DB;
    const gainNode = this.ctx.createGain();
    gainNode.gain.value = (ev.gain ?? 0.85) * cueGainLinear(resolvedCue) * packGainCompLinear(resolvedCue) * Math.pow(10, dbOffset / 20);

    const muffled = Boolean(listenerPos && state && isBehindShutDoor(listenerPos, ev.position, state));
    const dest = this.destinationFor(ev.cue, 'shot', muffled) ?? this.masterGain;

    if (ev.spatial) {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 1.5;
      panner.maxDistance = 45;
      panner.rolloffFactor = 1.1;
      panner.positionX.setValueAtTime(ev.position[0], this.ctx.currentTime);
      panner.positionY.setValueAtTime(ev.position[1], this.ctx.currentTime);
      panner.positionZ.setValueAtTime(ev.position[2], this.ctx.currentTime);
      src.connect(gainNode);
      gainNode.connect(panner);
      panner.connect(dest);
    } else {
      src.connect(gainNode);
      gainNode.connect(dest);
    }

    src.start(0, take.startS, take.durationS);
    this.playedCount++;
    this.lastCue = ev.cue;
  }

  private syncLoops(desired: SoundLoopSpec[], listenerPos?: Vec3, state?: FullWalkState): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const keepIds = new Set(desired.map((d) => d.id));
    for (const [id, active] of this.activeLoops.entries()) {
      if (!keepIds.has(id)) {
        try { active.source.stop(); } catch { /* already stopped */ }
        active.source.disconnect();
        active.gain.disconnect();
        active.panner?.disconnect();
        this.activeLoops.delete(id);
      }
    }
    for (const spec of desired) {
      if (spec.silent || !hasPackCue(spec.cue)) continue;
      const existing = this.activeLoops.get(spec.id);
      if (existing) {
        if (existing.cue === spec.cue) {
          if (existing.panner) {
            const now = this.ctx.currentTime;
            existing.panner.positionX.setValueAtTime(spec.position[0], now);
            existing.panner.positionY.setValueAtTime(spec.position[1], now);
            existing.panner.positionZ.setValueAtTime(spec.position[2], now);
          }
          continue;
        }
        // Same loop slot switched to a different cue (e.g. night wind A22 -> day wind A01 after restart): stop & replace.
        try { existing.source.stop(); } catch { /* already stopped */ }
        existing.source.disconnect();
        existing.gain.disconnect();
        existing.panner?.disconnect();
        this.activeLoops.delete(spec.id);
      }
      const resolvedCue = resolvePlaybackCue(spec.cue);
      const entry = SOUND_PACK_INDEX.cues[resolvedCue];
      if (!entry || entry.takes.length === 0) continue;
      const buffer = this.ensurePackLoaded(entry.pack);
      if (!buffer) continue;
      const take = entry.takes[0];
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = take.startS;
      src.loopEnd = Math.min(buffer.duration, take.startS + take.durationS);

      const gainNode = this.ctx.createGain();
      gainNode.gain.value = spec.gain * cueGainLinear(resolvedCue) * packGainCompLinear(resolvedCue);
      const muffled = Boolean(listenerPos && state && isBehindShutDoor(listenerPos, spec.position, state));
      const dest = this.destinationFor(spec.cue, 'loop', muffled) ?? this.masterGain;
      let panner: PannerNode | null = null;
      if (spec.spatial) {
        panner = this.ctx.createPanner();
        panner.panningModel = 'HRTF';
        panner.distanceModel = 'inverse';
        panner.refDistance = 2.0;
        panner.maxDistance = 40;
        panner.rolloffFactor = 1.0;
        panner.positionX.setValueAtTime(spec.position[0], this.ctx.currentTime);
        panner.positionY.setValueAtTime(spec.position[1], this.ctx.currentTime);
        panner.positionZ.setValueAtTime(spec.position[2], this.ctx.currentTime);
        src.connect(gainNode);
        gainNode.connect(panner);
        panner.connect(dest);
      } else {
        src.connect(gainNode);
        gainNode.connect(dest);
      }
      src.start(0, take.startS);
      this.activeLoops.set(spec.id, { cue: spec.cue, source: src, gain: gainNode, panner });
    }
  }

  step(prev: FullWalkState | null, next: FullWalkState, camera: Camera): void {
    if (this.disposed) return;
    if (prev && (next.tick < prev.tick || next.elapsedSeconds < prev.elapsedSeconds)) {
      this.pendingShots = [];
    }
    const unit = unitForArea(String(next.areaId), next.walker.z, next.stateId);
    if (unit !== this.currentRoomUnit) {
      this.applyRoomUnit(unit);
    }
    const { plays, loops } = this.router.step(prev, next);
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.updateListener(camera);
    const listenerPos: Vec3 = [camera.position.x, camera.position.y, camera.position.z];
    for (const ev of plays) this.playShot(ev, listenerPos, next);
    this.syncLoops(loops, listenerPos, next);
  }

  getEventLog(): readonly SoundEventLogEntry[] {
    return this.router.getEventLog();
  }

  status(): SoundEngineStatus {
    return {
      unlocked: Boolean(this.ctx && this.ctx.state === 'running'),
      loadedPacks: [...this.buffers.keys()].sort(),
      failedPacks: [...this.failed].sort(),
      playedCount: this.playedCount,
      activeLoops: [...this.activeLoops.keys()].sort(),
      lastCue: this.lastCue,
      currentRoomUnit: this.currentRoomUnit,
      muffleHz: MIX_CONFIG.muffle.shutDoorHz,
    };
  }

  dispose(): void {
    this.disposed = true;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.unlockHandler);
      window.removeEventListener('keydown', this.unlockHandler);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }
    for (const active of this.activeLoops.values()) {
      try { active.source.stop(); } catch { /* ignore */ }
      active.source.disconnect();
      active.gain.disconnect();
      active.panner?.disconnect();
    }
    this.activeLoops.clear();
    this.pendingShots = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
