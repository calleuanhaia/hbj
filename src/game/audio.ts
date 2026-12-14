import { resolveAssetUrl } from './assetUrl';
import {
  GTA_VOICE_CLIPS,
  GtaVoiceClipSpec,
} from './gtaVoiceEngine';
import type { KartTrackId } from './kartRaceEngine';
import {
  SONIC_VOICE_CLIPS,
  SonicVoiceClipSpec,
} from './sonicVoiceEngine';
import {
  beginExplicitStandRush,
  createStandCryTracker,
  finishStandCryRush,
  getStandCryAssets,
  registerStandCryHit,
  resolveStandCryBankKey,
  StandCryClipKind,
  StandCryTracker,
} from './standCryEngine';
import { StandId } from './types';

let audioCtx: AudioContext | null = null;
let isMuted = false;
let cheatAudioEl: HTMLAudioElement | null = null;
let cheatAudioBuffer: AudioBuffer | null = null;
let cheatBufferPromise: Promise<AudioBuffer | null> | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted) return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setAudioMuted(muted: boolean): void {
  isMuted = muted;
  if (muted) {
    stopStandCry();
    stopGtaKartVoices();
    stopSonicKartVoices();
  }
}

export function getAudioMuted(): boolean {
  return isMuted;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08,
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playUiTick(): void {
  playTone(620, 0.06, 'triangle', 0.05);
}

export function playSlash(): void {
  playTone(280, 0.09, 'sawtooth', 0.07, 0);
  playTone(170, 0.12, 'square', 0.06, 0.04);
}

export function playWeaknessHit(): void {
  playTone(523.25, 0.1, 'sawtooth', 0.08, 0);
  playTone(659.25, 0.1, 'sawtooth', 0.08, 0.06);
  playTone(987.77, 0.18, 'triangle', 0.1, 0.12);
}

export function playAllOutAttack(): void {
  const notes = [330, 440, 554.37, 659.25, 880, 1108.73];
  notes.forEach((n, idx) => {
    playTone(n, 0.16, 'sawtooth', 0.075, idx * 0.055);
  });
}

export function playHeal(): void {
  playTone(440, 0.14, 'sine', 0.07, 0);
  playTone(554.37, 0.16, 'sine', 0.07, 0.08);
  playTone(659.25, 0.22, 'sine', 0.08, 0.16);
}

export function playEnemyHit(): void {
  playTone(155, 0.14, 'sawtooth', 0.08, 0);
  playTone(110, 0.18, 'square', 0.07, 0.05);
}

export function playLevelUp(): void {
  const chord = [392, 493.88, 587.33, 783.99];
  chord.forEach((freq, idx) => {
    playTone(freq, 0.25, 'triangle', 0.07, idx * 0.07);
  });
}

export function playBirthdayFanfare(): void {
  // Cheerful warm birthday melody cadence
  const melody: Array<[number, number, number]> = [
    [523.25, 0.16, 0],
    [523.25, 0.16, 0.18],
    [587.33, 0.28, 0.36],
    [523.25, 0.28, 0.66],
    [698.46, 0.28, 0.96],
    [659.25, 0.45, 1.26],
  ];
  melody.forEach(([freq, dur, delay]) => {
    playTone(freq, dur, 'triangle', 0.08, delay);
  });
}

export function playToBeContinuedChime(): void {
  const riff: Array<[number, number, number]> = [
    [329.63, 0.14, 0],
    [369.99, 0.14, 0.11],
    [392.0, 0.16, 0.22],
    [493.88, 0.22, 0.34],
    [659.25, 0.45, 0.48],
  ];
  riff.forEach(([freq, dur, delay]) => {
    playTone(freq, dur, 'triangle', 0.085, delay);
  });
}

export function playHorseJump(): void {
  playTone(260, 0.08, 'triangle', 0.06, 0);
  playTone(390, 0.11, 'triangle', 0.06, 0.04);
}

export function playCorpseCollect(): void {
  playTone(587.33, 0.1, 'triangle', 0.08, 0);
  playTone(783.99, 0.12, 'triangle', 0.085, 0.06);
  playTone(1174.66, 0.2, 'sine', 0.09, 0.12);
}

export function playSprintBoost(): void {
  playTone(330, 0.09, 'sawtooth', 0.05, 0);
  playTone(493.88, 0.12, 'sawtooth', 0.055, 0.05);
}

export function playObstacleCrash(): void {
  playTone(130, 0.14, 'sawtooth', 0.08, 0);
  playTone(95, 0.18, 'square', 0.07, 0.05);
}

export function playFicNoteRewriteChime(): void {
  const notes: Array<[number, number, OscillatorType, number, number]> = [
    [220, 0.42, 'sine', 0.08, 0],
    [329.63, 0.35, 'triangle', 0.06, 0.06],
    [493.88, 0.38, 'sine', 0.07, 0.13],
    [659.25, 0.45, 'triangle', 0.08, 0.21],
    [987.77, 0.65, 'sine', 0.075, 0.3],
    [1318.51, 0.75, 'sine', 0.055, 0.39],
  ];
  notes.forEach(([freq, dur, type, peak, delay]) => {
    playTone(freq, dur, type, peak, delay);
  });
}

export function preloadCheatActivatedAudio(): void {
  if (typeof window === 'undefined') return;
  const src = resolveAssetUrl('assets/cheat_activated_once.mp3');

  if (!cheatAudioEl) {
    const el = new Audio(src);
    el.preload = 'auto';
    el.volume = 0.85;
    cheatAudioEl = el;
  }

  if (!cheatAudioBuffer && !cheatBufferPromise && window.fetch) {
    const ctx = getCtx();
    if (ctx) {
      cheatBufferPromise = window
        .fetch(src)
        .then((res) => res.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => {
          cheatAudioBuffer = decoded;
          return decoded;
        })
        .catch(() => null);
    }
  }
}

export function playCheatActivatedSfx(onAudioStart?: () => void): void {
  if (typeof window === 'undefined') {
    onAudioStart?.();
    return;
  }

  let notified = false;
  const notifyOnce = () => {
    if (notified) return;
    notified = true;
    onAudioStart?.();
  };

  if (isMuted) {
    notifyOnce();
    return;
  }

  const ctx = getCtx();
  if (ctx && cheatAudioBuffer) {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = cheatAudioBuffer;
      gain.gain.value = 0.9;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      notifyOnce();
      return;
    } catch {
      // Fall back to HTMLAudioElement cleanly
    }
  }

  preloadCheatActivatedAudio();
  const el = cheatAudioEl;
  if (!el) {
    notifyOnce();
    return;
  }

  const safetyTimer = window.setTimeout(notifyOnce, 120);
  const handlePlaying = () => {
    window.clearTimeout(safetyTimer);
    el.removeEventListener('playing', handlePlaying);
    notifyOnce();
  };

  el.pause();
  el.currentTime = 0;
  el.addEventListener('playing', handlePlaying, { once: true });
  el.play().catch(() => {
    window.clearTimeout(safetyTimer);
    el.removeEventListener('playing', handlePlaying);
    notifyOnce();
  });
}

export function playPageFlipSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const duration = 0.22;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.12);
    filter.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + duration);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + duration + 0.02);
  } catch {
    playTone(420, 0.08, 'triangle', 0.04);
  }
}

export function playStickerPopSfx(): void {
  playTone(540, 0.05, 'sine', 0.06, 0);
  playTone(790, 0.07, 'triangle', 0.06, 0.03);
}

// ================= STAND CRIES (6 CLASSIC NON-SBR STANDS) =================

const standAudioBuffers = new Map<string, AudioBuffer>();
const standBufferPromises = new Map<string, Promise<AudioBuffer | null>>();
const standAudioEls = new Map<string, HTMLAudioElement>();

let cryTracker: StandCryTracker = createStandCryTracker();
let activeCryStopFn: (() => void) | null = null;
let activeRushStopFn: (() => void) | null = null;
let rushIdleTimer: number | null = null;
let magicianRushInterval: number | null = null;

function clearRushIdleTimer(): void {
  if (typeof window !== 'undefined' && rushIdleTimer !== null) {
    window.clearTimeout(rushIdleTimer);
    rushIdleTimer = null;
  }
}

function stopActiveSingleCry(): void {
  if (activeCryStopFn) {
    const fn = activeCryStopFn;
    activeCryStopFn = null;
    fn();
  }
}

function stopActiveRushCry(): void {
  if (typeof window !== 'undefined' && magicianRushInterval !== null) {
    window.clearInterval(magicianRushInterval);
    magicianRushInterval = null;
  }
  if (activeRushStopFn) {
    const fn = activeRushStopFn;
    activeRushStopFn = null;
    fn();
  }
}

function loadStandClip(relPath: string): void {
  if (typeof window === 'undefined') return;
  const url = resolveAssetUrl(relPath);

  if (!standAudioEls.has(relPath)) {
    const el = new Audio(url);
    el.preload = 'auto';
    el.volume = 0.85;
    standAudioEls.set(relPath, el);
  }

  if (
    !isMuted &&
    !standAudioBuffers.has(relPath) &&
    !standBufferPromises.has(relPath) &&
    window.fetch
  ) {
    const ctx = getCtx();
    if (ctx) {
      const promise = window
        .fetch(url)
        .then((res) => {
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (!res.ok || ct.includes('text/html')) return null;
          return res.arrayBuffer();
        })
        .then((buf) => (buf ? ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) {
            standAudioBuffers.set(relPath, decoded);
          }
          return decoded;
        })
        .catch(() => null);
      standBufferPromises.set(relPath, promise);
    }
  }
}

export function preloadStandCries(standId: StandId): void {
  if (typeof window === 'undefined') return;
  const bankKey = resolveStandCryBankKey(standId);
  if (!bankKey) return;
  const assets = getStandCryAssets(bankKey);
  if (assets.type !== 'audio_files') return;
  if (assets.single) loadStandClip(assets.single);
  if (assets.rush) loadStandClip(assets.rush);
  if (assets.finisher) loadStandClip(assets.finisher);
  if (assets.name) loadStandClip(assets.name);
}

function playMagicianFireSynth(kind: StandCryClipKind): void {
  const ctx = getCtx();
  if (!ctx) return;

  const fireBurst = (duration: number, gainPeak: number, baseFreq: number) => {
    try {
      const sampleCount = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i += 1) {
        const t = i / sampleCount;
        const env = Math.sin(t * Math.PI) * (1 - t * 0.35);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(
        baseFreq * 1.9,
        ctx.currentTime + duration * 0.45
      );
      filter.frequency.exponentialRampToValueAtTime(
        baseFreq * 0.65,
        ctx.currentTime + duration
      );
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(gainPeak, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(ctx.currentTime);
      noise.stop(ctx.currentTime + duration + 0.03);
    } catch {
      playTone(baseFreq, duration, 'sawtooth', gainPeak * 0.4);
    }
  };

  if (kind === 'single') {
    stopActiveSingleCry();
    fireBurst(0.28, 0.2, 650);
    playTone(440, 0.14, 'sawtooth', 0.055, 0);
  } else if (kind === 'rush') {
    stopActiveSingleCry();
    stopActiveRushCry();
    fireBurst(0.26, 0.16, 760);
    if (typeof window !== 'undefined') {
      magicianRushInterval = window.setInterval(() => {
        if (isMuted) {
          stopActiveRushCry();
          return;
        }
        fireBurst(0.26, 0.15, 760);
        playTone(520, 0.11, 'sawtooth', 0.035, 0);
      }, 210);
    }
  } else {
    stopActiveRushCry();
    stopActiveSingleCry();
    fireBurst(0.65, 0.28, 520);
    playTone(330, 0.25, 'sawtooth', 0.08, 0);
    playTone(659.25, 0.35, 'triangle', 0.075, 0.08);
  }
}

function playDecodedOrElClip(
  relPath: string,
  loop: boolean,
  volume: number
): () => void {
  const ctx = getCtx();
  const decoded = standAudioBuffers.get(relPath);

  if (ctx && decoded) {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = decoded;
      source.loop = loop;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);

      let stopped = false;
      const stop = () => {
        if (stopped) return;
        stopped = true;
        try {
          const stopAt = ctx.currentTime;
          gain.gain.cancelScheduledValues(stopAt);
          gain.gain.setValueAtTime(gain.gain.value, stopAt);
          gain.gain.linearRampToValueAtTime(0.0001, stopAt + 0.045);
          source.stop(stopAt + 0.055);
        } catch {
          // Ignore already stopped Web Audio node
        }
      };
      source.onended = () => {
        stopped = true;
      };
      return stop;
    } catch {
      // Fall back to HTMLAudioElement cleanly
    }
  }

  loadStandClip(relPath);
  const baseEl = standAudioEls.get(relPath);
  if (!baseEl || typeof window === 'undefined') {
    return () => {};
  }

  const playEl = loop ? baseEl : (baseEl.cloneNode(true) as HTMLAudioElement);
  playEl.loop = loop;
  playEl.volume = volume;
  playEl.currentTime = 0;
  playEl.play().catch(() => {});

  return () => {
    try {
      playEl.pause();
      playEl.currentTime = 0;
    } catch {
      // Ignore media teardown errors
    }
  };
}

function playStandClip(
  standId: StandId,
  kind: StandCryClipKind
): void {
  if (typeof window === 'undefined' || isMuted) return;
  const bankKey = resolveStandCryBankKey(standId);
  if (!bankKey) return;

  const assets = getStandCryAssets(bankKey);
  if (assets.type === 'synth_fire') {
    playMagicianFireSynth(kind);
    return;
  }

  const relPath =
    kind === 'single'
      ? assets.single
      : kind === 'rush'
        ? assets.rush
        : assets.finisher;
  if (!relPath) return;

  if (kind === 'single') {
    stopActiveSingleCry();
    activeCryStopFn = playDecodedOrElClip(relPath, false, 0.85);
  } else if (kind === 'rush') {
    stopActiveSingleCry();
    stopActiveRushCry();
    activeRushStopFn = playDecodedOrElClip(relPath, true, 0.78);
  } else {
    stopActiveRushCry();
    stopActiveSingleCry();
    activeCryStopFn = playDecodedOrElClip(relPath, false, 0.92);
  }
}

export function triggerStandCryHit(standId: StandId): boolean {
  if (isMuted) return false;
  const nowMs =
    typeof performance !== 'undefined' ? performance.now() : Date.now();
  const transition = registerStandCryHit(cryTracker, standId, nowMs);
  cryTracker = transition.tracker;

  if (transition.action === 'none') {
    return false;
  }

  preloadStandCries(standId);
  clearRushIdleTimer();

  if (transition.action === 'play_single') {
    stopActiveRushCry();
    playStandClip(standId, 'single');
  } else if (transition.action === 'start_rush') {
    playStandClip(standId, 'rush');
  }

  if (
    transition.scheduleFinisherAfterMs !== null &&
    typeof window !== 'undefined'
  ) {
    const activeStand = standId;
    rushIdleTimer = window.setTimeout(() => {
      rushIdleTimer = null;
      const fin = finishStandCryRush(cryTracker, activeStand);
      cryTracker = fin.tracker;
      if (fin.action === 'play_finisher') {
        playStandClip(activeStand, 'finisher');
      }
    }, transition.scheduleFinisherAfterMs);
  }

  return true;
}

export function startStandCryRush(standId: StandId): boolean {
  if (isMuted) return false;
  const nowMs =
    typeof performance !== 'undefined' ? performance.now() : Date.now();
  const transition = beginExplicitStandRush(standId, nowMs, cryTracker);
  cryTracker = transition.tracker;
  if (transition.action === 'none') {
    return false;
  }
  preloadStandCries(standId);
  clearRushIdleTimer();
  if (transition.action === 'start_rush') {
    playStandClip(standId, 'rush');
  }
  return true;
}

export function finishStandCry(
  standId: StandId,
  forceFinisherIfIdle = true
): boolean {
  clearRushIdleTimer();
  const transition = finishStandCryRush(
    cryTracker,
    standId,
    forceFinisherIfIdle
  );
  cryTracker = transition.tracker;
  stopActiveRushCry();
  if (transition.action === 'play_finisher' && !isMuted) {
    preloadStandCries(standId);
    playStandClip(standId, 'finisher');
    return true;
  }
  return false;
}

export function playStandNameCry(standId: StandId): boolean {
  if (typeof window === 'undefined' || isMuted) return false;
  const bankKey = resolveStandCryBankKey(standId);
  if (!bankKey) return false;
  const assets = getStandCryAssets(bankKey);
  if (assets.type !== 'audio_files' || !assets.name) {
    return false;
  }
  preloadStandCries(standId);
  clearRushIdleTimer();
  stopActiveRushCry();
  stopActiveSingleCry();
  cryTracker = createStandCryTracker();
  activeCryStopFn = playDecodedOrElClip(assets.name, false, 0.9);
  return true;
}

export function stopStandCry(): void {
  clearRushIdleTimer();
  cryTracker = createStandCryTracker();
  stopActiveRushCry();
  stopActiveSingleCry();
}

// ================= SHOU TUCKER / THE WORLD UNDERTALE SFX =================

export function playTimeStopSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.55);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.65);

    // Metallic clock ticks
    playTone(1240, 0.04, 'square', 0.05, 0.12);
    playTone(980, 0.04, 'square', 0.045, 0.32);
  } catch {
    playTone(90, 0.35, 'sawtooth', 0.1);
  }
}

export function playTimeResumeSfx(): void {
  playTone(320, 0.09, 'triangle', 0.07, 0);
  playTone(640, 0.11, 'triangle', 0.07, 0.05);
  playTone(1046.5, 0.16, 'sine', 0.075, 0.1);
}

export function playKnifeThrowSfx(): void {
  playTone(1480, 0.055, 'triangle', 0.045, 0);
  playTone(980, 0.06, 'sawtooth', 0.035, 0.02);
}

export function playBlasterChargeSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  } catch {
    playTone(480, 0.25, 'sawtooth', 0.05);
  }
}

export function playBlasterFireSfx(): void {
  playTone(125, 0.24, 'sawtooth', 0.11, 0);
  playTone(82, 0.28, 'square', 0.08, 0.03);
}

export function playZipperRipSfx(): void {
  const freqs = [520, 660, 820, 990, 1180];
  freqs.forEach((f, idx) => {
    playTone(f, 0.045, 'sawtooth', 0.06, idx * 0.024);
  });
}

export function playTuckerVoiceBlip(): void {
  playTone(155, 0.035, 'square', 0.032, 0);
}

export function playAchievementSfx(): void {
  playTone(587.33, 0.11, 'triangle', 0.075, 0);
  playTone(739.99, 0.11, 'triangle', 0.075, 0.07);
  playTone(880, 0.14, 'triangle', 0.08, 0.14);
  playTone(1174.66, 0.28, 'sine', 0.085, 0.22);
}

export function playKartCountdownBeep(isGo = false): void {
  if (isGo) {
    playTone(587.33, 0.1, 'sawtooth', 0.065, 0);
    playTone(880, 0.12, 'sawtooth', 0.07, 0.05);
    playTone(1174.66, 0.34, 'triangle', 0.095, 0.11);
  } else {
    playTone(440, 0.16, 'sawtooth', 0.05, 0);
    playTone(220, 0.16, 'triangle', 0.04, 0);
  }
}

export function playKartHopSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    playTone(360, 0.08, 'triangle', 0.05);
  }
}

export function playKartDriftTierSfx(tier: 1 | 2 | 3): void {
  const base = tier === 3 ? 987.77 : tier === 2 ? 739.99 : 554.37;
  playTone(base, 0.09, 'triangle', 0.06, 0);
  playTone(base * 1.25, 0.12, 'sine', 0.055, 0.045);
}

export function playKartBoostSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.24);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);

    playTone(587.33, 0.12, 'triangle', 0.065, 0.03);
    playTone(880, 0.18, 'sine', 0.06, 0.09);
  } catch {
    playTone(540, 0.14, 'triangle', 0.065, 0);
  }
}

export function playKartRampJumpSfx(): void {
  playTone(440, 0.09, 'triangle', 0.065, 0);
  playTone(659.25, 0.11, 'triangle', 0.065, 0.06);
  playTone(880, 0.14, 'sine', 0.07, 0.12);
  playTone(1318.5, 0.2, 'sine', 0.06, 0.18);
}

export function playKartItemSfx(): void {
  playTone(659.25, 0.065, 'triangle', 0.065, 0);
  playTone(880, 0.065, 'triangle', 0.065, 0.05);
  playTone(1174.66, 0.14, 'sine', 0.075, 0.1);
}

export function playKartThrowSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  } catch {
    playTone(480, 0.1, 'sine', 0.06);
  }
}

export function playTailsPowerThrowSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const sweep = ctx.createOscillator();
    const gain = ctx.createGain();
    sweep.type = 'triangle';
    sweep.frequency.setValueAtTime(420, now);
    sweep.frequency.exponentialRampToValueAtTime(1180, now + 0.12);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    sweep.connect(gain);
    gain.connect(ctx.destination);
    sweep.start(now);
    sweep.stop(now + 0.16);

    playTone(1318.5, 0.07, 'sine', 0.055, 0.02);
    playTone(1760.0, 0.09, 'sine', 0.045, 0.055);
  } catch {
    playTone(980, 0.1, 'triangle', 0.06);
  }
}

export function playGyroSteelBallThrowSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const spinOsc = ctx.createOscillator();
    const spinGain = ctx.createGain();
    spinOsc.type = 'sawtooth';
    spinOsc.frequency.setValueAtTime(340, now);
    spinOsc.frequency.exponentialRampToValueAtTime(1040, now + 0.11);
    spinOsc.frequency.exponentialRampToValueAtTime(520, now + 0.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.Q.setValueAtTime(2.6, now);

    spinGain.gain.setValueAtTime(0.085, now);
    spinGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    spinOsc.connect(filter);
    filter.connect(spinGain);
    spinGain.connect(ctx.destination);
    spinOsc.start(now);
    spinOsc.stop(now + 0.22);

    playTone(784, 0.09, 'sine', 0.06, 0.01);
    playTone(1568, 0.12, 'triangle', 0.05, 0.05);
  } catch {
    playTone(840, 0.12, 'triangle', 0.06);
  }
}

export function playKartAk47ShotSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bufLen = Math.floor(ctx.sampleRate * 0.09);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.exp(-i / (bufLen * 0.24));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, now);
    filter.Q.setValueAtTime(0.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'sawtooth';
    punch.frequency.setValueAtTime(175, now);
    punch.frequency.exponentialRampToValueAtTime(52, now + 0.075);
    punchGain.gain.setValueAtTime(0.1, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    punch.connect(punchGain);
    punchGain.connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.085);
  } catch {
    playTone(135, 0.07, 'sawtooth', 0.07);
  }
}

export function playKartMolotovThrowSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.22);
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } catch {
    playTone(280, 0.14, 'triangle', 0.07);
  }
}

export function playKartMolotovExplodeSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Glass bottle shatter pings
    playTone(1680, 0.055, 'triangle', 0.06, 0);
    playTone(2340, 0.05, 'sine', 0.05, 0.025);

    // Fiery explosion boom + crackling roar
    const bufLen = Math.floor(ctx.sampleRate * 0.55);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.exp(-i / (bufLen * 0.34));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.52);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    const subBoom = ctx.createOscillator();
    const subGain = ctx.createGain();
    subBoom.type = 'sawtooth';
    subBoom.frequency.setValueAtTime(135, now);
    subBoom.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    subGain.gain.setValueAtTime(0.16, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    subBoom.connect(subGain);
    subGain.connect(ctx.destination);
    subBoom.start(now);
    subBoom.stop(now + 0.42);
  } catch {
    playTone(75, 0.3, 'sawtooth', 0.12);
  }
}

export function playTuskNailShotSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'sawtooth';
    snap.frequency.setValueAtTime(1420, now);
    snap.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    snapGain.gain.setValueAtTime(0.11, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    snap.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(now);
    snap.stop(now + 0.13);

    playTone(1760, 0.06, 'sine', 0.065, 0.01);
  } catch {
    playTone(980, 0.09, 'sawtooth', 0.07);
  }
}

export function playKartWallBumpSfx(): void {
  playTone(115, 0.11, 'triangle', 0.075, 0);
  playTone(72, 0.13, 'square', 0.055, 0.02);
}

export function playKartShellHitSfx(): void {
  playTone(165, 0.18, 'sawtooth', 0.095, 0);
  playTone(95, 0.25, 'square', 0.08, 0.05);
  playTone(62, 0.28, 'triangle', 0.075, 0.1);
}

export function playKartLapSfx(): void {
  playTone(523.25, 0.09, 'triangle', 0.07, 0);
  playTone(659.25, 0.09, 'triangle', 0.07, 0.08);
  playTone(783.99, 0.14, 'triangle', 0.08, 0.16);
  playTone(1046.5, 0.26, 'sine', 0.085, 0.24);
}

// Continuous Web Audio Kart Engine + Tire Screech + Arcade Racing Groove
interface KartAudioNodes {
  engineOsc: OscillatorNode;
  subOsc: OscillatorNode;
  engineFilter: BiquadFilterNode;
  engineGain: GainNode;
  screechSource: AudioBufferSourceNode;
  screechFilter: BiquadFilterNode;
  screechGain: GainNode;
  musicTimer: number;
}

let kartAudio: KartAudioNodes | null = null;
let kartMusicStep = 0;

export function startKartAudioEngine(
  trackId: KartTrackId = 'mt_differential'
): void {
  stopKartAudioEngine();
  const ctx = getCtx();
  if (!ctx) return;

  try {
    // 1. Kart Engine Synth (Sawtooth + Sub Triangle through dynamic Lowpass)
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 68;

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.value = 34;

    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 240;
    engineFilter.Q.value = 3.2;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.015;

    engineOsc.connect(engineFilter);
    subOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
    subOsc.start();

    // 2. Drift Tire Screech (Bandpass filtered white noise buffer)
    const bufferSize = ctx.sampleRate * 1.5;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const screechSource = ctx.createBufferSource();
    screechSource.buffer = noiseBuffer;
    screechSource.loop = true;

    const screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1450;
    screechFilter.Q.value = 6.0;

    const screechGain = ctx.createGain();
    screechGain.gain.value = 0.0;

    screechSource.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(ctx.destination);
    screechSource.start();

    // 3. Upbeat Arcade Kart Groove Scheduler (Green Hill coastal major vs Mt. Differential minor)
    const isGreenHill = trackId === 'green_hill_zone';
    const bassPattern = isGreenHill
      ? [130.81, 164.81, 196.0, 220.0, 174.61, 196.0, 220.0, 261.63]
      : [130.81, 130.81, 155.56, 174.61, 130.81, 196.0, 174.61, 155.56];
    const leadPattern = isGreenHill
      ? [659.25, 523.25, 659.25, 587.33, 659.25, 587.33, 783.99, 659.25]
      : [523.25, 0, 622.25, 587.33, 523.25, 0, 783.99, 698.46];
    kartMusicStep = 0;
    const musicTimer = window.setInterval(() => {
      if (!kartAudio) return;
      const step = kartMusicStep % bassPattern.length;
      kartMusicStep += 1;
      playTone(bassPattern[step], 0.14, 'triangle', 0.024, 0);
      if (leadPattern[step] > 0) {
        playTone(
          leadPattern[step],
          0.11,
          isGreenHill ? 'triangle' : 'square',
          isGreenHill ? 0.017 : 0.015,
          0.01
        );
      }
    }, isGreenHill ? 168 : 185);

    kartAudio = {
      engineOsc,
      subOsc,
      engineFilter,
      engineGain,
      screechSource,
      screechFilter,
      screechGain,
      musicTimer,
    };
  } catch {
    kartAudio = null;
  }
}

export function updateKartAudioEngine(
  speedRatio: number,
  drifting: boolean,
  driftTier: 0 | 1 | 2 | 3,
  boosting: boolean,
  active: boolean
): void {
  const ctx = getCtx();
  if (!ctx || !kartAudio) return;
  try {
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.4, speedRatio));
    const targetFreq = 62 + clamped * 92 + (boosting ? 28 : 0);
    kartAudio.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.04);
    kartAudio.subOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.04);
    kartAudio.engineFilter.frequency.setTargetAtTime(
      220 + clamped * 560 + (boosting ? 350 : 0),
      now,
      0.05
    );
    kartAudio.engineGain.gain.setTargetAtTime(
      active ? 0.02 + clamped * 0.022 : 0.008,
      now,
      0.06
    );

    // Drift tire screech & spark sizzle
    kartAudio.screechFilter.frequency.setTargetAtTime(
      1250 + driftTier * 320,
      now,
      0.04
    );
    kartAudio.screechGain.gain.setTargetAtTime(
      active && drifting ? 0.024 + driftTier * 0.006 : 0,
      now,
      0.03
    );
  } catch {
    // ignore transient web audio errors
  }
}

export function stopKartAudioEngine(): void {
  stopGtaKartVoices();
  stopSonicKartVoices();
  if (!kartAudio) return;
  try {
    clearInterval(kartAudio.musicTimer);
    kartAudio.engineOsc.stop();
    kartAudio.subOsc.stop();
    kartAudio.screechSource.stop();
    kartAudio.engineOsc.disconnect();
    kartAudio.subOsc.disconnect();
    kartAudio.engineGain.disconnect();
    kartAudio.screechGain.disconnect();
  } catch {
    // ignore already-stopped nodes
  }
  kartAudio = null;
}

// ================= GTA SA KART PROXIMITY VOICE SYSTEM (CJ & BIG SMOKE) =================

const gtaVoiceBuffers = new Map<string, AudioBuffer>();
const gtaVoiceRawBytes = new Map<string, Promise<ArrayBuffer | null>>();
const gtaVoiceDecodePromises = new Map<string, Promise<AudioBuffer | null>>();

interface ActiveGtaVoicePlayback {
  source: AudioBufferSourceNode;
  gainNode: GainNode;
  pannerNode: StereoPannerNode | null;
  baseGain: number;
}

let activeGtaVoice: ActiveGtaVoicePlayback | null = null;
let gtaVoiceRequestSeq = 0;

function fetchGtaVoiceArrayBuffer(relPath: string): Promise<ArrayBuffer | null> {
  if (typeof window === 'undefined' || !window.fetch) {
    return Promise.resolve(null);
  }
  const existing = gtaVoiceRawBytes.get(relPath);
  if (existing) return existing;

  const promise = window
    .fetch(resolveAssetUrl(relPath))
    .then((res) => {
      if (!res.ok) return null;
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html')) return null;
      return res.arrayBuffer();
    })
    .catch(() => null);
  gtaVoiceRawBytes.set(relPath, promise);
  return promise;
}

function ensureGtaVoiceDecoded(relPath: string): Promise<AudioBuffer | null> {
  const existing = gtaVoiceBuffers.get(relPath);
  if (existing) return Promise.resolve(existing);

  const ctx = getCtx();
  if (!ctx) return Promise.resolve(null);

  const pending = gtaVoiceDecodePromises.get(relPath);
  if (pending) return pending;

  const decodePromise = fetchGtaVoiceArrayBuffer(relPath)
    .then((buf) => {
      if (!buf) return null;
      // Copy buffer before decodeAudioData detaches it
      return ctx.decodeAudioData(buf.slice(0));
    })
    .then((decoded) => {
      if (decoded) {
        gtaVoiceBuffers.set(relPath, decoded);
      } else {
        gtaVoiceDecodePromises.delete(relPath);
      }
      return decoded;
    })
    .catch(() => {
      gtaVoiceDecodePromises.delete(relPath);
      return null;
    });

  gtaVoiceDecodePromises.set(relPath, decodePromise);
  return decodePromise;
}

function getGtaClipFastPath(clip: GtaVoiceClipSpec): string {
  return `assets/gta_voices/${clip.id}.mp3`;
}

function getSonicClipFastPath(clip: SonicVoiceClipSpec): string {
  return `assets/sonic_voices/${clip.id}.mp3`;
}

export function preloadGtaKartVoices(unlockCtx = false): void {
  if (typeof window === 'undefined') return;
  const shouldDecode = !isMuted && Boolean(unlockCtx ? getCtx() : audioCtx);
  for (const clip of GTA_VOICE_CLIPS) {
    const fastPath = getGtaClipFastPath(clip);
    void fetchGtaVoiceArrayBuffer(fastPath);
    if (shouldDecode) {
      void ensureGtaVoiceDecoded(fastPath);
    }
  }
}

export function stopGtaKartVoices(): void {
  gtaVoiceRequestSeq += 1;
  const active = activeGtaVoice;
  activeGtaVoice = null;
  if (!active) return;
  try {
    active.source.stop();
  } catch {
    // ignore already stopped
  }
  try {
    active.source.disconnect();
    active.pannerNode?.disconnect();
    active.gainNode.disconnect();
  } catch {
    // ignore disconnect failures
  }
}

export function updateGtaVoiceSpatialGain(
  proximityVolume: number,
  pan: number
): void {
  const active = activeGtaVoice;
  const ctx = audioCtx;
  if (!active || !ctx) return;

  const targetGain = isMuted
    ? 0
    : Math.max(0, Math.min(1.0, active.baseGain * proximityVolume));
  try {
    const now = ctx.currentTime;
    active.gainNode.gain.setTargetAtTime(targetGain, now, 0.045);
    if (active.pannerNode) {
      active.pannerNode.pan.setTargetAtTime(
        Math.max(-0.85, Math.min(0.85, pan)),
        now,
        0.045
      );
    }
  } catch {
    // ignore transient Web Audio scheduling issues
  }
}

function playDecodedGtaBuffer(
  ctx: AudioContext,
  decoded: AudioBuffer,
  clip: GtaVoiceClipSpec,
  proximityVolume: number,
  pan: number,
  isSlicedClip: boolean
): void {
  stopGtaKartVoices();

  try {
    const now = ctx.currentTime;
    const safeStart = isSlicedClip
      ? 0
      : Math.max(
          0,
          Math.min(clip.startSec, Math.max(0, decoded.duration - 0.1))
        );
    const safeDur = isSlicedClip
      ? Math.max(0.12, decoded.duration)
      : Math.max(0.12, Math.min(clip.durationSec, decoded.duration - safeStart));
    const targetGain = Math.max(
      0.0001,
      Math.min(1.0, clip.baseGain * proximityVolume)
    );

    const source = ctx.createBufferSource();
    source.buffer = decoded;

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.018);
    if (safeDur > 0.08) {
      gainNode.gain.setValueAtTime(targetGain, now + safeDur - 0.04);
    }
    gainNode.gain.linearRampToValueAtTime(0.0001, now + safeDur);

    let pannerNode: StereoPannerNode | null = null;
    if (typeof ctx.createStereoPanner === 'function') {
      pannerNode = ctx.createStereoPanner();
      pannerNode.pan.setValueAtTime(
        Math.max(-0.85, Math.min(0.85, pan)),
        now
      );
      source.connect(pannerNode);
      pannerNode.connect(gainNode);
    } else {
      source.connect(gainNode);
    }
    gainNode.connect(ctx.destination);

    const handle: ActiveGtaVoicePlayback = {
      source,
      gainNode,
      pannerNode,
      baseGain: clip.baseGain,
    };
    activeGtaVoice = handle;

    source.onended = () => {
      if (activeGtaVoice === handle) {
        activeGtaVoice = null;
      }
      try {
        source.disconnect();
        pannerNode?.disconnect();
        gainNode.disconnect();
      } catch {
        // ignore teardown errors
      }
    };

    source.start(now, safeStart, safeDur);
  } catch {
    // ignore Web Audio failure safely
  }
}

export function playGtaVoiceClip(
  clip: GtaVoiceClipSpec,
  proximityVolume: number,
  pan: number
): void {
  if (typeof window === 'undefined' || isMuted || proximityVolume <= 0.015) {
    return;
  }

  const ctx = getCtx();
  if (!ctx) return;

  const fastPath = getGtaClipFastPath(clip);
  const slicedDecoded = gtaVoiceBuffers.get(fastPath);
  if (slicedDecoded) {
    if (ctx.state === 'running') {
      playDecodedGtaBuffer(ctx, slicedDecoded, clip, proximityVolume, pan, true);
      return;
    }
    const reqSeq = ++gtaVoiceRequestSeq;
    void ctx
      .resume()
      .then(() => {
        if (isMuted || gtaVoiceRequestSeq !== reqSeq) return;
        playDecodedGtaBuffer(
          ctx,
          slicedDecoded,
          clip,
          proximityVolume,
          pan,
          true
        );
      })
      .catch(() => {});
    return;
  }

  const fullDecoded = gtaVoiceBuffers.get(clip.assetPath);
  if (fullDecoded) {
    if (ctx.state === 'running') {
      playDecodedGtaBuffer(ctx, fullDecoded, clip, proximityVolume, pan, false);
      return;
    }
    const reqSeq = ++gtaVoiceRequestSeq;
    void ctx
      .resume()
      .then(() => {
        if (isMuted || gtaVoiceRequestSeq !== reqSeq) return;
        playDecodedGtaBuffer(
          ctx,
          fullDecoded,
          clip,
          proximityVolume,
          pan,
          false
        );
      })
      .catch(() => {});
    return;
  }

  const reqSeq = ++gtaVoiceRequestSeq;
  void ensureGtaVoiceDecoded(fastPath)
    .then(async (buf) => {
      if (buf) return { buf, isSliced: true };
      const fallbackBuf = await ensureGtaVoiceDecoded(clip.assetPath);
      return fallbackBuf ? { buf: fallbackBuf, isSliced: false } : null;
    })
    .then((resolved) => {
      if (!resolved || isMuted || gtaVoiceRequestSeq !== reqSeq) return;
      const latestCtx = getCtx();
      if (!latestCtx) return;
      if (latestCtx.state === 'running') {
        playDecodedGtaBuffer(
          latestCtx,
          resolved.buf,
          clip,
          proximityVolume,
          pan,
          resolved.isSliced
        );
        return;
      }
      void latestCtx
        .resume()
        .then(() => {
          if (isMuted || gtaVoiceRequestSeq !== reqSeq) return;
          playDecodedGtaBuffer(
            latestCtx,
            resolved.buf,
            clip,
            proximityVolume,
            pan,
            resolved.isSliced
          );
        })
        .catch(() => {});
    });
}

export function playGtaVoiceClipById(clipId: string): void {
  if (typeof window === 'undefined' || isMuted) return;
  const clip = GTA_VOICE_CLIPS.find((c) => c.id === clipId);
  if (!clip) return;
  playGtaVoiceClip(clip, 1, 0);
}

// ================= SONIC & TAILS PROXIMITY VOICE SYSTEM =================

let activeSonicVoice: ActiveGtaVoicePlayback | null = null;
let sonicVoiceRequestSeq = 0;

export function preloadSonicKartVoices(unlockCtx = false): void {
  if (typeof window === 'undefined') return;
  const shouldDecode = !isMuted && Boolean(unlockCtx ? getCtx() : audioCtx);
  for (const clip of SONIC_VOICE_CLIPS) {
    const fastPath = getSonicClipFastPath(clip);
    void fetchGtaVoiceArrayBuffer(fastPath);
    if (shouldDecode) {
      void ensureGtaVoiceDecoded(fastPath);
    }
  }
}

export function stopSonicKartVoices(): void {
  sonicVoiceRequestSeq += 1;
  const active = activeSonicVoice;
  activeSonicVoice = null;
  if (!active) return;
  try {
    active.source.stop();
  } catch {
    // ignore already stopped
  }
  try {
    active.source.disconnect();
    active.pannerNode?.disconnect();
    active.gainNode.disconnect();
  } catch {
    // ignore disconnect failures
  }
}

export function updateSonicVoiceSpatialGain(
  proximityVolume: number,
  pan: number
): void {
  const active = activeSonicVoice;
  const ctx = audioCtx;
  if (!active || !ctx) return;

  const targetGain = isMuted
    ? 0
    : Math.max(0, Math.min(1.0, active.baseGain * proximityVolume));
  try {
    const now = ctx.currentTime;
    active.gainNode.gain.setTargetAtTime(targetGain, now, 0.045);
    if (active.pannerNode) {
      active.pannerNode.pan.setTargetAtTime(
        Math.max(-0.85, Math.min(0.85, pan)),
        now,
        0.045
      );
    }
  } catch {
    // ignore transient Web Audio scheduling issues
  }
}

function playDecodedSonicBuffer(
  ctx: AudioContext,
  decoded: AudioBuffer,
  clip: SonicVoiceClipSpec,
  proximityVolume: number,
  pan: number,
  isSlicedClip: boolean
): void {
  stopSonicKartVoices();
  try {
    const now = ctx.currentTime;
    const safeStart = isSlicedClip
      ? 0
      : Math.max(
          0,
          Math.min(clip.startSec, Math.max(0, decoded.duration - 0.1))
        );
    const safeDur = isSlicedClip
      ? Math.max(0.12, decoded.duration)
      : Math.max(0.12, Math.min(clip.durationSec, decoded.duration - safeStart));
    const targetGain = Math.max(
      0.0001,
      Math.min(1.0, clip.baseGain * proximityVolume)
    );

    const source = ctx.createBufferSource();
    source.buffer = decoded;

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.018);
    if (safeDur > 0.08) {
      gainNode.gain.setValueAtTime(targetGain, now + safeDur - 0.04);
    }
    gainNode.gain.linearRampToValueAtTime(0.0001, now + safeDur);

    let pannerNode: StereoPannerNode | null = null;
    if (typeof ctx.createStereoPanner === 'function') {
      pannerNode = ctx.createStereoPanner();
      pannerNode.pan.setValueAtTime(
        Math.max(-0.85, Math.min(0.85, pan)),
        now
      );
      source.connect(pannerNode);
      pannerNode.connect(gainNode);
    } else {
      source.connect(gainNode);
    }
    gainNode.connect(ctx.destination);

    const handle: ActiveGtaVoicePlayback = {
      source,
      gainNode,
      pannerNode,
      baseGain: clip.baseGain,
    };
    activeSonicVoice = handle;

    source.onended = () => {
      if (activeSonicVoice === handle) {
        activeSonicVoice = null;
      }
      try {
        source.disconnect();
        pannerNode?.disconnect();
        gainNode.disconnect();
      } catch {
        // ignore teardown errors
      }
    };

    source.start(now, safeStart, safeDur);
  } catch {
    // ignore Web Audio failure safely
  }
}

export function playSonicVoiceClip(
  clip: SonicVoiceClipSpec,
  proximityVolume: number,
  pan: number
): void {
  if (typeof window === 'undefined' || isMuted || proximityVolume <= 0.015) {
    return;
  }

  const ctx = getCtx();
  if (!ctx) return;

  const fastPath = getSonicClipFastPath(clip);
  const slicedDecoded = gtaVoiceBuffers.get(fastPath);
  if (slicedDecoded) {
    if (ctx.state === 'running') {
      playDecodedSonicBuffer(
        ctx,
        slicedDecoded,
        clip,
        proximityVolume,
        pan,
        true
      );
      return;
    }
    const reqSeq = ++sonicVoiceRequestSeq;
    void ctx
      .resume()
      .then(() => {
        if (isMuted || sonicVoiceRequestSeq !== reqSeq) return;
        playDecodedSonicBuffer(
          ctx,
          slicedDecoded,
          clip,
          proximityVolume,
          pan,
          true
        );
      })
      .catch(() => {});
    return;
  }

  const fullDecoded = gtaVoiceBuffers.get(clip.assetPath);
  if (fullDecoded) {
    if (ctx.state === 'running') {
      playDecodedSonicBuffer(
        ctx,
        fullDecoded,
        clip,
        proximityVolume,
        pan,
        false
      );
      return;
    }
    const reqSeq = ++sonicVoiceRequestSeq;
    void ctx
      .resume()
      .then(() => {
        if (isMuted || sonicVoiceRequestSeq !== reqSeq) return;
        playDecodedSonicBuffer(
          ctx,
          fullDecoded,
          clip,
          proximityVolume,
          pan,
          false
        );
      })
      .catch(() => {});
    return;
  }

  const reqSeq = ++sonicVoiceRequestSeq;
  void ensureGtaVoiceDecoded(fastPath)
    .then(async (buf) => {
      if (buf) return { buf, isSliced: true };
      const fallbackBuf = await ensureGtaVoiceDecoded(clip.assetPath);
      return fallbackBuf ? { buf: fallbackBuf, isSliced: false } : null;
    })
    .then((resolved) => {
      if (!resolved || isMuted || sonicVoiceRequestSeq !== reqSeq) return;
      const latestCtx = getCtx();
      if (!latestCtx) return;
      if (latestCtx.state === 'running') {
        playDecodedSonicBuffer(
          latestCtx,
          resolved.buf,
          clip,
          proximityVolume,
          pan,
          resolved.isSliced
        );
        return;
      }
      void latestCtx
        .resume()
        .then(() => {
          if (isMuted || sonicVoiceRequestSeq !== reqSeq) return;
          playDecodedSonicBuffer(
            latestCtx,
            resolved.buf,
            clip,
            proximityVolume,
            pan,
            resolved.isSliced
          );
        })
        .catch(() => {});
    });
}

export function playSonicVoiceClipById(clipId: string): void {
  if (typeof window === 'undefined' || isMuted) return;
  const clip = SONIC_VOICE_CLIPS.find((c) => c.id === clipId);
  if (!clip) return;
  playSonicVoiceClip(clip, 1, 0);
}

export function playCameraShutterSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Mechanical curtain click + quick crisp noise burst
    const bufLen = Math.floor(ctx.sampleRate * 0.065);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.exp(-i / (bufLen * 0.22));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    playTone(1320, 0.035, 'triangle', 0.05, 0);
    playTone(880, 0.045, 'sine', 0.04, 0.045);
  } catch {
    // ignore audio errors
  }
}

// ================= ELECTRONICS TYCOON SFX =================

export function playTycoonClickSfx(): void {
  playTone(540, 0.045, 'triangle', 0.045, 0);
  playTone(810, 0.04, 'sine', 0.035, 0.02);
}

export function playTycoonSaleSfx(): void {
  // Crisp cash register ding + coin harmonic
  playTone(987.77, 0.075, 'triangle', 0.065, 0);
  playTone(1318.51, 0.16, 'sine', 0.075, 0.055);
}

export function playTycoonUpgradeSfx(): void {
  playTone(440, 0.07, 'triangle', 0.055, 0);
  playTone(587.33, 0.08, 'triangle', 0.06, 0.045);
  playTone(880, 0.14, 'sine', 0.065, 0.09);
}

export function playTycoonFranchiseSfx(): void {
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  chord.forEach((freq, idx) => {
    playTone(freq, 0.22, 'triangle', 0.075, idx * 0.06);
  });
}

// ================= GIFT WRAP PAPER TEARING SFX =================

export function playPaperTearTickSfx(intensity = 0.65): void {
  if (typeof window === 'undefined' || isMuted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const clamped = Math.max(0.2, Math.min(1, intensity));
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dur = 0.085 + clamped * 0.06;
    const bufLen = Math.max(128, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);

    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const t = i / bufLen;
      const env = Math.sin(Math.PI * Math.pow(t, 0.45)) * Math.exp(-t * 1.4);
      const white = Math.random() * 2 - 1;
      // High-frequency crisp fibrous flutter for tearing paper
      const flutter = 0.72 + 0.28 * Math.sin(t * Math.PI * 14);
      const sample = (white - last * 0.42) * env * flutter;
      last = white;
      data[i] = sample;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750 + clamped * 950, now);
    filter.frequency.exponentialRampToValueAtTime(2900, now + dur);
    filter.Q.setValueAtTime(0.95, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11 + clamped * 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  } catch {
    // ignore Web Audio failure safely
  }
}

export function playGiftUnwrapRevealSfx(): void {
  if (typeof window === 'undefined' || isMuted) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const dur = 0.28;
    const bufLen = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;

    for (let i = 0; i < bufLen; i++) {
      const t = i / bufLen;
      const env = Math.pow(1 - t, 0.75) * Math.min(1, t * 12);
      const white = Math.random() * 2 - 1;
      data[i] = (white - last * 0.45) * env;
      last = white;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1500, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + dur);
    filter.Q.setValueAtTime(0.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Warm birthday unwrap reveal chord
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      playTone(freq, 0.28, 'triangle', 0.065, 0.07 + idx * 0.055);
    });
  } catch {
    // ignore Web Audio failure safely
  }
}

export function playLetterOpenSfx(): void {
  if (typeof window === 'undefined' || isMuted) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    playPaperTearTickSfx(0.42);
    const gentleNotes = [440, 554.37, 659.25, 880];
    gentleNotes.forEach((freq, idx) => {
      playTone(freq, 0.34, 'sine', 0.05, 0.04 + idx * 0.075);
    });
  } catch {
    // ignore Web Audio failure safely
  }
}
