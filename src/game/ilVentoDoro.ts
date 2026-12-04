import { getAudioMuted } from './audio';
import { ChartNote, RhythmLane } from './rhythmEngine';

// Faithful 132 BPM B-minor ("Il Vento d'Oro" 3:45 Piano Drop + Climax Hook)
export const IL_VENTO_BPM = 132;
export const STEP_SEC = 60 / IL_VENTO_BPM / 4; // 16th-note duration (~0.1136s)

export interface BackingEvent {
  step: number;
  kind: 'bass' | 'chord' | 'kick' | 'snare' | 'hat';
  midiNotes?: number[];
  durationSteps?: number;
  gain?: number;
}

export interface LeadEvent {
  step: number;
  midi: number;
  durationSteps: number;
  lane: RhythmLane;
  isClimax?: boolean;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI constants in B minor (B, C#, D, E, F#, G, A, A#)
const B2 = 47;
const E2 = 40;
const FS2 = 42;
const G2 = 43;
const A2 = 45;
const B3 = 59;
const D4 = 62;
const E4 = 64;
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
 * Core 24-second arrangement of the iconic 3:45 "Il Vento d'Oro" piano solo drop
 * leading into the explosive Golden Wind climax riff.
 * Steps 0..15: 1-bar dramatic count-in (piano Bm chord hit + crisp hi-hat count)
 * Steps 16..79: Iconic 3:45 syncopated piano solo motif (Bm -> G -> Em -> F#)
 * Steps 80..143: Ascending 16th piano cascade & octave drive
 * Steps 144..207: Explosive "JoJo! Golden Wind!" piano + brass climax drop
 */
export const IL_VENTO_LEAD_EVENTS: LeadEvent[] = [
  // === PHRASE 1: The famous 3:45 Piano Drop (Bars 2–3, steps 16..47) ===
  { step: 16, midi: B4, durationSteps: 4, lane: 1 },
  { step: 20, midi: D5, durationSteps: 2, lane: 2 },
  { step: 22, midi: B4, durationSteps: 2, lane: 1 },
  { step: 24, midi: CS5, durationSteps: 2, lane: 2 },
  { step: 26, midi: D5, durationSteps: 2, lane: 3 },
  { step: 28, midi: B4, durationSteps: 2, lane: 1 },
  { step: 30, midi: FS4, durationSteps: 2, lane: 0 },

  { step: 32, midi: B4, durationSteps: 3, lane: 1 },
  { step: 36, midi: D5, durationSteps: 2, lane: 2 },
  { step: 38, midi: E5, durationSteps: 2, lane: 3 },
  { step: 40, midi: D5, durationSteps: 2, lane: 2 },
  { step: 42, midi: CS5, durationSteps: 2, lane: 1 },
  { step: 44, midi: B4, durationSteps: 2, lane: 0 },
  { step: 46, midi: AS4, durationSteps: 2, lane: 1 },

  // === PHRASE 2: Syncopated Piano Response (Bars 4–5, steps 48..79) ===
  { step: 48, midi: B4, durationSteps: 3, lane: 1 },
  { step: 52, midi: D5, durationSteps: 2, lane: 2 },
  { step: 54, midi: FS5, durationSteps: 3, lane: 3 },
  { step: 58, midi: E5, durationSteps: 2, lane: 2 },
  { step: 60, midi: D5, durationSteps: 2, lane: 1 },
  { step: 62, midi: CS5, durationSteps: 2, lane: 2 },

  { step: 64, midi: B4, durationSteps: 2, lane: 1 },
  { step: 66, midi: A4, durationSteps: 2, lane: 0 },
  { step: 68, midi: G4, durationSteps: 2, lane: 0 },
  { step: 70, midi: FS4, durationSteps: 2, lane: 1 },
  { step: 72, midi: G4, durationSteps: 2, lane: 2 },
  { step: 74, midi: A4, durationSteps: 2, lane: 3 },
  { step: 76, midi: AS4, durationSteps: 2, lane: 2 },
  { step: 78, midi: CS5, durationSteps: 2, lane: 3 },

  // === PHRASE 3: Driving Piano Solo Cascade (Bars 6–9, steps 80..143) ===
  { step: 80, midi: FS4, durationSteps: 2, lane: 0 },
  { step: 82, midi: B4, durationSteps: 2, lane: 1 },
  { step: 84, midi: CS5, durationSteps: 2, lane: 2 },
  { step: 86, midi: D5, durationSteps: 2, lane: 3 },
  { step: 88, midi: CS5, durationSteps: 2, lane: 2 },
  { step: 90, midi: B4, durationSteps: 2, lane: 1 },
  { step: 92, midi: A4, durationSteps: 2, lane: 0 },
  { step: 94, midi: FS4, durationSteps: 2, lane: 1 },

  { step: 96, midi: G4, durationSteps: 2, lane: 0 },
  { step: 98, midi: B4, durationSteps: 2, lane: 1 },
  { step: 100, midi: D5, durationSteps: 2, lane: 2 },
  { step: 102, midi: G5, durationSteps: 2, lane: 3 },
  { step: 104, midi: FS5, durationSteps: 2, lane: 2 },
  { step: 106, midi: E5, durationSteps: 2, lane: 1 },
  { step: 108, midi: D5, durationSteps: 2, lane: 2 },
  { step: 110, midi: CS5, durationSteps: 2, lane: 3 },

  { step: 112, midi: B4, durationSteps: 2, lane: 0 },
  { step: 114, midi: D5, durationSteps: 2, lane: 1 },
  { step: 116, midi: FS5, durationSteps: 2, lane: 2 },
  { step: 118, midi: E5, durationSteps: 2, lane: 3 },
  { step: 120, midi: D5, durationSteps: 2, lane: 2 },
  { step: 122, midi: CS5, durationSteps: 2, lane: 1 },
  { step: 124, midi: B4, durationSteps: 2, lane: 0 },
  { step: 126, midi: A4, durationSteps: 2, lane: 1 },

  // Rising tension run into the "JOJO! GOLDEN WIND!" drop
  { step: 128, midi: FS4, durationSteps: 2, lane: 0 },
  { step: 130, midi: G4, durationSteps: 2, lane: 1 },
  { step: 132, midi: A4, durationSteps: 2, lane: 2 },
  { step: 134, midi: AS4, durationSteps: 2, lane: 3 },
  { step: 136, midi: B4, durationSteps: 2, lane: 0 },
  { step: 138, midi: CS5, durationSteps: 2, lane: 1 },
  { step: 140, midi: D5, durationSteps: 2, lane: 2 },
  { step: 142, midi: E5, durationSteps: 2, lane: 3 },

  // === PHRASE 4: Explosive "JOJO! GOLDEN WIND!" Climax Drop (Bars 10–13, steps 144..207) ===
  { step: 144, midi: FS5, durationSteps: 4, lane: 3, isClimax: true },
  { step: 148, midi: D5, durationSteps: 2, lane: 2, isClimax: true },
  { step: 150, midi: B4, durationSteps: 2, lane: 0, isClimax: true },
  { step: 152, midi: CS5, durationSteps: 2, lane: 1, isClimax: true },
  { step: 154, midi: D5, durationSteps: 2, lane: 2, isClimax: true },
  { step: 156, midi: E5, durationSteps: 2, lane: 3, isClimax: true },
  { step: 158, midi: FS5, durationSteps: 2, lane: 2, isClimax: true },

  { step: 160, midi: G5, durationSteps: 3, lane: 3, isClimax: true },
  { step: 164, midi: FS5, durationSteps: 2, lane: 2, isClimax: true },
  { step: 166, midi: E5, durationSteps: 2, lane: 1, isClimax: true },
  { step: 168, midi: D5, durationSteps: 2, lane: 0, isClimax: true },
  { step: 170, midi: E5, durationSteps: 2, lane: 1, isClimax: true },
  { step: 172, midi: FS5, durationSteps: 2, lane: 2, isClimax: true },
  { step: 174, midi: B5, durationSteps: 2, lane: 3, isClimax: true },

  { step: 176, midi: A5, durationSteps: 2, lane: 3, isClimax: true },
  { step: 178, midi: G5, durationSteps: 2, lane: 2, isClimax: true },
  { step: 180, midi: FS5, durationSteps: 2, lane: 1, isClimax: true },
  { step: 182, midi: E5, durationSteps: 2, lane: 0, isClimax: true },
  { step: 184, midi: D5, durationSteps: 2, lane: 1, isClimax: true },
  { step: 186, midi: CS5, durationSteps: 2, lane: 2, isClimax: true },
  { step: 188, midi: B4, durationSteps: 4, lane: 0, isClimax: true },

  // Final power resolve
  { step: 192, midi: FS5, durationSteps: 3, lane: 2, isClimax: true },
  { step: 196, midi: A5, durationSteps: 3, lane: 3, isClimax: true },
  { step: 200, midi: B5, durationSteps: 8, lane: 3, isClimax: true },
];

export const IL_VENTO_TOTAL_STEPS = 216;
export const IL_VENTO_DURATION_SEC = IL_VENTO_TOTAL_STEPS * STEP_SEC; // ~24.5s

export function buildIlVentoChart(): ChartNote[] {
  return IL_VENTO_LEAD_EVENTS.map((ev, idx) => ({
    id: idx + 1,
    lane: ev.lane,
    timeSec: ev.step * STEP_SEC,
    durationSec: ev.durationSteps * STEP_SEC,
    midi: ev.midi,
    isClimax: ev.isClimax,
  }));
}

function buildBackingTrack(): BackingEvent[] {
  const events: BackingEvent[] = [];

  // Count-in bar (steps 0..15): crisp hi-hats + dramatic Bm swell
  events.push({ step: 0, kind: 'chord', midiNotes: [B3, D4, FS4], durationSteps: 14, gain: 0.045 });
  for (let beat = 0; beat < 4; beat += 1) {
    events.push({ step: beat * 4, kind: 'hat', gain: 0.08 });
    events.push({ step: beat * 4, kind: 'kick', gain: 0.09 });
  }

  // Chord progression per 16-step bar from step 16 to 207
  // Bm -> G -> Em -> F# repeating with driving octave bass & disco/rock beat
  const chordCycle = [
    { root: B2, chord: [B3, D4, FS4] },
    { root: G2, chord: [G4 - 12, B3, D4] },
    { root: E2, chord: [E4 - 12, G4 - 12, B3] },
    { root: FS2, chord: [FS4 - 12, AS4 - 12, CS5 - 12] },
  ];

  for (let barIdx = 0; barIdx < 12; barIdx += 1) {
    const baseStep = 16 + barIdx * 16;
    const harmony = chordCycle[barIdx % chordCycle.length];
    const isClimaxBar = baseStep >= 144;

    // Bar-start piano/brass pad hit
    events.push({
      step: baseStep,
      kind: 'chord',
      midiNotes: harmony.chord,
      durationSteps: isClimaxBar ? 8 : 12,
      gain: isClimaxBar ? 0.06 : 0.04,
    });
    if (isClimaxBar) {
      events.push({
        step: baseStep + 8,
        kind: 'chord',
        midiNotes: harmony.chord,
        durationSteps: 8,
        gain: 0.055,
      });
    }

    // Driving octave bassline on 8th notes
    for (let eighth = 0; eighth < 8; eighth += 1) {
      const s = baseStep + eighth * 2;
      const octaveUp = eighth % 2 === 1 ? 12 : 0;
      events.push({
        step: s,
        kind: 'bass',
        midiNotes: [harmony.root + octaveUp],
        durationSteps: 2,
        gain: isClimaxBar ? 0.11 : 0.085,
      });
    }

    // Four-on-the-floor kick + crisp 2/4 snare + 8th hi-hats
    for (let q = 0; q < 4; q += 1) {
      events.push({ step: baseStep + q * 4, kind: 'kick', gain: isClimaxBar ? 0.14 : 0.11 });
      if (q === 1 || q === 3) {
        events.push({ step: baseStep + q * 4, kind: 'snare', gain: isClimaxBar ? 0.11 : 0.08 });
      }
      events.push({ step: baseStep + q * 4, kind: 'hat', gain: 0.05 });
      events.push({ step: baseStep + q * 4 + 2, kind: 'hat', gain: 0.065 });
    }
  }

  return events;
}

const BACKING_EVENTS = buildBackingTrack();

export interface IlVentoSynthController {
  scheduleUpTo: (songTimeSec: number) => void;
  playHitFeedback: (midi: number, isClimax?: boolean) => void;
  playMissFeedback: () => void;
  dispose: () => void;
}

function getOrCreateSynthCtx(): AudioContext | null {
  if (typeof window === 'undefined' || getAudioMuted()) return null;
  const w = window as unknown as {
    __juliaRhythmCtx?: AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  if (!w.__juliaRhythmCtx) {
    const AudioCtx = window.AudioContext || w.webkitAudioContext;
    if (!AudioCtx) return null;
    w.__juliaRhythmCtx = new AudioCtx();
  }
  if (w.__juliaRhythmCtx.state === 'suspended') {
    w.__juliaRhythmCtx.resume().catch(() => {});
  }
  return w.__juliaRhythmCtx;
}

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function createIlVentoSynth(): IlVentoSynthController {
  let noiseBuffer: AudioBuffer | null = null;
  let lastLeadIdx = 0;
  let lastBackingIdx = 0;
  let leadDuckUntilMs = 0;
  let activeNodes: AudioNode[] = [];

  const registerNode = (node: AudioNode) => {
    activeNodes.push(node);
    if (activeNodes.length > 96) {
      activeNodes = activeNodes.slice(-48);
    }
  };

  const triggerPianoNote = (
    ctx: AudioContext,
    midi: number,
    when: number,
    durationSec: number,
    gainLevel: number,
    isClimax: boolean
  ) => {
    const freq = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isClimax ? 4400 : 3400, when);
    filter.frequency.exponentialRampToValueAtTime(950, when + Math.min(durationSec, 0.25));
    filter.Q.value = isClimax ? 2.2 : 1.1;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gainLevel, when + 0.009);
    env.gain.exponentialRampToValueAtTime(gainLevel * 0.45, when + 0.09);
    env.gain.exponentialRampToValueAtTime(0.0008, when + durationSec + 0.06);

    const oscA = ctx.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, when);

    const oscB = ctx.createOscillator();
    oscB.type = isClimax ? 'sawtooth' : 'triangle';
    oscB.frequency.setValueAtTime(freq, when);
    oscB.detune.setValueAtTime(5, when);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);

    oscA.start(when);
    oscB.start(when);
    oscA.stop(when + durationSec + 0.08);
    oscB.stop(when + durationSec + 0.08);

    registerNode(env);

    // Climax JoJo brass octave boost
    if (isClimax) {
      const brass = ctx.createOscillator();
      const brassGain = ctx.createGain();
      brass.type = 'sawtooth';
      brass.frequency.setValueAtTime(freq * 0.5, when);
      brassGain.gain.setValueAtTime(0.0001, when);
      brassGain.gain.linearRampToValueAtTime(gainLevel * 0.42, when + 0.02);
      brassGain.gain.exponentialRampToValueAtTime(0.0008, when + durationSec + 0.05);
      brass.connect(filter);
      brass.start(when);
      brass.stop(when + durationSec + 0.07);
    }
  };

  const triggerBass = (
    ctx: AudioContext,
    midi: number,
    when: number,
    durationSec: number,
    gainLevel: number
  ) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(midi), when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, when);

    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gainLevel, when + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, when + durationSec);

    osc.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + durationSec + 0.02);
  };

  const triggerDrum = (
    ctx: AudioContext,
    kind: 'kick' | 'snare' | 'hat',
    when: number,
    gainLevel: number
  ) => {
    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.11);
      env.gain.setValueAtTime(gainLevel, when);
      env.gain.exponentialRampToValueAtTime(0.001, when + 0.13);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(when);
      osc.stop(when + 0.14);
      return;
    }

    if (!noiseBuffer) {
      noiseBuffer = createNoiseBuffer(ctx);
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    if (kind === 'snare') {
      filter.type = 'highpass';
      filter.frequency.value = 950;
      env.gain.setValueAtTime(gainLevel, when);
      env.gain.exponentialRampToValueAtTime(0.001, when + 0.12);
      src.connect(filter);
      filter.connect(env);
      env.connect(ctx.destination);
      src.start(when);
      src.stop(when + 0.13);

      // Snare thump body
      const thump = ctx.createOscillator();
      const tEnv = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(185, when);
      thump.frequency.exponentialRampToValueAtTime(95, when + 0.08);
      tEnv.gain.setValueAtTime(gainLevel * 0.7, when);
      tEnv.gain.exponentialRampToValueAtTime(0.001, when + 0.09);
      thump.connect(tEnv);
      tEnv.connect(ctx.destination);
      thump.start(when);
      thump.stop(when + 0.1);
    } else {
      filter.type = 'highpass';
      filter.frequency.value = 6500;
      env.gain.setValueAtTime(gainLevel, when);
      env.gain.exponentialRampToValueAtTime(0.001, when + 0.045);
      src.connect(filter);
      filter.connect(env);
      env.connect(ctx.destination);
      src.start(when);
      src.stop(when + 0.05);
    }
  };

  return {
    scheduleUpTo(songTimeSec: number) {
      const ctx = getOrCreateSynthCtx();
      if (!ctx) return;

      const lookaheadSec = 0.14;
      const horizon = songTimeSec + lookaheadSec;
      const now = ctx.currentTime;
      const isDucked = performance.now() < leadDuckUntilMs;

      while (lastLeadIdx < IL_VENTO_LEAD_EVENTS.length) {
        const ev = IL_VENTO_LEAD_EVENTS[lastLeadIdx];
        const evTime = ev.step * STEP_SEC;
        if (evTime > horizon) break;
        const delta = evTime - songTimeSec;
        if (delta >= -0.04) {
          const when = now + Math.max(0, delta);
          const gain = isDucked ? 0.035 : ev.isClimax ? 0.13 : 0.105;
          triggerPianoNote(
            ctx,
            ev.midi,
            when,
            ev.durationSteps * STEP_SEC,
            gain,
            Boolean(ev.isClimax)
          );
        }
        lastLeadIdx += 1;
      }

      while (lastBackingIdx < BACKING_EVENTS.length) {
        const ev = BACKING_EVENTS[lastBackingIdx];
        const evTime = ev.step * STEP_SEC;
        if (evTime > horizon) break;
        const delta = evTime - songTimeSec;
        if (delta >= -0.04) {
          const when = now + Math.max(0, delta);
          const dur = (ev.durationSteps ?? 2) * STEP_SEC;
          if (ev.kind === 'kick' || ev.kind === 'snare' || ev.kind === 'hat') {
            triggerDrum(ctx, ev.kind, when, ev.gain ?? 0.08);
          } else if (ev.kind === 'bass' && ev.midiNotes?.[0]) {
            triggerBass(ctx, ev.midiNotes[0], when, dur, ev.gain ?? 0.08);
          } else if (ev.kind === 'chord' && ev.midiNotes) {
            ev.midiNotes.forEach((m) =>
              triggerPianoNote(ctx, m, when, dur, ev.gain ?? 0.04, false)
            );
          }
        }
        lastBackingIdx += 1;
      }
    },

    playHitFeedback(midi: number, isClimax = false) {
      const ctx = getOrCreateSynthCtx();
      if (!ctx) return;
      leadDuckUntilMs = 0;
      triggerPianoNote(
        ctx,
        midi + 12,
        ctx.currentTime,
        0.12,
        isClimax ? 0.065 : 0.045,
        isClimax
      );
    },

    playMissFeedback() {
      leadDuckUntilMs = performance.now() + 260;
      const ctx = getOrCreateSynthCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(118, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(78, ctx.currentTime + 0.09);
      env.gain.setValueAtTime(0.055, ctx.currentTime);
      env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.11);
    },

    dispose() {
      activeNodes.forEach((n) => {
        try {
          n.disconnect();
        } catch {
          // Ignore already-disconnected nodes
        }
      });
      activeNodes = [];
    },
  };
}
