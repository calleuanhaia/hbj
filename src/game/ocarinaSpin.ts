import { resolveAssetUrl } from './assetUrl';
import { getAudioMuted } from './audio';

// Exact uploaded MP3 for Kroi - "SPIN" (Steel Ball Run Anime Opening)
export const SPIN_AUDIO_URL = resolveAssetUrl(
  'assets/aistudio/____________________________________________Kroi__SPIN__-_Warner_Bros._Japan_Anime_7ad9c08d.mp3'
);

// Exact chorus clip: "Spinning, Spinning, itsumo to kawari nai my brain" (59.80s .. 66.15s)
export const SPIN_SEGMENT_START_SEC = 59.8;
export const SPIN_SEGMENT_END_SEC = 66.15;
export const SPIN_SEGMENT_DURATION_SEC =
  SPIN_SEGMENT_END_SEC - SPIN_SEGMENT_START_SEC;

export type OcarinaNoteId = 'left' | 'up' | 'right' | 'down' | 'a';

export interface OcarinaNoteSpec {
  id: OcarinaNoteId;
  symbol: string;
  keyBadge: string;
  label: string;
  freqHz: number;
  color: string;
  textColor: string;
  staffRow: 0 | 1 | 2 | 3 | 4; // 0 = highest line, 4 = lowest line
}

// 5 Ocarina notes pitched to the real B-major/G#-minor scale of Kroi's "SPIN"
// mapped from lowest staff line (C#5) to highest staff line (G#5)
export const OCARINA_NOTE_SPECS: Record<OcarinaNoteId, OcarinaNoteSpec> = {
  a: {
    id: 'a',
    symbol: '★',
    keyBadge: 'SPACE',
    label: 'G#5 · High',
    freqHz: 830.61, // G#5
    color: '#facc15',
    textColor: '#0e1016',
    staffRow: 0,
  },
  up: {
    id: 'up',
    symbol: '▲',
    keyBadge: 'W / ↑',
    label: 'F#5 · C-Up',
    freqHz: 739.99, // F#5
    color: '#38bdf8',
    textColor: '#0e1016',
    staffRow: 1,
  },
  right: {
    id: 'right',
    symbol: '▶',
    keyBadge: 'D / →',
    label: 'E5 · C-Right',
    freqHz: 659.25, // E5
    color: '#fb7185',
    textColor: '#0e1016',
    staffRow: 2,
  },
  left: {
    id: 'left',
    symbol: '◀',
    keyBadge: 'A / ←',
    label: 'D#5 · C-Left',
    freqHz: 622.25, // D#5
    color: '#fde047',
    textColor: '#0e1016',
    staffRow: 3,
  },
  down: {
    id: 'down',
    symbol: '▼',
    keyBadge: 'S / ↓',
    label: 'C#5 · C-Down',
    freqHz: 554.37, // C#5
    color: '#4ade80',
    textColor: '#0e1016',
    staffRow: 4,
  },
};

export interface OcarinaSpinStep {
  index: number;
  note: OcarinaNoteId;
  lyric: string;
  atMs: number;
  durationSec: number;
}

// 11-note melody of "Spinning, Spinning, itsumo to kawari nai my brain"
// so each note Julia plays literally forms the song on the Ocarina.
export const OCARINA_SPIN_SEQUENCE: OcarinaSpinStep[] = [
  { index: 0, note: 'a', lyric: 'Spin-', atMs: 0, durationSec: 0.44 },
  { index: 1, note: 'left', lyric: '-ning!', atMs: 430, durationSec: 0.44 },
  { index: 2, note: 'up', lyric: 'Spin-', atMs: 880, durationSec: 0.42 },
  { index: 3, note: 'left', lyric: '-ning!', atMs: 1300, durationSec: 0.46 },
  { index: 4, note: 'up', lyric: 'Itsu-', atMs: 1780, durationSec: 0.36 },
  { index: 5, note: 'left', lyric: '-mo to', atMs: 2180, durationSec: 0.56 },
  { index: 6, note: 'up', lyric: 'Kawa-', atMs: 2880, durationSec: 0.36 },
  { index: 7, note: 'right', lyric: '-ri', atMs: 3260, durationSec: 0.34 },
  { index: 8, note: 'left', lyric: 'nai', atMs: 3640, durationSec: 0.36 },
  { index: 9, note: 'down', lyric: 'my', atMs: 4040, durationSec: 0.42 },
  { index: 10, note: 'left', lyric: 'BRAIN!!', atMs: 4520, durationSec: 0.95 },
];

export const OCARINA_PERFORMANCE_TOTAL_MS = 5600;

export function mapKeyToOcarinaNote(key: string): OcarinaNoteId | null {
  const lower = key.toLowerCase();
  if (lower === 'w' || key === 'ArrowUp') return 'up';
  if (lower === 's' || key === 'ArrowDown') return 'down';
  if (lower === 'a' || key === 'ArrowLeft') return 'left';
  if (lower === 'd' || key === 'ArrowRight') return 'right';
  if (key === ' ' || key === 'Enter') return 'a';
  return null;
}

export function evaluateOcarinaInput(
  stepIndex: number,
  pressed: OcarinaNoteId
): { matched: boolean; nextIndex: number; completed: boolean } {
  const expected = OCARINA_SPIN_SEQUENCE[stepIndex];
  if (!expected) {
    return {
      matched: false,
      nextIndex: OCARINA_SPIN_SEQUENCE.length,
      completed: true,
    };
  }
  if (pressed === expected.note) {
    const nextIndex = stepIndex + 1;
    return {
      matched: true,
      nextIndex,
      completed: nextIndex >= OCARINA_SPIN_SEQUENCE.length,
    };
  }
  return {
    matched: false,
    nextIndex: stepIndex,
    completed: false,
  };
}

let cachedSpinBuffer: AudioBuffer | null = null;
let spinDecodePromise: Promise<AudioBuffer | null> | null = null;
let cachedOcarinaOutput: AudioNode | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

function getSpinAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    __juliaOcarinaCtx?: AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  if (!w.__juliaOcarinaCtx) {
    const AudioCtx = window.AudioContext || w.webkitAudioContext;
    if (!AudioCtx) return null;
    w.__juliaOcarinaCtx = new AudioCtx();
  }
  if (w.__juliaOcarinaCtx.state === 'suspended') {
    w.__juliaOcarinaCtx.resume().catch(() => {});
  }
  return w.__juliaOcarinaCtx;
}

function getOcarinaReverbBus(ctx: AudioContext): AudioNode {
  if (cachedOcarinaOutput) return cachedOcarinaOutput;

  const dry = ctx.createGain();
  dry.gain.value = 1.0;

  const delay = ctx.createDelay(0.6);
  delay.delayTime.value = 0.145;

  const echoFilter = ctx.createBiquadFilter();
  echoFilter.type = 'lowpass';
  echoFilter.frequency.value = 1650;

  const feedback = ctx.createGain();
  feedback.gain.value = 0.28;

  const wet = ctx.createGain();
  wet.gain.value = 0.34;

  const bus = ctx.createGain();
  bus.gain.value = 1.0;

  bus.connect(dry);
  dry.connect(ctx.destination);

  bus.connect(delay);
  delay.connect(echoFilter);
  echoFilter.connect(feedback);
  feedback.connect(delay);
  echoFilter.connect(wet);
  wet.connect(ctx.destination);

  cachedOcarinaOutput = bus;
  return bus;
}

function getOcarinaBreathBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer) return cachedNoiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.12);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buf;
  return buf;
}

export async function preloadSpinClip(): Promise<boolean> {
  if (cachedSpinBuffer) return true;
  if (spinDecodePromise) {
    return Boolean(await spinDecodePromise);
  }
  const ctx = getSpinAudioCtx();
  if (!ctx || typeof fetch === 'undefined') return false;

  spinDecodePromise = fetch(SPIN_AUDIO_URL)
    .then((res) => {
      if (!res.ok) throw new Error('Failed to load SPIN MP3');
      return res.arrayBuffer();
    })
    .then((arr) => ctx.decodeAudioData(arr))
    .then((decoded) => {
      cachedSpinBuffer = decoded;
      return decoded;
    })
    .catch(() => {
      spinDecodePromise = null;
      return null;
    });

  return Boolean(await spinDecodePromise);
}

// Synthesizes a warm Zelda: Ocarina of Time ceramic vessel flute tone
// with breath chuff, warm sine+triangle body, delayed vibrato, and temple hall echo.
export function playOcarinaFluteNote(
  note: OcarinaNoteId,
  durationSec = 0.56
): void {
  const ctx = getSpinAudioCtx();
  if (!ctx || getAudioMuted()) return;
  const spec = OCARINA_NOTE_SPECS[note];
  const now = ctx.currentTime;
  const bus = getOcarinaReverbBus(ctx);

  // 1. Vessel resonance body (warm sine + subtle soft triangle harmonic)
  const mainOsc = ctx.createOscillator();
  const bodyOsc = ctx.createOscillator();
  const bodyFilter = ctx.createBiquadFilter();
  const bodyGain = ctx.createGain();
  const masterEnv = ctx.createGain();

  mainOsc.type = 'sine';
  mainOsc.frequency.setValueAtTime(spec.freqHz * 0.988, now);
  mainOsc.frequency.exponentialRampToValueAtTime(spec.freqHz, now + 0.032);

  bodyOsc.type = 'triangle';
  bodyOsc.frequency.setValueAtTime(spec.freqHz, now);
  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(spec.freqHz * 2.15, now);
  bodyGain.gain.setValueAtTime(0.24, now);

  // 2. Expressive Zelda vibrato fading in gently after attack
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(5.3, now);
  lfoGain.gain.setValueAtTime(0.0, now);
  lfoGain.gain.linearRampToValueAtTime(4.2, now + 0.14);
  lfo.connect(lfoGain);
  lfoGain.connect(mainOsc.frequency);
  lfoGain.connect(bodyOsc.frequency);

  // 3. Soft mouthpiece breath chuff on attack
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getOcarinaBreathBuffer(ctx);
  const breathFilter = ctx.createBiquadFilter();
  breathFilter.type = 'bandpass';
  breathFilter.frequency.setValueAtTime(Math.min(2400, spec.freqHz * 1.9), now);
  breathFilter.Q.value = 2.4;
  const breathGain = ctx.createGain();
  breathGain.gain.setValueAtTime(0.001, now);
  breathGain.gain.linearRampToValueAtTime(0.055, now + 0.015);
  breathGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);

  noiseSrc.connect(breathFilter);
  breathFilter.connect(breathGain);
  breathGain.connect(bus);

  // 4. Warm envelope (blow-in -> sustain -> gentle tail)
  const holdEnd = Math.max(0.14, durationSec - 0.14);
  masterEnv.gain.setValueAtTime(0.001, now);
  masterEnv.gain.linearRampToValueAtTime(0.24, now + 0.032);
  masterEnv.gain.setValueAtTime(0.21, now + holdEnd);
  masterEnv.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

  mainOsc.connect(masterEnv);
  bodyOsc.connect(bodyFilter);
  bodyFilter.connect(bodyGain);
  bodyGain.connect(masterEnv);
  masterEnv.connect(bus);

  mainOsc.start(now);
  bodyOsc.start(now);
  lfo.start(now);
  noiseSrc.start(now);

  const stopAt = now + durationSec + 0.04;
  mainOsc.stop(stopAt);
  bodyOsc.stop(stopAt);
  lfo.stop(stopAt);
  noiseSrc.stop(now + 0.1);
}

export function playOcarinaSpinPerformance(
  onStep?: (stepIdx: number) => void,
  onDone?: () => void
): () => void {
  const timers: number[] = [];
  let cancelled = false;

  OCARINA_SPIN_SEQUENCE.forEach((step) => {
    const t = window.setTimeout(() => {
      if (cancelled) return;
      onStep?.(step.index);
      playOcarinaFluteNote(step.note, step.durationSec);
    }, step.atMs);
    timers.push(t);
  });

  const endTimer = window.setTimeout(() => {
    if (cancelled) return;
    onDone?.();
  }, OCARINA_PERFORMANCE_TOTAL_MS);
  timers.push(endTimer);

  return () => {
    cancelled = true;
    timers.forEach((id) => window.clearTimeout(id));
  };
}

export function playOcarinaWrongNote(): void {
  const ctx = getSpinAudioCtx();
  if (!ctx || getAudioMuted()) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(195, now);
  osc.frequency.exponentialRampToValueAtTime(135, now + 0.15);
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playZeldaSongSolvedChime(): void {
  const ctx = getSpinAudioCtx();
  if (!ctx || getAudioMuted()) return;
  const bus = getOcarinaReverbBus(ctx);
  // Classic Zelda puzzle-solved ascending arpeggio
  const notes = [783.99, 739.99, 622.25, 440.0, 415.3, 659.25, 830.61, 1046.5];
  notes.forEach((freq, idx) => {
    const start = ctx.currentTime + idx * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + (idx === 7 ? 0.45 : 0.16));
    osc.connect(gain);
    gain.connect(bus);
    osc.start(start);
    osc.stop(start + (idx === 7 ? 0.48 : 0.18));
  });
}

export interface SpinClipPlayer {
  play: (volume?: number) => Promise<void>;
  stop: () => void;
  isPlaying: () => boolean;
  getElapsedSec: () => number;
  dispose: () => void;
}

export function createSpinClipPlayer(): SpinClipPlayer {
  let sourceNode: AudioBufferSourceNode | null = null;
  let gainNode: GainNode | null = null;
  let htmlAudio: HTMLAudioElement | null = null;
  let stopTimer: number | null = null;
  let playing = false;
  let startedAtMs = 0;
  let disposed = false;

  const clearTimers = () => {
    if (stopTimer !== null) {
      window.clearTimeout(stopTimer);
      stopTimer = null;
    }
  };

  const stop = () => {
    clearTimers();
    playing = false;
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
    if (gainNode) {
      try {
        gainNode.disconnect();
      } catch {
        // Ignore
      }
      gainNode = null;
    }
    if (htmlAudio) {
      htmlAudio.pause();
      htmlAudio.src = '';
      htmlAudio = null;
    }
  };

  return {
    async play(volume = 0.85) {
      if (disposed) return;
      stop();

      const ctx = getSpinAudioCtx();
      if (ctx) {
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        if (!cachedSpinBuffer) {
          await preloadSpinClip();
        }
        if (disposed) return;

        if (cachedSpinBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = cachedSpinBuffer;
          const gain = ctx.createGain();
          gain.gain.value = getAudioMuted() ? 0 : volume;
          src.connect(gain);
          gain.connect(ctx.destination);

          const startOffset = Math.min(
            SPIN_SEGMENT_START_SEC,
            Math.max(0, cachedSpinBuffer.duration - 1)
          );
          const dur = Math.min(
            SPIN_SEGMENT_DURATION_SEC,
            cachedSpinBuffer.duration - startOffset
          );

          src.start(0, startOffset, dur);
          sourceNode = src;
          gainNode = gain;
          playing = true;
          startedAtMs = performance.now();

          src.onended = () => {
            if (sourceNode === src) {
              playing = false;
            }
          };
          stopTimer = window.setTimeout(() => {
            playing = false;
          }, dur * 1000 + 60);
          return;
        }
      }

      // HTMLAudio fallback strictly clipped to [SPIN_SEGMENT_START_SEC .. SPIN_SEGMENT_END_SEC]
      const audio = new Audio(SPIN_AUDIO_URL);
      audio.volume = getAudioMuted() ? 0 : volume;
      audio.muted = getAudioMuted();
      const seekToSegment = () => {
        try {
          audio.currentTime = SPIN_SEGMENT_START_SEC;
        } catch {
          // Ignore seek errors before metadata
        }
      };
      audio.addEventListener('loadedmetadata', seekToSegment, { once: true });
      audio.addEventListener('timeupdate', () => {
        if (audio.currentTime >= SPIN_SEGMENT_END_SEC) {
          audio.pause();
          playing = false;
        }
      });
      htmlAudio = audio;
      playing = true;
      startedAtMs = performance.now();
      await audio.play().catch(() => {
        playing = false;
      });
      stopTimer = window.setTimeout(() => {
        if (htmlAudio === audio) {
          audio.pause();
          playing = false;
        }
      }, SPIN_SEGMENT_DURATION_SEC * 1000 + 120);
    },

    stop,

    isPlaying() {
      return playing;
    },

    getElapsedSec() {
      if (!playing) return 0;
      return Math.min(
        SPIN_SEGMENT_DURATION_SEC,
        (performance.now() - startedAtMs) / 1000
      );
    },

    dispose() {
      disposed = true;
      stop();
    },
  };
}
