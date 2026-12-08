import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  RefreshCw,
  Sparkles,
  StopCircle,
  Timer,
  Upload,
  X,
} from 'lucide-react';
import {
  CAMERA_TIMER_PRESETS,
  clampCameraTimerSeconds,
  compressRealPhotoFile,
} from '../game/albumStorage';
import { playCorpseCollect, playHeal, playUiTick } from '../game/audio';

interface CameraCapturePanelProps {
  targetPageIndex: number;
  onAddPreviewUrl: (dataUrl: string) => void;
  onPinDirectToAlbum: (dataUrl: string) => void;
}

export function CameraCapturePanel({
  targetPageIndex,
  onAddPreviewUrl,
  onPinDirectToAlbum,
}: CameraCapturePanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [countdownLeft, setCountdownLeft] = useState<number | null>(null);
  const [pendingMode, setPendingMode] = useState<'preview' | 'direct' | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastShotNote, setLastShotNote] = useState<string>('');

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdownLeft(null);
    setPendingMode(null);
  }, []);

  const stopCamera = useCallback(() => {
    clearCountdown();
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, [clearCountdown]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = useCallback(
    async (requestedFacing: 'user' | 'environment') => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraError(
          'Live webcam access is unavailable in this browser. Use "Mobile Camera" below to snap a photo!'
        );
        return;
      }

      stopCamera();
      setIsStarting(true);
      setCameraError(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: requestedFacing,
            width: { ideal: 960 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        setIsCameraActive(true);
        window.requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            void videoRef.current.play().catch(() => {
              // Autoplay may resolve silently when already attached
            });
          }
        });
        playUiTick();
      } catch {
        setCameraError(
          'Camera permission denied or no webcam found. Allow camera access or use "Mobile Camera" below!'
        );
      } finally {
        setIsStarting(false);
      }
    },
    [stopCamera]
  );

  const captureSquarePolaroidFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const side = Math.min(vw, vh);
    const sx = (vw - side) / 2;
    const sy = (vh - side) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.save();
    if (facingMode === 'user') {
      ctx.translate(640, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, side, side, 0, 0, 640, 640);
    ctx.restore();

    return canvas.toDataURL('image/jpeg', 0.88);
  }, [facingMode]);

  const executeCapture = useCallback(
    (mode: 'preview' | 'direct') => {
      const dataUrl = captureSquarePolaroidFrame();
      if (!dataUrl) return;
      if (mode === 'direct') {
        onPinDirectToAlbum(dataUrl);
        playCorpseCollect();
        setLastShotNote(`Snapped & dropped straight onto Page ${targetPageIndex + 1}!`);
      } else {
        onAddPreviewUrl(dataUrl);
        playHeal();
        setLastShotNote('Added snapshot to preview tray — edit caption & pin!');
      }
    },
    [captureSquarePolaroidFrame, onAddPreviewUrl, onPinDirectToAlbum, targetPageIndex]
  );

  const handleSnap = (mode: 'preview' | 'direct') => {
    if (countdownLeft !== null) return;
    const delay = clampCameraTimerSeconds(timerSeconds);
    if (delay <= 0) {
      executeCapture(mode);
      return;
    }

    setPendingMode(mode);
    setCountdownLeft(delay);
    playUiTick();

    let remaining = delay;
    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdownLeft(null);
        setPendingMode(null);
        executeCapture(mode);
      } else {
        setCountdownLeft(remaining);
        playUiTick();
      }
    }, 1000);
  };

  const handleFallbackCapture = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const compressed = await compressRealPhotoFile(file);
    if (compressed) {
      onPinDirectToAlbum(compressed);
      playCorpseCollect();
      setLastShotNote(`Captured & pinned photo to Page ${targetPageIndex + 1}!`);
    }
  };

  return (
    <div
      data-testid="camera-capture-panel"
      className="bg-[#140d11] text-[#f8f6f0] border-2 border-[#f59e0b]/70 p-3.5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-[#fde047]" />
          <span className="font-display text-lg font-bold uppercase tracking-wide text-[#fde047]">
            Take Photo With Camera
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase text-[#cbd5e1]">
          Auto-cropped Polaroid · Drops on P.{targetPageIndex + 1}
        </span>
      </div>

      {/* Customizable Self-Timer Selector */}
      <div
        data-testid="camera-timer-controls"
        className="flex flex-wrap items-center justify-between gap-2 bg-[#1f131a] border border-[#3f293c] px-2.5 py-2"
      >
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#fde047]">
          <Timer className="w-3.5 h-3.5 text-[#f59e0b]" />
          <span>Timer:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CAMERA_TIMER_PRESETS.map((sec) => (
            <button
              key={sec}
              type="button"
              disabled={countdownLeft !== null}
              data-testid={`camera-timer-preset-${sec}`}
              onClick={() => {
                playUiTick();
                setTimerSeconds(sec);
              }}
              className={`px-2 py-0.5 font-mono text-[11px] font-bold uppercase border cursor-pointer disabled:opacity-50 ${
                timerSeconds === sec
                  ? 'bg-[#f59e0b] text-[#11131a] border-white'
                  : 'bg-[#140d11] text-[#cbd5e1] border-[#475569] hover:text-white'
              }`}
            >
              {sec === 0 ? 'Off' : `${sec}s`}
            </button>
          ))}

          <label className="inline-flex items-center gap-1 bg-[#140d11] border border-[#64748b] px-1.5 py-0.5 font-mono text-[11px] text-[#f8f6f0]">
            <span className="text-[10px] text-[#94a3b8]">Custom</span>
            <input
              type="number"
              min={0}
              max={30}
              step={1}
              disabled={countdownLeft !== null}
              data-testid="camera-timer-custom-input"
              aria-label="Custom camera timer seconds"
              value={timerSeconds}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                setTimerSeconds(
                  e.target.value === '' ? 0 : clampCameraTimerSeconds(parsed)
                );
              }}
              className="w-11 bg-transparent text-right font-mono text-[11px] font-bold text-[#fde047] focus:outline-none"
            />
            <span className="text-[10px] text-[#94a3b8]">s</span>
          </label>
        </div>
      </div>

      <input
        ref={fallbackCaptureInputRef}
        type="file"
        accept="image/*"
        capture={facingMode}
        data-testid="camera-native-capture-input"
        onChange={handleFallbackCapture}
        className="hidden"
      />

      {isCameraActive ? (
        <div className="space-y-2.5">
          <div className="relative mx-auto w-full max-w-[260px] bg-[#fcfaf2] p-2 pb-5 border-2 border-[#d6cfc2] shadow-lg">
            <div className="relative aspect-square bg-[#0e1016] overflow-hidden border border-black/20">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                data-testid="camera-live-video"
                className="w-full h-full object-cover"
                style={{
                  transform: facingMode === 'user' ? 'scaleX(-1)' : undefined,
                }}
              />
              <span className="pointer-events-none absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-[#e11d48]/90 text-white font-mono text-[9px] font-bold uppercase">
                LIVE CAM{timerSeconds > 0 ? ` · ${timerSeconds}S` : ''}
              </span>

              {countdownLeft !== null && (
                <div
                  data-testid="camera-countdown-overlay"
                  className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center gap-1"
                >
                  <span className="font-display text-6xl font-black text-[#fde047] drop-shadow-[0_4px_0_#e11d48] tabular-nums animate-pulse">
                    {countdownLeft}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                    {pendingMode === 'direct' ? 'Smile for Page!' : 'Get Ready...'}
                  </span>
                </div>
              )}
            </div>
            <p className="mt-1.5 text-center font-mono text-[10px] font-bold uppercase text-[#475569]">
              Julia · Chapter 20 Polaroid
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {countdownLeft !== null ? (
              <button
                type="button"
                data-testid="camera-timer-cancel-btn"
                onClick={() => {
                  playUiTick();
                  clearCountdown();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#450a0a] hover:bg-[#7f1d1d] text-[#fecdd3] font-mono text-xs font-bold uppercase border border-[#e11d48] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel Timer ({countdownLeft}s)</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="camera-snap-pin-btn"
                  onClick={() => handleSnap('direct')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#e11d48] hover:bg-[#be123c] text-white font-mono text-xs font-bold uppercase border border-white cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>
                    {timerSeconds > 0 ? `${timerSeconds}s ` : ''}Snap &amp; Drop to P.
                    {targetPageIndex + 1}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="camera-snap-preview-btn"
                  onClick={() => handleSnap('preview')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#f59e0b] hover:bg-[#d97706] text-[#11131a] font-mono text-xs font-bold uppercase border border-white cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {timerSeconds > 0 ? `${timerSeconds}s ` : ''}Snap to Tray
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              disabled={countdownLeft !== null}
              data-testid="camera-flip-btn"
              onClick={() => {
                const next = facingMode === 'user' ? 'environment' : 'user';
                setFacingMode(next);
                void startCamera(next);
              }}
              title="Switch front/back camera"
              className="inline-flex items-center gap-1 px-2.5 py-2 bg-[#1f131a] hover:bg-[#2d1c26] disabled:opacity-50 border border-[#64748b] font-mono text-[11px] uppercase text-[#cbd5e1] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Flip</span>
            </button>

            <button
              type="button"
              data-testid="camera-stop-btn"
              onClick={() => {
                playUiTick();
                stopCamera();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 bg-[#1f131a] hover:bg-[#3f1d28] border border-[#e11d48]/70 font-mono text-[11px] uppercase text-[#fda4af] cursor-pointer"
            >
              <StopCircle className="w-3.5 h-3.5" />
              <span>Close Cam</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isStarting}
            data-testid="open-camera-btn"
            onClick={() => void startCamera(facingMode)}
            className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#e11d48] hover:bg-[#be123c] disabled:opacity-50 text-white font-display text-lg font-bold uppercase border border-[#fde047] cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>
              {isStarting
                ? 'Starting Camera...'
                : timerSeconds > 0
                ? `Open Camera (${timerSeconds}s Timer)`
                : 'Open Camera'}
            </span>
          </button>

          <button
            type="button"
            data-testid="camera-native-fallback-btn"
            onClick={() => fallbackCaptureInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#1f131a] hover:bg-[#2d1c26] border border-[#f59e0b]/70 font-mono text-[11px] font-bold uppercase text-[#fde047] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Mobile Camera</span>
          </button>
        </div>
      )}

      {cameraError && (
        <p role="alert" className="font-mono text-[11px] text-[#fda4af] leading-snug">
          {cameraError}
        </p>
      )}
      {lastShotNote && (
        <p role="status" className="font-mono text-[11px] text-[#4ade80] leading-snug">
          {lastShotNote}
        </p>
      )}
    </div>
  );
}
