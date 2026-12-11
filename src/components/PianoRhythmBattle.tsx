import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Lock, Music, RotateCcw, Sparkles, Trophy, Volume2 } from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import { getAudioMuted, playAllOutAttack, playLevelUp, playUiTick } from '../game/audio';
import { getStandDefinition } from '../game/combatEngine';
import { formatBigCash } from '../game/electronicsTycoonEngine';
import {
  ALL_RHYTHM_TRACK_IDS,
  buildTrackChart,
  createTrackSynth,
  getRhythmTrackMeta,
  IlVentoSynthController,
  preloadTrackAudio,
  RhythmTrackId,
} from '../game/ilVentoDoro';
import { ITS_GOING_DOWN_PRICE } from '../game/tycoonShopEngine';
import {
  calculateAccuracyPercent,
  createInitialScoreState,
  createRuntimeChart,
  getRhythmStatReward,
  LANE_ARROW_NAMES,
  LANE_COLORS,
  LANE_LABELS,
  mapKeyToRhythmLane,
  pruneMissedNotes,
  RhythmLane,
  RhythmScoreState,
  RhythmStatReward,
  RuntimeChartNote,
  judgeNoteHit,
} from '../game/rhythmEngine';
import { StandId } from '../game/types';

interface PianoRhythmBattleProps {
  standId: StandId;
  hasSteelBall?: boolean;
  isArcadeMode?: boolean;
  initialTrackId?: RhythmTrackId;
  unlockedArcadeTracks?: RhythmTrackId[];
  isBlocked: boolean;
  onComplete: (reward: RhythmStatReward) => void;
}

type RhythmPhase = 'ready' | 'playing' | 'summary';

interface HitSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface HitRipple {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

const CANVAS_W = 640;
const CANVAS_H = 500;
const TRACK_LEFT = 42;
const TRACK_RIGHT = 598;
const TRACK_WIDTH = TRACK_RIGHT - TRACK_LEFT;
const LANE_W = TRACK_WIDTH / 4;
const HIT_LINE_Y = 428;
const NOTE_LEAD_SEC = 1.25;
const SPARK_POOL_SIZE = 96;
const RIPPLE_POOL_SIZE = 24;

function createSparkPool(): HitSpark[] {
  return Array.from({ length: SPARK_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0.4,
    color: '#f59e0b',
    size: 4,
  }));
}

function createRipplePool(): HitRipple[] {
  return Array.from({ length: RIPPLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    life: 0,
    maxLife: 0.34,
    color: '#facc15',
  }));
}

function getSectionLabel(
  t: number,
  trackId: RhythmTrackId,
  climaxStartSec: number
): { label: string; accent: string } {
  if (trackId === 'dance_sbr') {
    if (t < 11.2) {
      return { label: '♪ STEEL BALL RUN FANFARE · GET READY!', accent: '#38bdf8' };
    }
    if (t < 25.0) {
      return { label: '🏇 GOLDEN SPIN OVERDRIVE · BRASS DROP!', accent: '#4ade80' };
    }
    if (t < climaxStartSec) {
      return { label: '🪩 DANCE WITH STEEL BALL RUN!', accent: '#f59e0b' };
    }
    return { label: 'ゴゴゴ INFINITE ROTATION CLIMAX!! ゴゴゴ', accent: '#facc15' };
  }

  if (trackId === 'its_going_down') {
    if (t < 11.2) {
      return { label: '🎸 S.E.E.S. GROOVE INTRO · GET READY!', accent: '#38bdf8' };
    }
    if (t < climaxStartSec) {
      return { label: '🎤 LOTUS JUICE VERSE · STAY IN SYNC!', accent: '#f59e0b' };
    }
    if (t < 57.5) {
      return { label: '🔥 DISTURBING THE PEACE!! IT’S GOING DOWN NOW!', accent: '#e11d48' };
    }
    return { label: '⚡ MASS DESTRUCTION ENCORE · FULL TILT!', accent: '#facc15' };
  }

  if (t < 1.75) {
    return { label: '♪ VINYL SCRATCH INTRO · GET READY!', accent: '#38bdf8' };
  }
  if (t < 7.1) {
    return { label: '♪ 3:45 PIANO SOLO', accent: '#f8f6f0' };
  }
  if (t < 10.7) {
    return { label: '⚡ STAND AWAKENING BUILD-UP...', accent: '#fb7185' };
  }
  if (t < climaxStartSec) {
    return { label: '🔥 GOLDEN WIND DROP!!', accent: '#f59e0b' };
  }
  return { label: 'ゴゴゴ JOJO! GOLDEN WIND! ゴゴゴ', accent: '#facc15' };
}

export function PianoRhythmBattle({
  standId,
  hasSteelBall = false,
  isArcadeMode = false,
  initialTrackId,
  unlockedArcadeTracks = ['il_vento', 'dance_sbr'],
  isBlocked,
  onComplete,
}: PianoRhythmBattleProps) {
  const stand = getStandDefinition(standId);
  const [selectedTrackId, setSelectedTrackId] = useState<RhythmTrackId>(() =>
    isArcadeMode &&
    initialTrackId &&
    unlockedArcadeTracks.includes(initialTrackId)
      ? initialTrackId
      : hasSteelBall
        ? 'dance_sbr'
        : 'il_vento'
  );
  const trackId: RhythmTrackId = isArcadeMode
    ? selectedTrackId
    : hasSteelBall
      ? 'dance_sbr'
      : 'il_vento';
  const trackMeta = getRhythmTrackMeta(trackId);

  const [phase, setPhase] = useState<RhythmPhase>('ready');
  const [audioReady, setAudioReady] = useState(false);
  const [hudScore, setHudScore] = useState<RhythmScoreState>(() =>
    createInitialScoreState(buildTrackChart(trackId).length)
  );
  const [finalReward, setFinalReward] = useState<RhythmStatReward | null>(null);
  const [wasSkipped, setWasSkipped] = useState(false);
  const [isClimaxActive, setIsClimaxActive] = useState(false);
  const [pressedLanes, setPressedLanes] = useState<[boolean, boolean, boolean, boolean]>([
    false,
    false,
    false,
    false,
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<RhythmPhase>('ready');
  const isBlockedRef = useRef(isBlocked);
  const synthRef = useRef<IlVentoSynthController | null>(null);
  const audioStartedRef = useRef(false);
  const startWallMsRef = useRef(0);
  const notesRef = useRef<RuntimeChartNote[]>(createRuntimeChart(buildTrackChart(trackId)));
  const scoreRef = useRef<RhythmScoreState>(
    createInitialScoreState(notesRef.current.length)
  );
  const trackMetaRef = useRef(trackMeta);
  const songTimeRef = useRef(0);
  const laneFlashRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  const hitCalloutRef = useRef<{
    text: string;
    subtext: string;
    color: string;
    timer: number;
  }>({ text: '', subtext: '', color: '#f59e0b', timer: 0 });
  const sparksRef = useRef<HitSpark[]>(createSparkPool());
  const sparkCursorRef = useRef(0);
  const ripplesRef = useRef<HitRipple[]>(createRipplePool());
  const rippleCursorRef = useRef(0);
  const shakeTimerRef = useRef(0);
  const climaxStateRef = useRef(false);
  const overdriveBurstTriggeredRef = useRef(false);
  const freqBinsRef = useRef<Uint8Array>(new Uint8Array(128));

  useEffect(() => {
    trackMetaRef.current = trackMeta;
  }, [trackMeta]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    isBlockedRef.current = isBlocked;
    if (phaseRef.current === 'playing') {
      if (isBlocked) {
        synthRef.current?.pause();
      } else {
        synthRef.current?.resume();
      }
    }
  }, [isBlocked]);

  useEffect(() => {
    let active = true;
    setAudioReady(false);
    preloadTrackAudio(trackId).then((ok) => {
      if (active && ok) {
        setAudioReady(true);
      }
    });
    return () => {
      active = false;
      synthRef.current?.dispose();
      synthRef.current = null;
    };
  }, [trackId]);

  const spawnLaneSparks = useCallback(
    (lane: RhythmLane, count: number, color: string, withRipple = true) => {
      const cx = TRACK_LEFT + lane * LANE_W + LANE_W / 2;
      const cy = HIT_LINE_Y;
      const pool = sparksRef.current;

      for (let i = 0; i < count; i += 1) {
        const slot = pool[sparkCursorRef.current % SPARK_POOL_SIZE];
        sparkCursorRef.current += 1;
        const angle = -Math.PI + Math.random() * Math.PI * 1.1 - 0.05;
        const speed = 130 + Math.random() * 240;
        slot.active = true;
        slot.x = cx + (Math.random() - 0.5) * 28;
        slot.y = cy + (Math.random() - 0.5) * 10;
        slot.vx = Math.cos(angle) * speed;
        slot.vy = Math.sin(angle) * speed - 50;
        slot.life = 0.28 + Math.random() * 0.24;
        slot.maxLife = slot.life;
        slot.color = color;
        slot.size = 3 + Math.random() * 4.5;
      }

      if (withRipple) {
        const rPool = ripplesRef.current;
        const ripple = rPool[rippleCursorRef.current % RIPPLE_POOL_SIZE];
        rippleCursorRef.current += 1;
        ripple.active = true;
        ripple.x = cx;
        ripple.y = cy;
        ripple.life = 0.32;
        ripple.maxLife = 0.32;
        ripple.color = color;
      }
    },
    []
  );

  const finishSong = useCallback((skipped = false) => {
    audioStartedRef.current = false;
    synthRef.current?.dispose();
    synthRef.current = null;
    const snapshot = scoreRef.current;
    const judgedCount =
      snapshot.perfectCount + snapshot.goodCount + snapshot.missCount;
    const isEmptySkip = skipped && judgedCount === 0;
    const acc = isEmptySkip ? 75 : calculateAccuracyPercent(snapshot);
    const reward = getRhythmStatReward(
      acc,
      isEmptySkip ? false : snapshot.overdriveReached
    );
    setWasSkipped(isEmptySkip);
    setHudScore(snapshot);
    setFinalReward(reward);
    setPhase('summary');
  }, []);

  const handleSelectArcadeTrack = useCallback(
    (nextTrackId: RhythmTrackId) => {
      if (!isArcadeMode) return;
      if (!unlockedArcadeTracks.includes(nextTrackId)) return;
      playUiTick();
      audioStartedRef.current = false;
      synthRef.current?.dispose();
      synthRef.current = null;
      const chart = createRuntimeChart(buildTrackChart(nextTrackId));
      notesRef.current = chart;
      const freshScore = createInitialScoreState(chart.length);
      scoreRef.current = freshScore;
      songTimeRef.current = 0;
      climaxStateRef.current = false;
      overdriveBurstTriggeredRef.current = false;
      laneFlashRef.current = [0, 0, 0, 0];
      setSelectedTrackId(nextTrackId);
      setIsClimaxActive(false);
      setFinalReward(null);
      setWasSkipped(false);
      setHudScore(freshScore);
      setPhase('ready');
    },
    [isArcadeMode, unlockedArcadeTracks]
  );

  const startSong = useCallback(async () => {
    audioStartedRef.current = false;
    synthRef.current?.dispose();

    const activeTrackId: RhythmTrackId = trackId;
    const chart = createRuntimeChart(buildTrackChart(activeTrackId));
    notesRef.current = chart;
    const freshScore = createInitialScoreState(chart.length);
    scoreRef.current = freshScore;
    songTimeRef.current = 0;
    climaxStateRef.current = false;
    overdriveBurstTriggeredRef.current = false;
    laneFlashRef.current = [0, 0, 0, 0];
    hitCalloutRef.current =
      activeTrackId === 'its_going_down'
        ? {
            text: 'DISTURBING THE PEACE!',
            subtext: 'S.E.E.S. GROOVE SYNC...',
            color: '#38bdf8',
            timer: 1.0,
          }
        : activeTrackId === 'dance_sbr'
          ? {
              text: 'NYO-HO!!',
              subtext: 'STEEL BALL GROOVE...',
              color: '#4ade80',
              timer: 1.0,
            }
          : {
              text: 'DROP IT!',
              subtext: 'SYNCING TRACK...',
              color: '#f59e0b',
              timer: 1.0,
            };
    sparksRef.current.forEach((s) => {
      s.active = false;
    });
    ripplesRef.current.forEach((r) => {
      r.active = false;
    });
    shakeTimerRef.current = 0;

    setWasSkipped(false);
    setIsClimaxActive(false);
    setHudScore(freshScore);
    setFinalReward(null);
    setPhase('playing');

    const synth = createTrackSynth(activeTrackId);
    synthRef.current = synth;
    await synth.start();
    startWallMsRef.current = performance.now();
    audioStartedRef.current = true;
  }, [trackId]);

  const handleLaneTrigger = useCallback(
    (lane: RhythmLane) => {
      if (phaseRef.current !== 'playing' || isBlockedRef.current) return;
      laneFlashRef.current[lane] = 1;

      const result = judgeNoteHit(
        notesRef.current,
        scoreRef.current,
        lane,
        songTimeRef.current
      );
      scoreRef.current = result.nextState;

      if (result.hit && result.judgment) {
        const isPerfect = result.judgment === 'PERFECT';
        const color = isPerfect ? '#facc15' : '#38bdf8';
        if (result.midi !== null) {
          synthRef.current?.playHitFeedback(
            result.midi,
            songTimeRef.current >= trackMetaRef.current.climaxStartSec
          );
        }
        spawnLaneSparks(lane, isPerfect ? 18 : 10, color, true);

        const combo = result.nextState.combo;
        let milestone = '';
        if (combo === 10) milestone = '10x STAND SYNC!';
        else if (combo === 25) milestone = '25x GOLDEN FEVER!!';
        else if (combo === 50) milestone = '50x REQUIEM!!';
        else if (combo > 0 && combo % 30 === 0) milestone = `${combo}x UNSTOPPABLE!`;

        if (
          result.nextState.overdriveReached &&
          !overdriveBurstTriggeredRef.current
        ) {
          overdriveBurstTriggeredRef.current = true;
          playAllOutAttack();
          playLevelUp();
          shakeTimerRef.current = 0.1;
          hitCalloutRef.current = {
            text: 'OVERDRIVE 100%!!',
            subtext: 'MAXIMUM STAND CHARGE!',
            color: '#facc15',
            timer: 1.2,
          };
        } else {
          hitCalloutRef.current = {
            text: isPerfect ? 'PERFECT!!' : 'GOOD!',
            subtext: milestone,
            color,
            timer: milestone ? 0.65 : 0.45,
          };
          if (isPerfect) {
            shakeTimerRef.current =
              songTimeRef.current >= trackMetaRef.current.climaxStartSec
                ? 0.08
                : 0.045;
          }
        }
        setHudScore(result.nextState);
      } else if (result.judgment === 'MISS') {
        synthRef.current?.playMissFeedback();
        hitCalloutRef.current = {
          text: 'MISS',
          subtext: '',
          color: '#fb7185',
          timer: 0.4,
        };
        setHudScore(result.nextState);
      }
    },
    [spawnLaneSparks]
  );

  // Keyboard bindings (DFJK + Arrows, Space/Enter on Ready)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlockedRef.current) return;

      if (phaseRef.current === 'ready') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          void startSong();
        }
        return;
      }

      if (phaseRef.current !== 'playing') return;
      if (e.repeat) return;

      const lane = mapKeyToRhythmLane(e.key);
      if (lane !== null) {
        e.preventDefault();
        setPressedLanes((prev) => {
          const next: [boolean, boolean, boolean, boolean] = [...prev] as [
            boolean,
            boolean,
            boolean,
            boolean,
          ];
          next[lane] = true;
          return next;
        });
        handleLaneTrigger(lane);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lane = mapKeyToRhythmLane(e.key);
      if (lane !== null) {
        setPressedLanes((prev) => {
          const next: [boolean, boolean, boolean, boolean] = [...prev] as [
            boolean,
            boolean,
            boolean,
            boolean,
          ];
          next[lane] = false;
          return next;
        });
      }
    };

    const onBlur = () => {
      setPressedLanes([false, false, false, false]);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleLaneTrigger, startSong]);

  // 60Hz Canvas2D simulation & render loop locked to Web Audio clock
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      synthRef.current?.syncMute(getAudioMuted());

      if (
        phaseRef.current === 'playing' &&
        !isBlockedRef.current &&
        audioStartedRef.current
      ) {
        const audioClock = synthRef.current?.getCurrentTimeSec() ?? 0;
        if (audioClock > 0.001 || synthRef.current?.isUsingBuffer()) {
          songTimeRef.current = audioClock;
        } else if (now - startWallMsRef.current > 120) {
          // Graceful fallback clock when audio device is unavailable
          songTimeRef.current += dt;
        }

        const activeMeta = trackMetaRef.current;
        const isClimaxNow = songTimeRef.current >= activeMeta.climaxStartSec;
        if (isClimaxNow !== climaxStateRef.current) {
          climaxStateRef.current = isClimaxNow;
          setIsClimaxActive(isClimaxNow);
        }

        // Prune missed notes
        const missed = pruneMissedNotes(
          notesRef.current,
          scoreRef.current,
          songTimeRef.current
        );
        if (missed.newlyMissed.length > 0) {
          scoreRef.current = missed.nextState;
          synthRef.current?.playMissFeedback();
          hitCalloutRef.current = {
            text: 'MISS',
            subtext: '',
            color: '#fb7185',
            timer: 0.4,
          };
          setHudScore(missed.nextState);
        }

        if (progressBarRef.current) {
          const ratio = Math.min(1, songTimeRef.current / activeMeta.durationSec);
          progressBarRef.current.style.transform = `scaleX(${ratio})`;
        }

        if (songTimeRef.current >= activeMeta.durationSec) {
          finishSong(false);
        }
      }

      // Update transient timers
      for (let i = 0; i < 4; i += 1) {
        laneFlashRef.current[i] = Math.max(0, laneFlashRef.current[i] - dt * 5.6);
      }
      if (hitCalloutRef.current.timer > 0) {
        hitCalloutRef.current.timer = Math.max(0, hitCalloutRef.current.timer - dt);
      }
      if (shakeTimerRef.current > 0) {
        shakeTimerRef.current = Math.max(0, shakeTimerRef.current - dt);
      }
      const sparks = sparksRef.current;
      for (let i = 0; i < sparks.length; i += 1) {
        const s = sparks[i];
        if (!s.active) continue;
        s.life -= dt;
        if (s.life <= 0) {
          s.active = false;
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 340 * dt;
      }

      const ripples = ripplesRef.current;
      for (let i = 0; i < ripples.length; i += 1) {
        const r = ripples[i];
        if (!r.active) continue;
        r.life -= dt;
        if (r.life <= 0) {
          r.active = false;
        }
      }

      // Read live audio frequency spectrum from MP3
      const bins = freqBinsRef.current;
      const hasSpectrum =
        phaseRef.current === 'playing' &&
        Boolean(synthRef.current?.getFrequencyData(bins));

      let bassEnergy = 0;
      if (hasSpectrum) {
        for (let b = 0; b < 8; b += 1) {
          bassEnergy += bins[b];
        }
        bassEnergy = bassEnergy / (8 * 255);
      }

      // Draw Canvas2D Guitar Hero Highway
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const activeMeta = trackMetaRef.current;
        const t = songTimeRef.current;
        const isClimax = t >= activeMeta.climaxStartSec;
        const comboNow = scoreRef.current.combo;
        const isFever = comboNow >= 15 || isClimax;

        ctx.save();
        if (shakeTimerRef.current > 0) {
          const amp = (shakeTimerRef.current / 0.08) * 5;
          ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
        }

        // Deep stage backdrop reactive to MP3 bass
        ctx.fillStyle = isClimax
          ? `rgb(${25 + Math.round(bassEnergy * 24)}, 10, ${28 + Math.round(bassEnergy * 18)})`
          : '#0b0d14';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // JoJo vertical speed streaks
        ctx.strokeStyle = isClimax
          ? `rgba(250, 204, 21, ${0.14 + bassEnergy * 0.16})`
          : `rgba(225, 29, 72, ${0.1 + bassEnergy * 0.12})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i += 1) {
          const sx = (i * 119 + ((t * 55) % 120)) % CANVAS_W;
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, CANVAS_H);
          ctx.stroke();
        }

        // Live Audio Equalizer Bars flanking the highway
        const eqCount = 24;
        const eqStepH = CANVAS_H / eqCount;
        for (let i = 0; i < eqCount; i += 1) {
          const binVal = hasSpectrum
            ? bins[Math.min(63, i * 2)] / 255
            : Math.max(0.08, Math.sin(t * 6 + i * 0.6) * 0.15 + 0.15);
          const barLen = 6 + binVal * (TRACK_LEFT - 10);
          const yPos = CANVAS_H - (i + 1) * eqStepH + 2;
          ctx.fillStyle = isClimax
            ? `rgba(250, 204, 21, ${0.35 + binVal * 0.6})`
            : `rgba(225, 29, 72, ${0.3 + binVal * 0.6})`;
          ctx.fillRect(4, yPos, barLen, eqStepH - 4);
          ctx.fillRect(CANVAS_W - 4 - barLen, yPos, barLen, eqStepH - 4);
        }

        // Highway dark slate board
        ctx.fillStyle = '#121522';
        ctx.fillRect(TRACK_LEFT, 0, TRACK_WIDTH, CANVAS_H);

        // Subtle Fever/Overdrive aura along highway edges
        if (isFever && phaseRef.current === 'playing') {
          const auraGrad = ctx.createLinearGradient(TRACK_LEFT, 0, TRACK_RIGHT, 0);
          auraGrad.addColorStop(0, isClimax ? 'rgba(250,204,21,0.18)' : 'rgba(56,189,248,0.12)');
          auraGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
          auraGrad.addColorStop(1, isClimax ? 'rgba(250,204,21,0.18)' : 'rgba(56,189,248,0.12)');
          ctx.fillStyle = auraGrad;
          ctx.fillRect(TRACK_LEFT, 0, TRACK_WIDTH, CANVAS_H);
        }

        // Lane columns & active flash
        for (let lane = 0; lane < 4; lane += 1) {
          const lx = TRACK_LEFT + lane * LANE_W;
          const flash = laneFlashRef.current[lane];
          if (flash > 0.01) {
            const grad = ctx.createLinearGradient(0, 100, 0, HIT_LINE_Y + 32);
            grad.addColorStop(0, 'rgba(255,255,255,0)');
            grad.addColorStop(
              1,
              `${LANE_COLORS[lane]}${Math.round(flash * 115)
                .toString(16)
                .padStart(2, '0')}`
            );
            ctx.fillStyle = grad;
            ctx.fillRect(lx + 2, 100, LANE_W - 4, HIT_LINE_Y - 68);
          }

          // Center fret string line
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(lx + LANE_W / 2, 0);
          ctx.lineTo(lx + LANE_W / 2, HIT_LINE_Y);
          ctx.stroke();

          if (lane > 0) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, CANVAS_H);
            ctx.stroke();
          }
        }

        // Outer neon borders pulsing with bass
        ctx.strokeStyle = isClimax ? '#facc15' : '#e11d48';
        ctx.lineWidth = (isClimax ? 4 : 3) + bassEnergy * 2.5;
        ctx.beginPath();
        ctx.moveTo(TRACK_LEFT, 0);
        ctx.lineTo(TRACK_LEFT, CANVAS_H);
        ctx.moveTo(TRACK_RIGHT, 0);
        ctx.lineTo(TRACK_RIGHT, CANVAS_H);
        ctx.stroke();

        // Quarter-beat horizontal measure lines aligned to track BPM
        const beatSec = activeMeta.stepSec * 4;
        const anchorSec = activeMeta.anchorSec;
        const firstBeat = Math.floor((t - 0.15 - anchorSec) / beatSec);
        const lastBeat = Math.ceil((t + NOTE_LEAD_SEC - anchorSec) / beatSec);
        for (let b = firstBeat; b <= lastBeat; b += 1) {
          const bt = anchorSec + b * beatSec;
          const progress = (bt - t) / NOTE_LEAD_SEC;
          const y = HIT_LINE_Y * (1 - progress);
          if (y < -4 || y > CANVAS_H) continue;
          const isMeasure = ((b % 4) + 4) % 4 === 0;
          ctx.strokeStyle = isMeasure
            ? 'rgba(245, 158, 11, 0.38)'
            : 'rgba(148, 163, 184, 0.13)';
          ctx.lineWidth = isMeasure ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(TRACK_LEFT, y);
          ctx.lineTo(TRACK_RIGHT, y);
          ctx.stroke();
        }

        // Hit Line & Receptor Rings
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.fillRect(TRACK_LEFT, HIT_LINE_Y - 22, TRACK_WIDTH, 44);
        ctx.strokeStyle = isClimax ? '#facc15' : '#f8f6f0';
        ctx.lineWidth = 2 + bassEnergy * 1.5;
        ctx.beginPath();
        ctx.moveTo(TRACK_LEFT, HIT_LINE_Y);
        ctx.lineTo(TRACK_RIGHT, HIT_LINE_Y);
        ctx.stroke();

        for (let lane = 0; lane < 4; lane += 1) {
          const cx = TRACK_LEFT + lane * LANE_W + LANE_W / 2;
          const flash = laneFlashRef.current[lane];
          const color = LANE_COLORS[lane];

          ctx.save();
          ctx.translate(cx, HIT_LINE_Y);
          const scale = 1 + flash * 0.16;
          ctx.scale(scale, scale);

          ctx.fillStyle = flash > 0.1 ? color : '#181c2c';
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-28, -17, 56, 34, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = flash > 0.1 ? '#0e1016' : '#f8f6f0';
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LANE_LABELS[lane], 0, 1);
          ctx.restore();
        }

        // Expanding Hit Shockwave Ripples
        for (let i = 0; i < ripples.length; i += 1) {
          const r = ripples[i];
          if (!r.active) continue;
          const p = 1 - r.life / r.maxLife;
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.85;
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 3 * (1 - p) + 1;
          ctx.beginPath();
          ctx.roundRect(
            r.x - (30 + p * 22),
            r.y - (18 + p * 14),
            60 + p * 44,
            36 + p * 28,
            10
          );
          ctx.stroke();
          ctx.restore();
        }

        // Falling Guitar Hero / Piano Notes
        const chartNotes = notesRef.current;
        for (let i = 0; i < chartNotes.length; i += 1) {
          const note = chartNotes[i];
          if (note.judged) continue;
          const dtToHit = note.timeSec - t;
          if (dtToHit > NOTE_LEAD_SEC) break;
          if (dtToHit < -0.25) continue;

          const y = HIT_LINE_Y * (1 - dtToHit / NOTE_LEAD_SEC);
          const cx = TRACK_LEFT + note.lane * LANE_W + LANE_W / 2;
          const color = LANE_COLORS[note.lane];

          // Sustain / Hold tail for held chords
          if (note.durationSec >= 0.25) {
            const tailPx = Math.min(
              150,
              ((note.durationSec - 0.08) / NOTE_LEAD_SEC) * HIT_LINE_Y
            );
            const tailGrad = ctx.createLinearGradient(0, y - tailPx, 0, y);
            tailGrad.addColorStop(0, `${color}22`);
            tailGrad.addColorStop(1, `${color}aa`);
            ctx.fillStyle = tailGrad;
            ctx.beginPath();
            ctx.roundRect(cx - 9, y - tailPx, 18, tailPx, 6);
            ctx.fill();
            ctx.strokeStyle = `${color}cc`;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          ctx.save();
          ctx.translate(cx, y);

          if (note.isClimax) {
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 14;
          }

          ctx.fillStyle = color;
          ctx.strokeStyle = '#f8f6f0';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-30, -14, 60, 28, 7);
          ctx.fill();
          ctx.stroke();

          // Gloss piano cap
          ctx.fillStyle = 'rgba(255,255,255,0.48)';
          ctx.beginPath();
          ctx.roundRect(-22, -10, 44, 7, 3);
          ctx.fill();

          ctx.fillStyle = '#0e1016';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LANE_ARROW_NAMES[note.lane], 0, 2);
          ctx.restore();
        }

        // Pooled Sparks
        for (let i = 0; i < sparks.length; i += 1) {
          const s = sparks[i];
          if (!s.active) continue;
          ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Floating Judgment + Combo Milestone Callout
        if (hitCalloutRef.current.timer > 0) {
          const alpha = Math.min(1, hitCalloutRef.current.timer * 2.5);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = 'bold 30px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0e1016';
          ctx.fillText(hitCalloutRef.current.text, CANVAS_W / 2 + 2, 332);
          ctx.fillStyle = hitCalloutRef.current.color;
          ctx.fillText(hitCalloutRef.current.text, CANVAS_W / 2, 330);

          if (hitCalloutRef.current.subtext) {
            ctx.font = 'bold 16px "JetBrains Mono", monospace';
            ctx.fillStyle = '#facc15';
            ctx.fillText(hitCalloutRef.current.subtext, CANVAS_W / 2, 356);
          }
          ctx.restore();
        }

        // Top Live Section Banner inside Canvas
        if (phaseRef.current === 'playing') {
          const section = getSectionLabel(
            t,
            activeMeta.id,
            activeMeta.climaxStartSec
          );
          ctx.save();
          ctx.fillStyle = 'rgba(11, 13, 20, 0.78)';
          ctx.fillRect(TRACK_LEFT + 16, 10, TRACK_WIDTH - 32, 30);
          ctx.strokeStyle = section.accent;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(TRACK_LEFT + 16, 10, TRACK_WIDTH - 32, 30);
          ctx.fillStyle = section.accent;
          ctx.font = 'bold 15px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(section.label, CANVAS_W / 2, 26);
          ctx.restore();
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [finishSong]);

  const accuracyPercent = calculateAccuracyPercent(hudScore);
  const currentGrade =
    hudScore.perfectCount + hudScore.goodCount + hudScore.missCount === 0
      ? 'S'
      : getRhythmStatReward(accuracyPercent).grade;

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0b0d14] text-[#f8f6f0] pt-16 pb-5 px-3 sm:px-6 flex flex-col justify-center">
      {/* Dramatic Diagonal JoJo/Persona Background */}
      <svg
        viewBox="0 0 1200 700"
        className="pointer-events-none fixed inset-0 w-full h-full opacity-20"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon points="0,0 420,0 180,700 0,700" fill="#e11d48" />
        <polygon points="940,0 1200,0 1200,700 760,700" fill="#f59e0b" />
      </svg>

      <div className="relative z-10 max-w-6xl w-full mx-auto flex flex-col gap-3">
        {/* Song Header + Live Score Strip */}
        <div className="bg-[#141720] border-2 border-[#f59e0b] px-4 py-2.5 shadow-[4px_4px_0px_#e11d48] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 bg-[#e11d48] border border-[#f8f6f0] flex items-center justify-center shrink-0">
              <Music className="w-5 h-5 text-[#f8f6f0]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wider text-[#f8f6f0] truncate">
                {trackMeta.title} · {trackMeta.subtitle}
              </h1>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#facc15] flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {trackMeta.bpm} BPM · {trackMeta.musicalKey} · MP3 Master Sync ·{' '}
                  {stand.name}
                  {hasSteelBall ? ' · Steel Ball Edition' : ''}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 font-mono tabular-nums text-sm">
            <div>
              <span className="text-[10px] uppercase text-[#94a3b8] block">Score</span>
              <span
                data-testid="rhythm-score"
                className="font-display text-xl font-bold text-[#f8f6f0]"
              >
                {hudScore.score}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[#94a3b8] block">Combo</span>
              <span
                data-testid="rhythm-combo"
                className="font-display text-xl font-bold text-[#facc15]"
              >
                {hudScore.combo}x
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[#94a3b8] block">Acc / Rank</span>
              <span className="font-display text-xl font-bold text-[#38bdf8]">
                {accuracyPercent}% ({currentGrade})
              </span>
            </div>
            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => finishSong(true)}
                className="px-2.5 py-1 bg-[#1e2433] hover:bg-[#334155] border border-[#475569] text-xs font-mono uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
              >
                Finish Now
              </button>
            )}
          </div>
        </div>

        {/* Song Progress Bar */}
        <div className="w-full h-2 bg-[#1e2433] border border-[#334155] overflow-hidden">
          <div
            ref={progressBarRef}
            className={`h-full w-full origin-left transition-colors ${
              isClimaxActive ? 'bg-[#facc15]' : 'bg-[#f59e0b]'
            }`}
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        {/* Main 3-Column Rhythm Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,640px)_220px] items-center justify-center gap-4">
          {/* Left Stage Card: Julia on the Mountain Grand Piano */}
          <aside
            className={`hidden lg:flex flex-col bg-[#141720] border-2 p-3 transition-all ${
              isClimaxActive || hudScore.combo >= 15
                ? 'border-[#facc15] shadow-[5px_5px_0px_#facc15]'
                : 'border-[#f8f6f0] shadow-[5px_5px_0px_#e11d48]'
            }`}
          >
            <div className="aspect-[4/4] overflow-hidden border border-[#334155] mb-2.5">
              <AssetImage
                src={GAME_ASSETS.julia}
                alt="Julia playing the Basecamp Grand Piano"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <span className="font-display text-lg font-bold uppercase tracking-wider text-[#f8f6f0]">
              Julia
            </span>
            <span className="font-mono text-[11px] uppercase text-[#facc15]">
              {stand.name}
            </span>
            <p className="mt-2 text-xs text-[#cbd5e1] leading-snug">
              {isClimaxActive
                ? '“GOLDEN WIND CLIMAX! Nail every note for maximum Requiem Overdrive!”'
                : hudScore.combo >= 15
                  ? '“Stand aura blazing! Ride the beat through the orchestra drop!”'
                  : '“Hit D, F, J, K (or Arrow keys) right on the receptor line!”'}
            </p>
          </aside>

          {/* Center Guitar Hero Canvas Highway + Touch Pads */}
          <div className="relative w-full max-w-[640px] mx-auto flex flex-col items-center">
            <div
              className={`relative w-full border-2 bg-[#0b0d14] overflow-hidden transition-shadow ${
                isClimaxActive
                  ? 'border-[#facc15] shadow-[8px_8px_0px_#facc15]'
                  : 'border-[#f59e0b] shadow-[8px_8px_0px_#e11d48]'
              } ${
                phase === 'playing'
                  ? ''
                  : 'min-h-[400px] sm:min-h-[500px] flex flex-col justify-center'
              }`}
            >
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                data-testid="rhythm-canvas"
                className={
                  phase === 'playing'
                    ? 'block w-full h-auto max-h-[58vh] object-contain'
                    : 'absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none'
                }
              />

              {/* Ready Pre-Start Overlay */}
              {phase === 'ready' && (
                <div className="relative z-10 bg-[#0b0d14]/82 flex flex-col items-center justify-center p-5 text-center">
                  <span className="font-mono text-xs uppercase tracking-widest text-[#facc15] mb-1">
                    {isArcadeMode
                      ? 'Arcade Mode · Select Any Unlocked Track'
                      : hasSteelBall
                        ? 'Steel Ball Unlocked · Golden Spin Rhythm Duel'
                        : 'Audio-Synced Rhythm Duel · Basecamp Piano'}
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wider text-[#f8f6f0]">
                    {trackMeta.title}
                  </h2>

                  {isArcadeMode && (
                    <div
                      data-testid="arcade-rhythm-track-selector"
                      className="mt-3 flex flex-wrap items-center justify-center gap-2 max-w-lg"
                    >
                      {ALL_RHYTHM_TRACK_IDS.map((id) => {
                        const meta = getRhythmTrackMeta(id);
                        const isSelected = id === trackId;
                        const isUnlocked = unlockedArcadeTracks.includes(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            disabled={!isUnlocked}
                            data-testid={`rhythm-select-${id}`}
                            onClick={() => handleSelectArcadeTrack(id)}
                            className={`px-3 py-1.5 border text-left transition-colors ${
                              !isUnlocked
                                ? 'bg-[#0e1118] border-[#334155] text-[#64748b] cursor-not-allowed'
                                : isSelected
                                  ? 'bg-[#e11d48] border-[#facc15] text-[#f8f6f0] shadow-[2px_2px_0px_#f59e0b] cursor-pointer'
                                  : 'bg-[#141720] hover:bg-[#1e2433] border-[#475569] text-[#cbd5e1] cursor-pointer'
                            }`}
                          >
                            <span className="font-display text-sm font-bold uppercase flex items-center gap-1 leading-tight">
                              {!isUnlocked && <Lock className="w-3 h-3 text-[#fb7185]" />}
                              <span>{meta.title}</span>
                            </span>
                            <span className="font-mono text-[10px] opacity-85 block tabular-nums">
                              {isUnlocked
                                ? `${meta.bpm} BPM · ${meta.musicalKey}`
                                : `Locked · ${formatBigCash(ITS_GOING_DOWN_PRICE)} in Shop`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <p className="mt-2.5 text-sm text-[#cbd5e1] max-w-md">
                    {trackId === 'its_going_down' ? (
                      <>
                        Persona 3 Reload battle anthem! Ride the S.E.E.S. groove,
                        nail the rap verse, and erupt on{' '}
                        <strong>Disturbing the Peace!</strong>
                      </>
                    ) : trackId === 'dance_sbr' ? (
                      <>
                        Full <strong>Dance With Steel Ball Run</strong>{' '}
                        disco-orchestral remix synced to the millisecond—hit the
                        Spin groove to max your Overdrive!
                      </>
                    ) : (
                      <>
                        Full original <strong>Il Vento d’Oro</strong> track synced to
                        the millisecond! Survive the scratch drop, nail the solo, and
                        unleash Overdrive on the Golden Wind climax.
                      </>
                    )}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 font-mono text-xs">
                    {LANE_LABELS.map((keyLabel, idx) => (
                      <span
                        key={keyLabel}
                        className="px-3 py-1.5 border-2 font-bold text-[#0e1016]"
                        style={{
                          backgroundColor: LANE_COLORS[idx],
                          borderColor: '#f8f6f0',
                        }}
                      >
                        [{keyLabel}] / {LANE_ARROW_NAMES[idx]}
                      </span>
                    ))}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      data-rhythm-start="true"
                      onClick={() => void startSong()}
                      className="px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] font-display text-xl font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
                    >
                      {trackId === 'its_going_down'
                        ? audioReady
                          ? 'Disturb the Peace! [Space]'
                          : 'Load & Disturb Peace! [Space]'
                        : trackId === 'dance_sbr'
                          ? audioReady
                            ? 'Spin & Dance! [Space]'
                            : 'Load & Spin Beat! [Space]'
                          : audioReady
                            ? 'Drop the Piano! [Space]'
                            : 'Load & Drop Piano! [Space]'}
                    </button>
                    <button
                      type="button"
                      onClick={() => finishSong(true)}
                      className="px-4 py-3 bg-[#141720] hover:bg-[#1e2433] border-2 border-[#475569] font-mono text-xs uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
                    >
                      {isArcadeMode ? 'Exit Track' : 'Skip to Sephiroth'}
                    </button>
                  </div>
                </div>
              )}

              {/* End-of-Song Summary Overlay */}
              {phase === 'summary' && finalReward && (
                <div className="relative z-10 bg-[#0b0d14]/88 flex flex-col items-center justify-center p-3 sm:p-6">
                  <div className="w-full max-w-md bg-[#141720] border-2 border-[#f59e0b] shadow-[6px_6px_0px_#e11d48] p-4 sm:p-5 text-left">
                    <div className="flex items-center justify-between gap-3 border-b border-[#334155] pb-3">
                      <div>
                        <span className="font-mono text-[11px] uppercase tracking-widest text-[#facc15]">
                          {trackId === 'its_going_down'
                            ? 'S.E.E.S. Encore Performance'
                            : trackId === 'dance_sbr'
                              ? 'Steel Ball Run Performance'
                              : 'Golden Wind Performance'}
                        </span>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#f8f6f0]">
                          {isArcadeMode ? `${trackMeta.title} Clear!` : 'Stand Overdrive Ready!'}
                        </h2>
                      </div>
                      <div
                        data-testid="rhythm-grade"
                        className="w-14 h-14 bg-[#e11d48] border-2 border-[#f8f6f0] shadow-[3px_3px_0px_#f59e0b] flex flex-col items-center justify-center shrink-0"
                      >
                        <span className="text-[9px] font-mono uppercase text-[#fde68a]">
                          Rank
                        </span>
                        <span className="font-display text-3xl font-bold leading-none text-[#f8f6f0]">
                          {finalReward.grade}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 my-3 font-mono text-xs tabular-nums">
                      <div className="bg-[#0b0d14] border border-[#334155] p-2 text-center">
                        <span className="text-[#94a3b8] block">Score</span>
                        <span className="text-base font-bold text-[#f8f6f0]">
                          {hudScore.score}
                        </span>
                      </div>
                      <div className="bg-[#0b0d14] border border-[#334155] p-2 text-center">
                        <span className="text-[#94a3b8] block">Max Combo</span>
                        <span className="text-base font-bold text-[#facc15]">
                          {hudScore.maxCombo}x
                        </span>
                      </div>
                      <div className="bg-[#0b0d14] border border-[#334155] p-2 text-center">
                        <span className="text-[#94a3b8] block">Accuracy</span>
                        <span className="text-base font-bold text-[#38bdf8]">
                          {wasSkipped ? 'WARMUP' : `${calculateAccuracyPercent(hudScore)}%`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs font-mono text-[#cbd5e1] mb-3 px-1">
                      <span className="text-[#facc15]">
                        PERFECT {hudScore.perfectCount}
                      </span>
                      <span className="text-[#38bdf8]">
                        GOOD {hudScore.goodCount}
                      </span>
                      <span className="text-[#fb7185]">
                        MISS {hudScore.missCount}
                      </span>
                    </div>

                    <div className="bg-[#f8f6f0] text-[#11131a] border border-[#11131a] p-3 mb-3">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#e11d48] mb-1">
                        Dr. House’s Review
                      </div>
                      <p className="text-xs sm:text-sm font-medium leading-snug">
                        “{finalReward.houseQuote}”
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono text-[#4ade80] mb-4">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>
                        +{finalReward.charmBonus} Charm · +{finalReward.knowledgeBonus}{' '}
                        Knowledge · +{finalReward.gutsBonus} Guts · Overdrive ON
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 justify-end">
                      {isArcadeMode && (
                        <button
                          type="button"
                          onClick={() => handleSelectArcadeTrack(trackId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#141720] hover:bg-[#1e2433] border border-[#f59e0b]/70 font-mono text-xs uppercase font-bold text-[#facc15] cursor-pointer"
                        >
                          <Music className="w-3.5 h-3.5" />
                          Change Song
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void startSong()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1e2433] hover:bg-[#334155] border border-[#475569] font-mono text-xs uppercase font-bold text-[#f8f6f0] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Retry Solo
                      </button>
                      <button
                        type="button"
                        onClick={() => onComplete(finalReward)}
                        className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
                      >
                        <Trophy className="w-4 h-4" />
                        {isArcadeMode ? 'Return to Title' : 'Face Sephiroth'}
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Piano / Guitar Hero Fret Buttons (Mouse + Mobile Touch) */}
            <div className="w-full grid grid-cols-4 gap-2 mt-2.5">
              {LANE_LABELS.map((label, idx) => {
                const lane = idx as RhythmLane;
                const active = pressedLanes[lane];
                return (
                  <button
                    key={label}
                    type="button"
                    aria-label={`Hit Piano Lane ${idx + 1} (${label} or ${LANE_ARROW_NAMES[idx]})`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setPressedLanes((prev) => {
                        const next: [boolean, boolean, boolean, boolean] = [
                          ...prev,
                        ] as [boolean, boolean, boolean, boolean];
                        next[lane] = true;
                        return next;
                      });
                      handleLaneTrigger(lane);
                    }}
                    onPointerUp={() => {
                      setPressedLanes((prev) => {
                        const next: [boolean, boolean, boolean, boolean] = [
                          ...prev,
                        ] as [boolean, boolean, boolean, boolean];
                        next[lane] = false;
                        return next;
                      });
                    }}
                    onPointerLeave={() => {
                      setPressedLanes((prev) => {
                        const next: [boolean, boolean, boolean, boolean] = [
                          ...prev,
                        ] as [boolean, boolean, boolean, boolean];
                        next[lane] = false;
                        return next;
                      });
                    }}
                    className={`py-2.5 sm:py-3 border-2 font-display text-lg sm:text-xl font-bold uppercase tracking-wider transition-transform cursor-pointer select-none ${
                      active ? 'translate-y-0.5 brightness-125' : ''
                    }`}
                    style={{
                      backgroundColor: active ? LANE_COLORS[lane] : '#141720',
                      borderColor: LANE_COLORS[lane],
                      color: active ? '#0b0d14' : '#f8f6f0',
                    }}
                  >
                    {label} <span className="text-xs opacity-75">{LANE_ARROW_NAMES[lane]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Stage Card: Dr. House Keeping Rhythm */}
          <aside
            className={`hidden lg:flex flex-col bg-[#141720] border-2 p-3 transition-all ${
              isClimaxActive
                ? 'border-[#facc15] shadow-[5px_5px_0px_#e11d48]'
                : 'border-[#f8f6f0] shadow-[5px_5px_0px_#f59e0b]'
            }`}
          >
            <div className="aspect-[4/4] overflow-hidden border border-[#334155] mb-2.5">
              <AssetImage
                src={getHouseAsset('houseArrow', hasSteelBall)}
                alt="Dr. Gregory House holding Stand Arrow"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <span className="font-display text-lg font-bold uppercase tracking-wider text-[#f8f6f0]">
              Dr. House
            </span>
            <span className="font-mono text-[11px] uppercase text-[#e11d48]">
              Overdrive Meter: {hudScore.overdriveCharge}%
              {hudScore.overdriveReached ? ' · MAX!' : ''}
            </span>
            <div className="w-full h-2 bg-[#0b0d14] border border-[#334155] mt-1.5 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-150 ${
                  hudScore.overdriveReached
                    ? 'bg-[#ec4899]'
                    : isClimaxActive
                      ? 'bg-[#facc15]'
                      : 'bg-[#e11d48]'
                }`}
                style={{ width: `${hudScore.overdriveCharge}%` }}
              />
            </div>
            {standId === 'tusk' && (
              <div
                className={`mt-2 px-2 py-1 border text-[10px] font-mono uppercase font-bold text-center ${
                  hudScore.overdriveReached
                    ? 'bg-[#500724] border-[#ec4899] text-[#fbcfe8]'
                    : 'bg-[#0b0d14] border-[#475569] text-[#f472b6]'
                }`}
              >
                {hudScore.overdriveReached
                  ? '✓ TUSK ACT 4 EVOLVED!'
                  : '100% Overdrive = Tusk Act 4'}
              </div>
            )}
            <div className="mt-2.5 grid grid-cols-3 gap-1 font-mono text-[10px] text-center bg-[#0b0d14] border border-[#334155] p-1.5">
              <div>
                <span className="text-[#facc15] block font-bold">{hudScore.perfectCount}</span>
                <span className="text-[#94a3b8]">PERF</span>
              </div>
              <div>
                <span className="text-[#38bdf8] block font-bold">{hudScore.goodCount}</span>
                <span className="text-[#94a3b8]">GOOD</span>
              </div>
              <div>
                <span className="text-[#fb7185] block font-bold">{hudScore.missCount}</span>
                <span className="text-[#94a3b8]">MISS</span>
              </div>
            </div>
            <p className="mt-2 text-xs text-[#cbd5e1] leading-snug">
              {hudScore.missCount === 0 && hudScore.perfectCount > 5
                ? '“Not bad—you actually keep better rhythm than my heart monitor.”'
                : '“Play the riff, charge your Stand, and blow Sephiroth off the mountain.”'}
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
