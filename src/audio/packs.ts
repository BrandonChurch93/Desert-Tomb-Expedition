// Text-only pack index imported at build time (kit/12-SOUND.md §10).
// Audio binaries live in public/audio/ (gitignored) and are fetched lazily after first frame.
import packIndexData from '../../audio/packs.json';

export interface SoundTakeSlice {
  startS: number;
  durationS: number;
}

export interface SoundCueEntry {
  pack: string;
  type: 'shot' | 'loop';
  channels: number;
  takes: SoundTakeSlice[];
}

export interface SoundPackEntry {
  file: string;
  bytes: number;
  channels: number;
  bitrate: string;
  cueCount: number;
  durationS: number;
}

export interface SoundPackIndex {
  version: number;
  format: string;
  sampleRate: number;
  totalBytes: number;
  cueCount: number;
  packs: Record<string, SoundPackEntry>;
  cues: Record<string, SoundCueEntry>;
}

export const SOUND_PACK_INDEX = packIndexData as SoundPackIndex;

export function hasPackCue(cueId: string): boolean {
  const entry = SOUND_PACK_INDEX.cues[cueId];
  return Boolean(entry && entry.takes.length > 0);
}
