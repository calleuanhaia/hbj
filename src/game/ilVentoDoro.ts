import { resolveAssetUrl } from './assetUrl';
import { getAudioMuted } from './audio';
import {
  buildDanceSbrChart,
  DANCE_SBR_AUDIO_URL,
  DANCE_SBR_BPM,
  DANCE_SBR_CLIMAX_START_SEC,
  DANCE_SBR_DURATION_SEC,
  DANCE_SBR_STEP_SEC,
} from './danceSteelBallRun';
import {
  buildItsGoingDownChart,
  ITS_GOING_DOWN_AUDIO_URL,
  ITS_GOING_DOWN_BPM,
  ITS_GOING_DOWN_CLIMAX_START_SEC,
  ITS_GOING_DOWN_DURATION_SEC,
  ITS_GOING_DOWN_STEP_SEC,
} from './itsGoingDownNow';
import { ChartNote, RhythmLane } from './rhythmEngine';

// Exact MP3 asset uploaded for "Il Vento d'Oro" (3:45 Piano Drop + Golden Wind Climax)
export const IL_VENTO_AUDIO_URL = resolveAssetUrl(
  'assets/aistudio/VFvHWiWmG_0-1a1c1f5bfb513b8dea1bd2b25d33172c457_fe30beef.mp3'
);

// Measured from the MP3 waveform (135 BPM main groove, 34.34s total file duration)
export const IL_VENTO_BPM = 135;
export const STEP_SEC = 60 / IL_VENTO_BPM / 4; // 16th-note duration (~0.1111s)
export const IL_VENTO_DURATION_SEC = 33.6;
export const IL_VENTO_CLIMAX_START_SEC = 17.8;

export type RhythmTrackId = 'il_vento' | 'dance_sbr' | 'its_going_down';

export const ALL_RHYTHM_TRACK_IDS: readonly RhythmTrackId[] = [
  'il_vento',
  'dance_sbr',
  'its_going_down',
];

export interface TrackMetadata {
  id: RhythmTrackId;
  title: string;
  subtitle: string;
  audioUrl: string;
  bpm: number;
  musicalKey: string;
  durationSec: number;
  climaxStartSec: number;
  stepSec: number;
  anchorSec: number;
  trialOffsetSec: number;
  loopStartSec: number;
  loopEndSec: number;
}

export const TRACK_CATALOG: Record<RhythmTrackId, TrackMetadata> = {
  il_vento: {
    id: 'il_vento',
    title: 'Il Vento d’Oro',
    subtitle: '3:45 Piano Drop',
    audioUrl: IL_VENTO_AUDIO_URL,
    bpm: IL_VENTO_BPM,
    musicalKey: 'B Minor',
    durationSec: IL_VENTO_DURATION_SEC,
    climaxStartSec: IL_VENTO_CLIMAX_START_SEC,
    stepSec: STEP_SEC,
    anchorSec: 1.85,
    trialOffsetSec: 1.85,
    loopStartSec: 1.85,
    loopEndSec: 32.5,
  },
  dance_sbr: {
    id: 'dance_sbr',
    title: 'Dance With Steel Ball Run',
    subtitle: 'Golden Spin Disco Remix',
    audioUrl: DANCE_SBR_AUDIO_URL,
    bpm: DANCE_SBR_BPM,
    musicalKey: 'E Minor',
    durationSec: DANCE_SBR_DURATION_SEC,
    climaxStartSec: DANCE_SBR_CLIMAX_START_SEC,
    stepSec: DANCE_SBR_STEP_SEC,
    anchorSec: 0,
    trialOffsetSec: 11.55,
    loopStartSec: 11.55,
    loopEndSec: 84.5,
  },
  its_going_down: {
    id: 'its_going_down',
    title: "It's Going Down Now",
    subtitle: 'Persona 3 Reload · Disturbing the Peace',
    audioUrl: ITS_GOING_DOWN_AUDIO_URL,
    bpm: ITS_GOING_DOWN_BPM,
    musicalKey: 'C Minor',
    durationSec: ITS_GOING_DOWN_DURATION_SEC,
    climaxStartSec: ITS_GOING_DOWN_CLIMAX_START_SEC,
    stepSec: ITS_GOING_DOWN_STEP_SEC,
    anchorSec: 0.28,
    trialOffsetSec: 33.1,
    loopStartSec: 11.2,
    loopEndSec: 67.5,
  },
};

export function getRhythmTrackMeta(trackId: RhythmTrackId): TrackMetadata {
  return TRACK_CATALOG[trackId];
}

export interface LeadEvent {
  timeSec: number;
  midi: number;
  durationSec: number;
  lane: RhythmLane;
  isClimax?: boolean;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI constants in B minor (B, C#, D, E, F#, G, A, A#) for crisp hit-feedback harmonics
const FS4 = 66;
const G4 = 67;
const A4 = 69;
const AS4 = 70;
const B4 = 71;
const CS5 = 73;
const D5 = 74;
const E5 = 76;
const FS5 = 78;
const G5 = 79;
const A5 = 81;
const B5 = 83;

/**
 * Sample-accurate chart mapped directly to the waveform onsets of the uploaded MP3:
 * - 0.00s..1.84s: DJ tape scratch / rewind intro (notes scroll into view!)
 * - 1.85s..7.15s: Iconic 3:45 solo piano motif & cascade
 * - 7.15s..10.74s: Orchestral tension build-up
 * - 10.74s..17.80s: Full band + drums drop
 * - 17.82s..32.80s: "JOJO! GOLDEN WIND!" dual climax chorus + final chord
 */
export const IL_VENTO_LEAD_EVENTS: LeadEvent[] = [
  // === ACT 1: 3:45 Piano Solo Intro (1.85s .. 7.15s) ===
  { timeSec: 1.852, midi: B4, durationSec: 0.36, lane: 1 },
  { timeSec: 2.299, midi: D5, durationSec: 0.42, lane: 2 },
  { timeSec: 2.897, midi: B4, durationSec: 0.14, lane: 0 },
  { timeSec: 3.045, midi: CS5, durationSec: 0.14, lane: 1 },
  { timeSec: 3.197, midi: D5, durationSec: 0.15, lane: 2 },
  { timeSec: 3.36, midi: FS5, durationSec: 0.15, lane: 3 },
  { timeSec: 3.528, midi: E5, durationSec: 0.28, lane: 2 },

  { timeSec: 3.68, midi: D5, durationSec: 0.24, lane: 1 },
  { timeSec: 4.003, midi: E5, durationSec: 0.24, lane: 2 },
  { timeSec: 4.318, midi: B4, durationSec: 0.18, lane: 0 },
  { timeSec: 4.506, midi: D5, durationSec: 0.22, lane: 1 },
  { timeSec: 4.801, midi: E5, durationSec: 0.17, lane: 2 },
  { timeSec: 4.973, midi: FS5, durationSec: 0.24, lane: 3 },
  { timeSec: 5.292, midi: D5, durationSec: 0.16, lane: 1 },
  { timeSec: 5.46, midi: E5, durationSec: 0.24, lane: 2 },
  { timeSec: 5.787, midi: FS5, durationSec: 0.2, lane: 3 },
  { timeSec: 6.01, midi: E5, durationSec: 0.15, lane: 2 },
  { timeSec: 6.166, midi: D5, durationSec: 0.15, lane: 1 },
  { timeSec: 6.322, midi: CS5, durationSec: 0.15, lane: 0 },
  { timeSec: 6.469, midi: D5, durationSec: 0.32, lane: 2 },
  { timeSec: 6.932, midi: FS5, durationSec: 0.28, lane: 3 },

  // === ACT 2: Strings & Vocal Build-Up (7.15s .. 10.74s) ===
  { timeSec: 7.156, midi: B4, durationSec: 0.28, lane: 1 },
  { timeSec: 7.591, midi: D5, durationSec: 0.24, lane: 2 },
  { timeSec: 7.866, midi: FS4, durationSec: 0.3, lane: 0 },
  { timeSec: 8.293, midi: A4, durationSec: 0.32, lane: 1 },
  { timeSec: 8.756, midi: CS5, durationSec: 0.15, lane: 2 },
  { timeSec: 8.908, midi: D5, durationSec: 0.28, lane: 3 },
  { timeSec: 9.315, midi: B4, durationSec: 0.24, lane: 1 },
  { timeSec: 9.634, midi: G4, durationSec: 0.24, lane: 0 },
  { timeSec: 9.941, midi: D5, durationSec: 0.22, lane: 2 },
  { timeSec: 10.201, midi: CS5, durationSec: 0.2, lane: 1 },
  { timeSec: 10.448, midi: D5, durationSec: 0.15, lane: 2 },
  { timeSec: 10.6, midi: E5, durationSec: 0.15, lane: 3 },

  // === ACT 3: Full Band & Orchestra Drop (10.74s .. 17.80s) ===
  { timeSec: 10.744, midi: B4, durationSec: 0.26, lane: 0 },
  { timeSec: 10.903, midi: D5, durationSec: 0.22, lane: 2 },
  { timeSec: 11.207, midi: CS5, durationSec: 0.15, lane: 1 },
  { timeSec: 11.358, midi: FS5, durationSec: 0.18, lane: 3 },
  { timeSec: 11.558, midi: E5, durationSec: 0.24, lane: 2 },
  { timeSec: 11.885, midi: B4, durationSec: 0.22, lane: 0 },
  { timeSec: 12.172, midi: CS5, durationSec: 0.16, lane: 1 },
  { timeSec: 12.336, midi: D5, durationSec: 0.24, lane: 2 },
  { timeSec: 12.655, midi: FS5, durationSec: 0.15, lane: 3 },
  { timeSec: 12.807, midi: E5, durationSec: 0.15, lane: 2 },
  { timeSec: 12.955, midi: D5, durationSec: 0.22, lane: 1 },
  { timeSec: 13.254, midi: B4, durationSec: 0.15, lane: 0 },
  { timeSec: 13.41, midi: D5, durationSec: 0.24, lane: 2 },
  { timeSec: 13.729, midi: E5, durationSec: 0.24, lane: 3 },
  { timeSec: 14.056, midi: CS5, durationSec: 0.2, lane: 1 },
  { timeSec: 14.3, midi: B4, durationSec: 0.14, lane: 0 },
  { timeSec: 14.435, midi: D5, durationSec: 0.22, lane: 2 },
  { timeSec: 14.699, midi: FS5, durationSec: 0.24, lane: 3 },
  { timeSec: 14.986, midi: CS5, durationSec: 0.2, lane: 1 },
  { timeSec: 15.209, midi: E5, durationSec: 0.22, lane: 2 },
  { timeSec: 15.513, midi: B4, durationSec: 0.15, lane: 0 },
  { timeSec: 15.66, midi: D5, durationSec: 0.24, lane: 1 },
  { timeSec: 15.984, midi: FS5, durationSec: 0.15, lane: 3 },
  { timeSec: 16.131, midi: E5, durationSec: 0.24, lane: 2 },
  { timeSec: 16.467, midi: D5, durationSec: 0.16, lane: 1 },
  { timeSec: 16.63, midi: B4, durationSec: 0.24, lane: 0 },
  { timeSec: 16.957, midi: D5, durationSec: 0.17, lane: 2 },
  { timeSec: 17.129, midi: E5, durationSec: 0.22, lane: 3 },
  { timeSec: 17.424, midi: CS5, durationSec: 0.2, lane: 1 },
  { timeSec: 17.676, midi: AS4, durationSec: 0.15, lane: 2 },

  // === ACT 4: "JOJO! GOLDEN WIND!" Climax Chorus 1 (17.82s .. 24.85s) ===
  { timeSec: 17.82, midi: FS5, durationSec: 0.32, lane: 3, isClimax: true },
  { timeSec: 18.063, midi: D5, durationSec: 0.17, lane: 2, isClimax: true },
  { timeSec: 18.239, midi: B4, durationSec: 0.15, lane: 0, isClimax: true },
  { timeSec: 18.394, midi: CS5, durationSec: 0.15, lane: 1, isClimax: true },
  { timeSec: 18.55, midi: D5, durationSec: 0.15, lane: 2, isClimax: true },
  { timeSec: 18.698, midi: E5, durationSec: 0.15, lane: 3, isClimax: true },
  { timeSec: 18.849, midi: D5, durationSec: 0.16, lane: 2, isClimax: true },
  { timeSec: 19.017, midi: CS5, durationSec: 0.16, lane: 1, isClimax: true },
  { timeSec: 19.188, midi: B4, durationSec: 0.24, lane: 0, isClimax: true },
  { timeSec: 19.488, midi: CS5, durationSec: 0.15, lane: 1, isClimax: true },
  { timeSec: 19.635, midi: D5, durationSec: 0.24, lane: 2, isClimax: true },
  { timeSec: 19.947, midi: FS5, durationSec: 0.15, lane: 3, isClimax: true },
  { timeSec: 20.094, midi: D5, durationSec: 0.22, lane: 1, isClimax: true },
  { timeSec: 20.354, midi: E5, durationSec: 0.15, lane: 2, isClimax: true },
  { timeSec: 20.501, midi: G5, durationSec: 0.22, lane: 3, isClimax: true },
  { timeSec: 20.769, midi: B4, durationSec: 0.24, lane: 0, isClimax: true },
  { timeSec: 21.064, midi: D5, durationSec: 0.15, lane: 1, isClimax: true },
  { timeSec: 21.216, midi: E5, durationSec: 0.22, lane: 2, isClimax: true },
  { timeSec: 21.483, midi: B5, durationSec: 0.28, lane: 3, isClimax: true },
  { timeSec: 21.703, midi: A5, durationSec: 0.15, lane: 2, isClimax: true },
  { timeSec: 21.85, midi: G5, durationSec: 0.24, lane: 1, isClimax: true },
  { timeSec: 22.15, midi: FS5, durationSec: 0.15, lane: 0, isClimax: true },
  { timeSec: 22.297, midi: G5, durationSec: 0.16, lane: 2, isClimax: true },
  { timeSec: 22.465, midi: A5, durationSec: 0.22, lane: 3, isClimax: true },
  { timeSec: 22.744, midi: E5, durationSec: 0.2, lane: 1, isClimax: true },
  { timeSec: 22.964, midi: FS5, durationSec: 0.16, lane: 2, isClimax: true },
  { timeSec: 23.131, midi: G5, durationSec: 0.24, lane: 3, isClimax: true },
  { timeSec: 23.443, midi: D5, durationSec: 0.16, lane: 0, isClimax: true },
  { timeSec: 23.602, midi: E5, durationSec: 0.24, lane: 1, isClimax: true },
  { timeSec: 23.91, midi: FS5, durationSec: 0.16, lane: 2, isClimax: true },
  { timeSec: 24.077, midi: B5, durationSec: 0.26, lane: 3, isClimax: true },
  { timeSec: 24.409, midi: E5, durationSec: 0.22, lane: 1, isClimax: true },
  { timeSec: 24.692, midi: FS5, durationSec: 0.14, lane: 2, isClimax: true },
  { timeSec: 24.828, midi: D5, durationSec: 0.14, lane: 0, isClimax: true },

  // === ACT 5: "JOJO! GOLDEN WIND!" Climax Chorus 2 & Finale (24.96s .. 32.80s) ===
  { timeSec: 24.967, midi: FS5, durationSec: 0.34, lane: 3, isClimax: true },
  { timeSec: 25.239, midi: D5, durationSec: 0.2, lane: 2, isClimax: true },
  { timeSec: 25.47, midi: B4, durationSec: 0.15, lane: 0, isClimax: true },
  { timeSec: 25.626, midi: CS5, durationSec: 0.15, lane: 1, isClimax: true },
  { timeSec: 25.777, midi: D5, durationSec: 0.15, lane: 2, isClimax: true },
  { timeSec: 25.933, midi: E5, durationSec: 0.18, lane: 3, isClimax: true },
  { timeSec: 26.117, midi: D5, durationSec: 0.24, lane: 2, isClimax: true },
  { timeSec: 26.424, midi: B4, durationSec: 0.16, lane: 0, isClimax: true },
  { timeSec: 26.588, midi: CS5, durationSec: 0.15, lane: 1, isClimax: true },
  { timeSec: 26.743, midi: FS5, durationSec: 0.15, lane: 3, isClimax: true },
  { timeSec: 26.895, midi: E5, durationSec: 0.24, lane: 2, isClimax: true },
  { timeSec: 27.21, midi: D5, durationSec: 0.15, lane: 1, isClimax: true },
  { timeSec: 27.366, midi: B4, durationSec: 0.22, lane: 0, isClimax: true },
  { timeSec: 27.625, midi: D5, durationSec: 0.14, lane: 2, isClimax: true },
  { timeSec: 27.761, midi: FS5, durationSec: 0.22, lane: 3, isClimax: true },
  { timeSec: 28.044, midi: E5, durationSec: 0.18, lane: 1, isClimax: true },
  { timeSec: 28.252, midi: B4, durationSec: 0.24, lane: 0, isClimax: true },
  { timeSec: 28.567, midi: D5, durationSec: 0.16, lane: 2, isClimax: true },
  { timeSec: 28.731, midi: G5, durationSec: 0.15, lane: 3, isClimax: true },
  { timeSec: 28.882, midi: FS5, durationSec: 0.15, lane: 1, isClimax: true },
  { timeSec: 29.034, midi: E5, durationSec: 0.24, lane: 0, isClimax: true },
  { timeSec: 29.345, midi: D5, durationSec: 0.15, lane: 2, isClimax: true },
  { timeSec: 29.501, midi: FS5, durationSec: 0.15, lane: 3, isClimax: true },
  { timeSec: 29.657, midi: E5, durationSec: 0.17, lane: 2, isClimax: true },
  { timeSec: 29.828, midi: D5, durationSec: 0.16, lane: 1, isClimax: true },
  { timeSec: 29.992, midi: B4, durationSec: 0.15, lane: 0, isClimax: true },
  { timeSec: 30.143, midi: CS5, durationSec: 0.15, lane: 1, isClimax: true },
  { timeSec: 30.299, midi: D5, durationSec: 0.2, lane: 2, isClimax: true },
  { timeSec: 30.511, midi: FS5, durationSec: 0.26, lane: 3, isClimax: true },
  { timeSec: 30.822, midi: E5, durationSec: 0.28, lane: 1, isClimax: true },
  { timeSec: 31.177, midi: D5, durationSec: 0.15, lane: 2, isClimax: true },
  { timeSec: 31.325, midi: A5, durationSec: 0.32, lane: 3, isClimax: true },
  { timeSec: 31.74, midi: FS5, durationSec: 0.28, lane: 1, isClimax: true },
  { timeSec: 32.103, midi: B5, durationSec: 0.78, lane: 3, isClimax: true },
];

export function buildIlVentoChart(): ChartNote[] {
  return IL_VENTO_LEAD_EVENTS.map((ev, idx) => ({
    id: idx + 1,
    lane: ev.lane,
    timeSec: ev.timeSec,
    durationSec: ev.durationSec,
    midi: ev.midi,
    isClimax: ev.isClimax,
  }));
}

export function buildTrackChart(trackId: RhythmTrackId): ChartNote[] {
  if (trackId === 'dance_sbr') return buildDanceSbrChart();
  if (trackId === 'its_going_down') return buildItsGoingDownChart();
  return buildIlVentoChart();
}

export interface IlVentoSynthController {
  start: (offsetSec?: number, loop?: boolean) => Promise<void>;
  pause: () => void;
  resume: () => void;
  getCurrentTimeSec: () => number;
  isUsingBuffer: () => boolean;
  syncMute: (muted: boolean) => void;
  getFrequencyData: (target: Uint8Array) => boolean;
  scheduleUpTo: (songTimeSec: number) => void;
  playHitFeedback: (midi: number, isClimax?: boolean) => void;
  playMissFeedback: () => void;
  dispose: () => void;
}

const cachedBuffers: Record<RhythmTrackId, AudioBuffer | null> = {
  il_vento: null,
  dance_sbr: null,
  its_going_down: null,
};
const decodePromises: Record<RhythmTrackId, Promise<AudioBuffer | null> | null> = {
  il_vento: null,
  dance_sbr: null,
  its_going_down: null,
};

function getOrCreateRhythmCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    __juliaRhythmCtx?: AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  if (!w.__juliaRhythmCtx) {
    const AudioCtx = window.AudioContext || w.webkitAudioContext;
    if (!AudioCtx) return null;
    w.__juliaRhythmCtx = new AudioCtx();
  }
  return w.__juliaRhythmCtx;
}

export async function preloadTrackAudio(
  trackId: RhythmTrackId
): Promise<boolean> {
  if (cachedBuffers[trackId]) return true;
  if (decodePromises[trackId]) {
    return Boolean(await decodePromises[trackId]);
  }
  const ctx = getOrCreateRhythmCtx();
  if (!ctx || typeof fetch === 'undefined') return false;

  const { audioUrl } = TRACK_CATALOG[trackId];
  decodePromises[trackId] = fetch(audioUrl)
    .then((res) => {
      if (!res.ok) throw new Error('Audio fetch failed');
      return res.arrayBuffer();
    })
    .then((arr) => ctx.decodeAudioData(arr))
    .then((decoded) => {
      cachedBuffers[trackId] = decoded;
      return decoded;
    })
    .catch(() => {
      decodePromises[trackId] = null;
      return null;
    });

  const result = await decodePromises[trackId];
  return Boolean(result);
}

export async function preloadIlVentoAudio(): Promise<boolean> {
  return preloadTrackAudio('il_vento');
}

export function createTrackSynth(
  trackId: RhythmTrackId = 'il_vento'
): IlVentoSynthController {
  const trackMeta = TRACK_CATALOG[trackId];
  let sourceNode: AudioBufferSourceNode | null = null;
  let masterGain: GainNode | null = null;
  let musicGain: GainNode | null = null;
  let analyser: AnalyserNode | null = null;
  let htmlAudio: HTMLAudioElement | null = null;

  let isDisposed = false;
  let isPaused = false;
  let isStarted = false;
  let shouldLoop = false;
  let startedCtxTime = 0;
  let pausedOffsetSec = 0;
  let lastMutedState = getAudioMuted();
  let duckRestoreTimer: number | null = null;

  const ensureGraph = (ctx: AudioContext) => {
    if (!masterGain) {
      masterGain = ctx.createGain();
      masterGain.gain.value = getAudioMuted() ? 0 : 1;
      masterGain.connect(ctx.destination);
    }
    if (!analyser) {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      analyser.connect(masterGain);
    }
    if (!musicGain) {
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.88;
      musicGain.connect(analyser);
    }
  };

  const stopBufferSource = () => {
    if (sourceNode) {
      try {
        sourceNode.stop();
      } catch {
        // Ignore already stopped
      }
      try {
        sourceNode.disconnect();
      } catch {
        // Ignore
      }
      sourceNode = null;
    }
  };

  const launchBufferAt = (
    ctx: AudioContext,
    buffer: AudioBuffer,
    offsetSec: number,
    loop = false
  ) => {
    stopBufferSource();
    ensureGraph(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = loop;
    if (loop) {
      src.loopStart = trackMeta.loopStartSec;
      src.loopEnd = Math.min(buffer.duration, trackMeta.loopEndSec);
    }
    src.connect(musicGain!);
    const clampedOffset = Math.max(0, Math.min(buffer.duration - 0.05, offsetSec));
    src.start(0, clampedOffset);
    startedCtxTime = ctx.currentTime - clampedOffset;
    sourceNode = src;
  };

  return {
    async start(offsetSec = 0, loop = false) {
      if (isDisposed) return;
      isPaused = false;
      shouldLoop = loop;
      pausedOffsetSec = offsetSec;
      const ctx = getOrCreateRhythmCtx();

      if (ctx) {
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        ensureGraph(ctx);
        if (!cachedBuffers[trackId]) {
          await preloadTrackAudio(trackId);
        }
        if (isDisposed) return;
        const buf = cachedBuffers[trackId];
        if (buf) {
          launchBufferAt(ctx, buf, offsetSec, loop);
          isStarted = true;
          return;
        }
      }

      // Fallback to HTMLAudioElement if Web Audio decode isn't available
      const audio = new Audio(trackMeta.audioUrl);
      audio.loop = loop;
      audio.volume = getAudioMuted() ? 0 : 0.85;
      audio.muted = getAudioMuted();
      if (offsetSec > 0) {
        audio.addEventListener(
          'loadedmetadata',
          () => {
            if (!isDisposed) {
              try {
                audio.currentTime = offsetSec;
              } catch {
                // Ignore seek error before ready
              }
            }
          },
          { once: true }
        );
      }
      htmlAudio = audio;
      await audio.play().catch(() => {});
      isStarted = true;
    },

    pause() {
      if (!isStarted || isPaused || isDisposed) return;
      isPaused = true;
      const ctx = getOrCreateRhythmCtx();
      if (sourceNode && ctx) {
        pausedOffsetSec = Math.max(0, ctx.currentTime - startedCtxTime);
        stopBufferSource();
      } else if (htmlAudio) {
        pausedOffsetSec = htmlAudio.currentTime;
        htmlAudio.pause();
      }
    },

    resume() {
      if (!isStarted || !isPaused || isDisposed) return;
      isPaused = false;
      const ctx = getOrCreateRhythmCtx();
      const buf = cachedBuffers[trackId];
      if (buf && ctx) {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        launchBufferAt(ctx, buf, pausedOffsetSec, shouldLoop);
      } else if (htmlAudio) {
        htmlAudio.currentTime = pausedOffsetSec;
        htmlAudio.play().catch(() => {});
      }
    },

    getCurrentTimeSec() {
      if (!isStarted) return 0;
      if (isPaused) return pausedOffsetSec;
      const ctx = getOrCreateRhythmCtx();
      if (sourceNode && ctx) {
        return Math.max(0, ctx.currentTime - startedCtxTime);
      }
      if (htmlAudio) {
        return htmlAudio.currentTime;
      }
      return pausedOffsetSec;
    },

    isUsingBuffer() {
      return Boolean(sourceNode);
    },

    syncMute(muted: boolean) {
      if (muted === lastMutedState) return;
      lastMutedState = muted;
      const ctx = getOrCreateRhythmCtx();
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.015);
      }
      if (htmlAudio) {
        htmlAudio.muted = muted;
        htmlAudio.volume = muted ? 0 : 0.85;
      }
    },

    getFrequencyData(target: Uint8Array) {
      if (!analyser || isPaused || lastMutedState) return false;
      analyser.getByteFrequencyData(target as Uint8Array<ArrayBuffer>);
      return true;
    },

    scheduleUpTo() {
      // Real MP3 playback is sample-clock driven; no synth lookahead needed.
    },

    playHitFeedback(midi: number, isClimax = false) {
      const ctx = getOrCreateRhythmCtx();
      if (!ctx || getAudioMuted()) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      ensureGraph(ctx);
      if (musicGain) {
        musicGain.gain.setTargetAtTime(0.92, ctx.currentTime, 0.02);
      }

      // Subtle tactile chime layered cleanly under the MP3 so hits feel crisp
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = isClimax ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi + 12), now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(isClimax ? 0.05 : 0.038, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0006, now + 0.09);
      osc.connect(env);
      env.connect(masterGain!);
      osc.start(now);
      osc.stop(now + 0.1);
    },

    playMissFeedback() {
      const ctx = getOrCreateRhythmCtx();
      if (!ctx || getAudioMuted()) return;
      ensureGraph(ctx);

      // Authentic Guitar Hero brief track duck + low mute thud on miss
      if (musicGain) {
        musicGain.gain.setTargetAtTime(0.45, ctx.currentTime, 0.015);
        if (duckRestoreTimer !== null) {
          window.clearTimeout(duckRestoreTimer);
        }
        duckRestoreTimer = window.setTimeout(() => {
          const c = getOrCreateRhythmCtx();
          if (musicGain && c && !isDisposed) {
            musicGain.gain.setTargetAtTime(0.88, c.currentTime, 0.05);
          }
        }, 180);
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.085);
      env.gain.setValueAtTime(0.05, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(env);
      env.connect(masterGain!);
      osc.start(now);
      osc.stop(now + 0.105);
    },

    dispose() {
      isDisposed = true;
      if (duckRestoreTimer !== null) {
        window.clearTimeout(duckRestoreTimer);
        duckRestoreTimer = null;
      }
      stopBufferSource();
      if (htmlAudio) {
        htmlAudio.pause();
        htmlAudio.src = '';
        htmlAudio = null;
      }
      try {
        musicGain?.disconnect();
        analyser?.disconnect();
        masterGain?.disconnect();
      } catch {
        // Ignore already disconnected
      }
      musicGain = null;
      analyser = null;
      masterGain = null;
    },
  };
}

export function createIlVentoSynth(): IlVentoSynthController {
  return createTrackSynth('il_vento');
}
