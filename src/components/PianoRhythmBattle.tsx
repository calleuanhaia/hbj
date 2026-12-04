import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Music, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import { getStandDefinition } from '../game/combatEngine';
import {
  buildIlVentoChart,
  createIlVentoSynth,
  IL_VENTO_BPM,
  IL_VENTO_DURATION_SEC,
  IlVentoSynthController,
  STEP_SEC,
} from '../game/ilVentoDoro';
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

const CANVAS_W = 640;
const CANVAS_H = 500;
const TRACK_LEFT = 24;
const TRACK_RIGHT = 616;
const TRACK_WIDTH = TRACK_RIGHT - TRACK_LEFT;
const LANE_W = TRACK_WIDTH / 4;
const HIT_LINE_Y = 428;
const NOTE_LEAD_SEC = 1.35;
const CLIMAX_START_SEC = 144 * STEP_SEC;
const SPARK_POOL_SIZE = 72;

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

export function PianoRhythmBattle({
  standId,
  isBlocked,
  onComplete,
}: PianoRhythmBattleProps) {
  const stand = getStandDefinition(standId);
  const [phase, setPhase] = useState<RhythmPhase>('ready');
  const [hudScore, setHudScore] = useState<RhythmScoreState>(() =>
    createInitialScoreState(buildIlVentoChart().length)
  );
  const [finalReward, setFinalReward] = useState<RhythmStatReward | null>(null);
  const [wasSkipped, setWasSkipped] = useState(false);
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
  const notesRef = useRef<RuntimeChartNote[]>(createRuntimeChart(buildIlVentoChart()));
  const scoreRef = useRef<RhythmScoreState>(
    createInitialScoreState(notesRef.current.length)
  );
  const songTimeRef = useRef(0);
  const laneFlashRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  const hitCalloutRef = useRef<{
    text: string;
    color: string;
    timer: number;
  }>({ text: '', color: '#f59e0b', timer: 0 });
  const sparksRef = useRef<HitSpark[]>(createSparkPool());
  const sparkCursorRef = useRef(0);
  const shakeTimerRef = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    isBlockedRef.current = isBlocked;
  }, [isBlocked]);

  useEffect(() => {
    return () => {
      synthRef.current?.dispose();
      synthRef.current = null;
    };
  }, []);

  const spawnLaneSparks = useCallback((lane: RhythmLane, count: number, color: string) => {
    const cx = TRACK_LEFT + lane * LANE_W + LANE_W / 2;
    const cy = HIT_LINE_Y;
    const pool = sparksRef.current;

    for (let i = 0; i < count; i += 1) {
      const slot = pool[sparkCursorRef.current % SPARK_POOL_SIZE];
      sparkCursorRef.current += 1;
      const angle = -Math.PI + Math.random() * Math.PI * 1.1 - 0.05;
      const speed = 110 + Math.random() * 210;
      slot.active = true;
      slot.x = cx + (Math.random() - 0.5) * 26;
      slot.y = cy + (Math.random() - 0.5) * 10;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = Math.sin(angle) * speed - 40;
      slot.life = 0.28 + Math.random() * 0.22;
      slot.maxLife = slot.life;
      slot.color = color;
      slot.size = 3 + Math.random() * 4;
    }
  }, []);

  const finishSong = useCallback((skipped = false) => {
    synthRef.current?.dispose();
    synthRef.current = null;
    const snapshot = scoreRef.current;
    const judgedCount =
      snapshot.perfectCount + snapshot.goodCount + snapshot.missCount;
    const acc =
      skipped && judgedCount === 0 ? 75 : calculateAccuracyPercent(snapshot);
    const reward = getRhythmStatReward(acc);
    setWasSkipped(skipped && judgedCount === 0);
    setHudScore(snapshot);
    setFinalReward(reward);
    setPhase('summary');
  }, []);

  const startSong = useCallback(() => {
    synthRef.current?.dispose();
    const chart = createRuntimeChart(buildIlVentoChart());
    notesRef.current = chart;
    const freshScore = createInitialScoreState(chart.length);
    scoreRef.current = freshScore;
    songTimeRef.current = 0;
    laneFlashRef.current = [0, 0, 0, 0];
    hitCalloutRef.current = { text: 'READY!', color: '#f59e0b', timer: 0.9 };
    sparksRef.current.forEach((s) => {
      s.active = false;
    });
    shakeTimerRef.current = 0;

    const synth = createIlVentoSynth();
    synthRef.current = synth;
    synth.scheduleUpTo(0);

    setWasSkipped(false);
    setHudScore(freshScore);
    setFinalReward(null);
    setPhase('playing');
  }, []);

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
            songTimeRef.current >= CLIMAX_START_SEC
          );
        }
        spawnLaneSparks(lane, isPerfect ? 14 : 8, color);
        hitCalloutRef.current = {
          text: isPerfect ? 'PERFECT!!' : 'GOOD!',
          color,
          timer: 0.45,
        };
        if (isPerfect) {
          shakeTimerRef.current = 0.06;
        }
        setHudScore(result.nextState);
      } else if (result.judgment === 'MISS') {
        synthRef.current?.playMissFeedback();
        hitCalloutRef.current = {
          text: 'MISS',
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
          startSong();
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

  // 60Hz Canvas2D simulation & render loop (never calls setState at 60Hz)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (phaseRef.current === 'playing' && !isBlockedRef.current) {
        songTimeRef.current += dt;
        synthRef.current?.scheduleUpTo(songTimeRef.current);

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
            color: '#fb7185',
            timer: 0.4,
          };
          setHudScore(missed.nextState);
        }

        // Update top progress bar via DOM ref without React re-render
        if (progressBarRef.current) {
          const ratio = Math.min(1, songTimeRef.current / IL_VENTO_DURATION_SEC);
          progressBarRef.current.style.transform = `scaleX(${ratio})`;
        }

        if (songTimeRef.current >= IL_VENTO_DURATION_SEC) {
          finishSong(false);
        }
      }

      // Update transient timers
      for (let i = 0; i < 4; i += 1) {
        laneFlashRef.current[i] = Math.max(0, laneFlashRef.current[i] - dt * 5.2);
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
        s.vy += 320 * dt;
      }

      // Draw Canvas2D highway
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const t = songTimeRef.current;
        const isClimax = t >= CLIMAX_START_SEC;

        ctx.save();
        if (shakeTimerRef.current > 0) {
          const amp = (shakeTimerRef.current / 0.06) * 4;
          ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
        }

        // Deep stage backdrop
        ctx.fillStyle = isClimax ? '#190b1d' : '#0b0d14';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // JoJo vertical speed streaks
        ctx.strokeStyle = isClimax
          ? 'rgba(245, 158, 11, 0.14)'
          : 'rgba(225, 29, 72, 0.10)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i += 1) {
          const sx = (i * 119 + ((t * 40) % 120)) % CANVAS_W;
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, CANVAS_H);
          ctx.stroke();
        }

        // Highway dark slate board
        ctx.fillStyle = '#121521';
        ctx.fillRect(TRACK_LEFT, 0, TRACK_WIDTH, CANVAS_H);

        // Lane columns & active flash
        for (let lane = 0; lane < 4; lane += 1) {
          const lx = TRACK_LEFT + lane * LANE_W;
          const flash = laneFlashRef.current[lane];
          if (flash > 0.01) {
            const grad = ctx.createLinearGradient(0, 120, 0, HIT_LINE_Y + 28);
            grad.addColorStop(0, 'rgba(255,255,255,0)');
            grad.addColorStop(1, `${LANE_COLORS[lane]}${Math.round(flash * 95)
              .toString(16)
              .padStart(2, '0')}`);
            ctx.fillStyle = grad;
            ctx.fillRect(lx + 2, 120, LANE_W - 4, HIT_LINE_Y - 92);
          }

          // Center string line
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(lx + LANE_W / 2, 0);
          ctx.lineTo(lx + LANE_W / 2, HIT_LINE_Y);
          ctx.stroke();

          // Divider
          if (lane > 0) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, CANVAS_H);
            ctx.stroke();
          }
        }

        // Outer neon gold/crimson borders + beat-synced side equalizer glow
        const beatPhase = (t / (STEP_SEC * 4)) % 1;
        const beatPulse = Math.max(0, 1 - beatPhase * 2.5);
        ctx.fillStyle = isClimax
          ? `rgba(250, 204, 21, ${0.12 + beatPulse * 0.25})`
          : `rgba(225, 29, 72, ${0.08 + beatPulse * 0.18})`;
        ctx.fillRect(4, 0, TRACK_LEFT - 8, CANVAS_H);
        ctx.fillRect(TRACK_RIGHT + 4, 0, CANVAS_W - TRACK_RIGHT - 8, CANVAS_H);

        ctx.strokeStyle = isClimax ? '#facc15' : '#e11d48';
        ctx.lineWidth = isClimax ? 4 : 3;
        ctx.beginPath();
        ctx.moveTo(TRACK_LEFT, 0);
        ctx.lineTo(TRACK_LEFT, CANVAS_H);
        ctx.moveTo(TRACK_RIGHT, 0);
        ctx.lineTo(TRACK_RIGHT, CANVAS_H);
        ctx.stroke();

        // Quarter-beat horizontal measure lines
        const beatSec = STEP_SEC * 4;
        const firstBeat = Math.floor(Math.max(0, t - 0.15) / beatSec);
        const lastBeat = Math.ceil((t + NOTE_LEAD_SEC) / beatSec);
        for (let b = firstBeat; b <= lastBeat; b += 1) {
          const bt = b * beatSec;
          const progress = (bt - t) / NOTE_LEAD_SEC;
          const y = HIT_LINE_Y * (1 - progress);
          if (y < -4 || y > CANVAS_H) continue;
          const isMeasure = b % 4 === 0;
          ctx.strokeStyle = isMeasure
            ? 'rgba(245, 158, 11, 0.35)'
            : 'rgba(148, 163, 184, 0.12)';
          ctx.lineWidth = isMeasure ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(TRACK_LEFT, y);
          ctx.lineTo(TRACK_RIGHT, y);
          ctx.stroke();
        }

        // Hit Line & Receptor Rings
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.fillRect(TRACK_LEFT, HIT_LINE_Y - 22, TRACK_WIDTH, 44);
        ctx.strokeStyle = isClimax ? '#facc15' : '#f8f6f0';
        ctx.lineWidth = 2;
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
          const scale = 1 + flash * 0.14;
          ctx.scale(scale, scale);

          // Receptor outer ring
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

        // Falling Piano Notes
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

          // Optional sustain tail for longer held notes
          if (note.durationSec > STEP_SEC * 2.4) {
            const tailPx = Math.min(
              110,
              ((note.durationSec - STEP_SEC) / NOTE_LEAD_SEC) * HIT_LINE_Y
            );
            ctx.fillStyle = `${color}55`;
            ctx.fillRect(cx - 8, y - tailPx, 16, tailPx);
          }

          // Note fret block (Guitar Hero + Piano key bevel)
          ctx.save();
          ctx.translate(cx, y);

          if (note.isClimax) {
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 12;
          }

          ctx.fillStyle = color;
          ctx.strokeStyle = '#f8f6f0';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-30, -14, 60, 28, 7);
          ctx.fill();
          ctx.stroke();

          // Gloss top piano cap
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.roundRect(-22, -10, 44, 7, 3);
          ctx.fill();

          // Direction chevron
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

        // Floating Judgment Callout inside highway
        if (hitCalloutRef.current.timer > 0) {
          const alpha = Math.min(1, hitCalloutRef.current.timer * 2.5);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = 'bold 28px "Oswald", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0e1016';
          ctx.fillText(hitCalloutRef.current.text, CANVAS_W / 2 + 2, 342);
          ctx.fillStyle = hitCalloutRef.current.color;
          ctx.fillText(hitCalloutRef.current.text, CANVAS_W / 2, 340);
          ctx.restore();
        }

        // Climax JoJo Menacing badge inside canvas header
        if (isClimax && phaseRef.current === 'playing') {
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 18px "Oswald", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('ゴゴゴ GOLDEN WIND CLIMAX! ゴゴゴ', CANVAS_W / 2, 34);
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
                Il Vento d’Oro · 3:45 Piano Drop
              </h1>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#facc15]">
                {IL_VENTO_BPM} BPM · B Minor · {stand.name} Sync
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
            className="h-full w-full bg-[#f59e0b] origin-left"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        {/* Main 3-Column Rhythm Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,640px)_220px] items-center justify-center gap-4">
          {/* Left Stage Card: Julia on the Mountain Grand Piano */}
          <aside className="hidden lg:flex flex-col bg-[#141720] border-2 border-[#f8f6f0] p-3 shadow-[5px_5px_0px_#e11d48]">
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
              {hudScore.combo >= 15
                ? '“Stand aura blazing! Keep hitting those 16th-note climbs!”'
                : '“Hit D, F, J, K (or Arrow keys) right on the gold receptor line!”'}
            </p>
          </aside>

          {/* Center Guitar Hero / FNF Canvas Highway + Touch Pads */}
          <div className="relative w-full max-w-[640px] mx-auto flex flex-col items-center">
            <div
              className={`relative w-full border-2 border-[#f59e0b] bg-[#0b0d14] shadow-[8px_8px_0px_#e11d48] overflow-hidden ${
                phase === 'playing' ? '' : 'min-h-[400px] sm:min-h-[500px] flex flex-col justify-center'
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
                <div className="relative z-10 bg-[#0b0d14]/80 flex flex-col items-center justify-center p-5 text-center">
                  <span className="font-mono text-xs uppercase tracking-widest text-[#facc15] mb-1">
                    Crossover Rhythm Duel · Basecamp Piano
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wider text-[#f8f6f0]">
                    The 3:45 Piano Drop
                  </h2>
                  <p className="mt-2 text-sm text-[#cbd5e1] max-w-md">
                    Sync with Dr. House on the snowy grand piano to charge your Stand
                    into full Overdrive before One-Winged Sephiroth arrives!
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
                      onClick={startSong}
                      className="px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] font-display text-xl font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
                    >
                      Drop the Piano! [Space]
                    </button>
                    <button
                      type="button"
                      onClick={() => finishSong(true)}
                      className="px-4 py-3 bg-[#141720] hover:bg-[#1e2433] border-2 border-[#475569] font-mono text-xs uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
                    >
                      Skip to Sephiroth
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
                          Golden Wind Performance
                        </span>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#f8f6f0]">
                          Stand Overdrive Ready!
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
                      <button
                        type="button"
                        onClick={startSong}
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
                        Face Sephiroth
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
          <aside className="hidden lg:flex flex-col bg-[#141720] border-2 border-[#f8f6f0] p-3 shadow-[5px_5px_0px_#f59e0b]">
            <div className="aspect-[4/4] overflow-hidden border border-[#334155] mb-2.5">
              <AssetImage
                src={GAME_ASSETS.houseArrow}
                alt="Dr. Gregory House holding Stand Arrow"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <span className="font-display text-lg font-bold uppercase tracking-wider text-[#f8f6f0]">
              Dr. House
            </span>
            <span className="font-mono text-[11px] uppercase text-[#e11d48]">
              Overdrive Meter: {hudScore.overdriveCharge}%
            </span>
            <div className="w-full h-2 bg-[#0b0d14] border border-[#334155] mt-1.5 overflow-hidden">
              <div
                className="h-full bg-[#e11d48] transition-[width] duration-150"
                style={{ width: `${hudScore.overdriveCharge}%` }}
              />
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
