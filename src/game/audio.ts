import { resolveAssetUrl } from './assetUrl';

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
