import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Flag,
  Frame,
  Grid3x3,
  ImagePlus,
  Lock,
  RotateCcw,
  SkipForward,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { unlockAchievement } from '../game/achievements';
import { AlbumPhoto, createAlbumPhotoRecord } from '../game/albumStorage';
import {
  playCameraShutterSfx,
  playGtaVoiceClip,
  playGtaVoiceClipById,
  playGyroSteelBallThrowSfx,
  playKartAk47ShotSfx,
  playKartBoostSfx,
  playKartCountdownBeep,
  playKartDriftTierSfx,
  playKartHopSfx,
  playKartItemSfx,
  playKartLapSfx,
  playKartMolotovExplodeSfx,
  playKartMolotovThrowSfx,
  playKartRampJumpSfx,
  playKartShellHitSfx,
  playKartThrowSfx,
  playKartWallBumpSfx,
  playLevelUp,
  playSonicVoiceClip,
  playSonicVoiceClipById,
  playTailsPowerThrowSfx,
  playTuskNailShotSfx,
  playUiTick,
  preloadGtaKartVoices,
  preloadSonicKartVoices,
  startKartAudioEngine,
  stopGtaKartVoices,
  stopKartAudioEngine,
  stopSonicKartVoices,
  updateGtaVoiceSpatialGain,
  updateKartAudioEngine,
  updateSonicVoiceSpatialGain,
} from '../game/audio';
import {
  computeGtaVoiceProximity,
  createGtaVoiceDirectorState,
  requestGtaVoiceCue,
} from '../game/gtaVoiceEngine';
import {
  computeSonicVoiceProximity,
  createSonicVoiceDirectorState,
  requestSonicVoiceCue,
} from '../game/sonicVoiceEngine';
import { getStandDefinition } from '../game/combatEngine';
import {
  composeKartSnapshotDataUrl,
  computePhotoCameraPlacement,
  getKartPhotoFilter,
  KART_PHOTO_ANGLES,
  KART_PHOTO_FILTERS,
  KART_PHOTO_FRAMES,
  KartPhotoAngleId,
  KartPhotoFilterId,
  KartPhotoFrameId,
} from '../game/kartPhotoMode';
import {
  createInitialKartRaceState,
  formatKartOrdinal,
  getKartDriverDisplayName,
  getKartItemLabel,
  getKartStandings,
  getKartTrackDefinition,
  getKartTrackSamples,
  KartDriverId,
  KartInputState,
  KartItemId,
  KartRaceState,
  KartTrackId,
  normalizeAngle,
  sampleTrackAt,
  stepKartRace,
} from '../game/kartRaceEngine';
import {
  buildKartWorld,
  createAlpineSkyTexture,
  createGreenHillSkyTexture,
  disposeSceneResources,
  KartWorldHandles,
} from '../game/kartScene3d';
import { RetroCharacterId } from '../game/retroCharacters';
import { StandId } from '../game/types';

interface BowserKartRace3DProps {
  standId: StandId;
  hasSteelBall: boolean;
  isBlocked: boolean;
  isArcadeMode?: boolean;
  unlockedRetroChars?: RetroCharacterId[];
  isJohnnyUnlocked?: boolean;
  onApplyReward: (reward: { charm?: number; guts?: number }) => void;
  onSavePhotoToAlbum?: (photo: AlbumPhoto) => void;
  onComplete: () => void;
}

interface RacerHudEntry {
  id: string;
  driverId: KartDriverId;
  s: number;
  isPlayer: boolean;
}

interface KartHudSnapshot {
  stage: 'briefing' | 'countdown' | 'racing' | 'finished';
  countdownNum: number;
  position: number;
  totalRacers: number;
  lap: number;
  totalLaps: number;
  speedKmh: number;
  elapsedSec: number;
  heldItem: KartItemId | null;
  driftTier: 0 | 1 | 2 | 3;
  boosting: boolean;
  racersProgress: RacerHudEntry[];
  standings: RacerHudEntry[];
  miniTurbos: number;
  hitsOnBowser: number;
  bannerText: string | null;
  winner: 'player' | 'bowser' | null;
  winnerDriverId: KartDriverId | null;
}

function computeMinimapBounds(trackId: KartTrackId) {
  const { samples } = getKartTrackSamples(trackId);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const pt of samples) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.z < minZ) minZ = pt.z;
    if (pt.z > maxZ) maxZ = pt.z;
  }
  const pad = 16;
  const w = maxX - minX || 1;
  const h = maxZ - minZ || 1;
  const mapX = (x: number) => pad + ((x - minX) / w) * (120 - pad * 2);
  const mapY = (z: number) => pad + ((z - minZ) / h) * (120 - pad * 2);
  const pathD =
    samples
      .filter((_, i) => i % 4 === 0)
      .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mapX(pt.x).toFixed(1)},${mapY(pt.z).toFixed(1)}`)
      .join(' ') + ' Z';
  return { mapX, mapY, pathD };
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _targetPos = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();
const _camUp = new THREE.Vector3(0, 1, 0);
const _targetUp = new THREE.Vector3(0, 1, 0);
const _camFwd = new THREE.Vector3(0, 0, 1);

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function BowserKartRace3D({
  standId,
  hasSteelBall,
  isBlocked,
  isArcadeMode = false,
  unlockedRetroChars = [],
  isJohnnyUnlocked = false,
  onApplyReward,
  onSavePhotoToAlbum,
  onComplete,
}: BowserKartRace3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const standDef = getStandDefinition(standId);

  const isCjUnlocked = isArcadeMode && unlockedRetroChars.includes('cj_ps2');
  const isSonicUnlocked = isArcadeMode && unlockedRetroChars.includes('sonic_md');
  const isJohnnyDriverUnlocked = isArcadeMode && isJohnnyUnlocked;
  const [selectedDriver, setSelectedDriver] = useState<
    'julia_house' | 'cj_ps2' | 'sonic_md' | 'johnny_sbr'
  >('julia_house');
  const [selectedTrack, setSelectedTrack] = useState<KartTrackId>(() => {
    if (!isArcadeMode || typeof window === 'undefined') return 'mt_differential';
    const param = new URLSearchParams(window.location.search).get('track');
    return param === 'green_hill' || param === 'green_hill_zone'
      ? 'green_hill_zone'
      : 'mt_differential';
  });

  const activeTrackId: KartTrackId = isArcadeMode ? selectedTrack : 'mt_differential';
  const activeTrackDef = getKartTrackDefinition(activeTrackId);
  const minimapBounds = useMemo(
    () => computeMinimapBounds(activeTrackId),
    [activeTrackId]
  );

  const activePlayerDriver:
    | 'julia_house'
    | 'cj_ps2'
    | 'sonic_md'
    | 'johnny_sbr' =
    !isArcadeMode
      ? 'julia_house'
      : selectedDriver === 'cj_ps2' && isCjUnlocked
      ? 'cj_ps2'
      : selectedDriver === 'sonic_md' && isSonicUnlocked
      ? 'sonic_md'
      : selectedDriver === 'johnny_sbr' && isJohnnyDriverUnlocked
      ? 'johnny_sbr'
      : 'julia_house';
  const extraRivalDrivers: KartDriverId[] = useMemo(() => {
    if (!isArcadeMode) return [];
    const pool: KartDriverId[] = ['julia_house'];
    if (isCjUnlocked) pool.push('cj_ps2');
    if (isSonicUnlocked) pool.push('sonic_md');
    if (isJohnnyDriverUnlocked) pool.push('johnny_sbr');
    return pool.filter((d) => d !== activePlayerDriver);
  }, [
    isArcadeMode,
    isCjUnlocked,
    isSonicUnlocked,
    isJohnnyDriverUnlocked,
    activePlayerDriver,
  ]);

  const [hud, setHud] = useState<KartHudSnapshot>(() => {
    const init = createInitialKartRaceState(hasSteelBall, false, {
      playerDriver: activePlayerDriver,
      extraRivalDrivers,
      trackId: activeTrackId,
    });
    const standings = getKartStandings(init).map((r) => ({
      id: r.id,
      driverId: r.driverId,
      s: r.s,
      isPlayer: r.id === 'player',
    }));
    return {
      stage: 'briefing',
      countdownNum: 3,
      position: standings.findIndex((r) => r.isPlayer) + 1,
      totalRacers: standings.length,
      lap: 1,
      totalLaps: 2,
      speedKmh: 0,
      elapsedSec: 0,
      heldItem: init.player.heldItem,
      driftTier: 0,
      boosting: false,
      racersProgress: standings,
      standings,
      miniTurbos: 0,
      hitsOnBowser: 0,
      bannerText: null,
      winner: null,
      winnerDriverId: null,
    };
  });
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Arcade Photo Mode state
  const [photoModeOpen, setPhotoModeOpen] = useState(false);
  const [photoUiHidden, setPhotoUiHidden] = useState(false);
  const [photoGridVisible, setPhotoGridVisible] = useState(true);
  const [photoFocusId, setPhotoFocusId] = useState<string>('player');
  const [photoAngleId, setPhotoAngleId] = useState<KartPhotoAngleId>('action_rear');
  const [photoFov, setPhotoFov] = useState<number>(52);
  const [photoRollDeg, setPhotoRollDeg] = useState<number>(0);
  const [photoFilterId, setPhotoFilterId] = useState<KartPhotoFilterId>('none');
  const [photoFrameId, setPhotoFrameId] = useState<KartPhotoFrameId>('arcade_gp');
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [photoFlash, setPhotoFlash] = useState(false);
  const [savedToAlbumSuccess, setSavedToAlbumSuccess] = useState(false);

  const raceStartedRef = useRef(false);
  const isBlockedRef = useRef(isBlocked);
  isBlockedRef.current = isBlocked;

  const photoModeOpenRef = useRef(false);
  photoModeOpenRef.current = photoModeOpen;
  const photoFovRef = useRef(photoFov);
  photoFovRef.current = photoFov;
  const photoRollDegRef = useRef(photoRollDeg);
  photoRollDegRef.current = photoRollDeg;
  const photoFilterIdRef = useRef(photoFilterId);
  photoFilterIdRef.current = photoFilterId;
  const photoFrameIdRef = useRef(photoFrameId);
  photoFrameIdRef.current = photoFrameId;
  const photoFocusIdRef = useRef(photoFocusId);
  photoFocusIdRef.current = photoFocusId;
  const photoStepDtRef = useRef(0);

  const focusPhotoTargetRef = useRef<
    ((targetId: string, angleId: KartPhotoAngleId) => void) | null
  >(null);
  const capturePhotoSnapshotRef = useRef<(() => string | null) | null>(null);

  const raceStateRef = useRef<KartRaceState>(
    createInitialKartRaceState(hasSteelBall, false, {
      playerDriver: activePlayerDriver,
      extraRivalDrivers,
      trackId: activeTrackId,
    })
  );
  const inputRef = useRef<KartInputState>({
    accelerate: false,
    brake: false,
    left: false,
    right: false,
    drift: false,
    useItem: false,
  });
  const useItemLatchRef = useRef(false);
  const koopaAnimTimerRef = useRef(0);
  const gtaVoiceDirRef = useRef(createGtaVoiceDirectorState(0));
  const sonicVoiceDirRef = useRef(createSonicVoiceDirectorState(0));
  const driftAchUnlockedRef = useRef(false);
  const winAchUnlockedRef = useRef(false);
  const rewardClaimedRef = useRef(false);

  const hudRef = useRef(hud);
  hudRef.current = hud;

  const openPhotoMode = useCallback(() => {
    if (!isArcadeMode || !raceStartedRef.current || isBlockedRef.current) return;
    playUiTick();
    // Clear active driving key holds when entering freeze-frame
    inputRef.current = {
      accelerate: false,
      brake: false,
      left: false,
      right: false,
      drift: false,
      useItem: false,
    };
    setCapturedPhotoUrl(null);
    setSavedToAlbumSuccess(false);
    setPhotoUiHidden(false);
    setPhotoFocusId('player');
    setPhotoAngleId('action_rear');
    setPhotoFov(52);
    setPhotoRollDeg(0);
    setPhotoModeOpen(true);
    focusPhotoTargetRef.current?.('player', 'action_rear');
  }, [isArcadeMode]);

  const closePhotoMode = useCallback(() => {
    playUiTick();
    setCapturedPhotoUrl(null);
    setPhotoModeOpen(false);
  }, []);

  const takePhotoSnapshot = useCallback(() => {
    const dataUrl = capturePhotoSnapshotRef.current?.();
    if (!dataUrl) return;
    playCameraShutterSfx();
    setPhotoFlash(true);
    window.setTimeout(() => setPhotoFlash(false), 260);
    setSavedToAlbumSuccess(false);
    setCapturedPhotoUrl(dataUrl);
  }, []);

  const handleSaveSnapshotToAlbum = useCallback(() => {
    if (!capturedPhotoUrl || !onSavePhotoToAlbum) return;
    const sim = raceStateRef.current;
    const allRacers = [sim.player, ...sim.rivals];
    const targetRacer =
      allRacers.find((r) => r.id === photoFocusIdRef.current) ?? sim.player;
    const driverName = getKartDriverDisplayName(targetRacer.driverId, hasSteelBall);
    const snap = hudRef.current;
    const record = createAlbumPhotoRecord({
      sourceType: 'game_polaroid',
      imageDataUrl: capturedPhotoUrl,
      title: `${activeTrackDef.name} · ${driverName}`,
      caption: `Arcade Photo Mode · Lap ${snap.lap}/${snap.totalLaps} · ${Math.round(
        Math.max(0, targetRacer.speed) * 2.6
      )} KM/H`,
      dateLabel: 'Arcade Kart GP',
      frameTheme:
        targetRacer.driverId === 'cj_ps2' ||
        targetRacer.driverId === 'sonic_md' ||
        targetRacer.driverId === 'johnny_sbr'
          ? 'sbr_turquoise'
          : 'persona_crimson',
      sticker: 'star',
      favorite: false,
    });
    onSavePhotoToAlbum(record);
    playLevelUp();
    setSavedToAlbumSuccess(true);
  }, [capturedPhotoUrl, onSavePhotoToAlbum, hasSteelBall, activeTrackDef.name]);

  const startRace = useCallback(() => {
    playUiTick();
    setPhotoModeOpen(false);
    setCapturedPhotoUrl(null);
    const skipCd =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('skipcountdown') === '1';
    const fresh = createInitialKartRaceState(hasSteelBall, skipCd, {
      playerDriver: activePlayerDriver,
      extraRivalDrivers,
      trackId: activeTrackId,
    });
    raceStateRef.current = fresh;
    raceStartedRef.current = true;
    koopaAnimTimerRef.current = 0;
    gtaVoiceDirRef.current = createGtaVoiceDirectorState(0);
    sonicVoiceDirRef.current = createSonicVoiceDirectorState(0);
    driftAchUnlockedRef.current = false;
    winAchUnlockedRef.current = false;
    startKartAudioEngine(activeTrackId);
    if (
      activePlayerDriver === 'cj_ps2' ||
      extraRivalDrivers.includes('cj_ps2')
    ) {
      preloadGtaKartVoices(true);
      if (skipCd && activePlayerDriver === 'cj_ps2') {
        playGtaVoiceClipById('smoke_banter_pedal_right');
      }
    }
    if (
      activePlayerDriver === 'sonic_md' ||
      extraRivalDrivers.includes('sonic_md')
    ) {
      preloadSonicKartVoices(true);
      if (skipCd && activePlayerDriver === 'sonic_md') {
        playSonicVoiceClipById('sonic_action_here_we_go');
      }
    }
    playKartCountdownBeep(skipCd);
    const standings = getKartStandings(fresh).map((r) => ({
      id: r.id,
      driverId: r.driverId,
      s: r.s,
      isPlayer: r.id === 'player',
    }));
    setHud((prev) => ({
      ...prev,
      stage: skipCd ? 'racing' : 'countdown',
      countdownNum: skipCd ? 0 : 3,
      position: standings.findIndex((r) => r.isPlayer) + 1,
      totalRacers: standings.length,
      lap: 1,
      speedKmh: 0,
      elapsedSec: 0,
      heldItem: fresh.player.heldItem,
      driftTier: 0,
      boosting: false,
      miniTurbos: 0,
      hitsOnBowser: 0,
      racersProgress: standings,
      standings,
      winner: null,
      winnerDriverId: null,
      bannerText: fresh.bannerText,
    }));
  }, [hasSteelBall, activePlayerDriver, extraRivalDrivers, activeTrackId]);

  const triggerUseItem = useCallback(() => {
    if (!raceStartedRef.current || isBlockedRef.current || photoModeOpenRef.current) return;
    useItemLatchRef.current = true;
  }, []);

  // Capture-phase Escape handler so exiting Photo Mode never triggers global Pause
  useEffect(() => {
    if (!photoModeOpen) return;
    const onCaptureEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (capturedPhotoUrl) {
          setCapturedPhotoUrl(null);
        } else {
          closePhotoMode();
        }
      }
    };
    window.addEventListener('keydown', onCaptureEscape, true);
    return () => window.removeEventListener('keydown', onCaptureEscape, true);
  }, [photoModeOpen, capturedPhotoUrl, closePhotoMode]);

  // Keyboard Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlockedRef.current) return;
      const k = e.key.toLowerCase();

      if (isArcadeMode && raceStartedRef.current && k === 'c') {
        e.preventDefault();
        if (photoModeOpenRef.current) {
          closePhotoMode();
        } else {
          openPhotoMode();
        }
        return;
      }

      if (photoModeOpenRef.current) {
        if (k === 'h') {
          e.preventDefault();
          setPhotoUiHidden((prev) => !prev);
        } else if (e.key === ' ' && !(e.target instanceof HTMLInputElement)) {
          e.preventDefault();
          takePhotoSnapshot();
        }
        return;
      }

      if (!raceStartedRef.current && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startRace();
        return;
      }

      if (k === 'h') {
        e.preventDefault();
        setDockCollapsed((prev) => !prev);
        return;
      }

      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        inputRef.current.accelerate = true;
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        inputRef.current.brake = true;
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        inputRef.current.left = true;
      } else if (k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        inputRef.current.right = true;
      } else if (e.key === 'Shift' || e.key === ' ') {
        e.preventDefault();
        inputRef.current.drift = true;
      } else if (k === 'e' || k === 'f' || e.key === 'Enter') {
        e.preventDefault();
        useItemLatchRef.current = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') inputRef.current.accelerate = false;
      else if (k === 's' || e.key === 'ArrowDown') inputRef.current.brake = false;
      else if (k === 'a' || e.key === 'ArrowLeft') inputRef.current.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') inputRef.current.right = false;
      else if (e.key === 'Shift' || e.key === ' ') inputRef.current.drift = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startRace, isArcadeMode, openPhotoMode, closePhotoMode, takePhotoSnapshot]);

  // Pre-fetch voice packs during briefing so they decode instantly when racing starts
  useEffect(() => {
    if (isCjUnlocked) {
      preloadGtaKartVoices();
    }
    if (isSonicUnlocked) {
      preloadSonicKartVoices();
    }
  }, [isCjUnlocked, isSonicUnlocked]);

  // Isolated Three.js WebGL Setup & Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const isGreenHill = activeTrackId === 'green_hill_zone';
    const scene = new THREE.Scene();
    scene.background = isGreenHill
      ? createGreenHillSkyTexture()
      : createAlpineSkyTexture();
    scene.fog = isGreenHill
      ? new THREE.FogExp2(0x7dd3fc, 0.00175)
      : new THREE.FogExp2(0x1e293b, 0.0023);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.2,
      650
    );

    // Track-specific hemisphere fill, sunlight, and rim lighting
    const hemi = isGreenHill
      ? new THREE.HemisphereLight(0xe0f2fe, 0x15803d, 1.15)
      : new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 1.05);
    scene.add(hemi);

    const keySun = new THREE.DirectionalLight(
      isGreenHill ? 0xfffbeb : 0xffedd5,
      isGreenHill ? 2.65 : 2.45
    );
    keySun.position.set(110, 95, 55);
    if (!isSoftwareGl) {
      keySun.castShadow = true;
      keySun.shadow.mapSize.width = 1024;
      keySun.shadow.mapSize.height = 1024;
      keySun.shadow.camera.near = 10;
      keySun.shadow.camera.far = 340;
      keySun.shadow.camera.left = -145;
      keySun.shadow.camera.right = 145;
      keySun.shadow.camera.top = 145;
      keySun.shadow.camera.bottom = -145;
      keySun.shadow.bias = -0.0005;
      keySun.shadow.normalBias = 0.02;
    }
    scene.add(keySun);

    const rimLight = new THREE.DirectionalLight(
      isGreenHill ? 0x38bdf8 : 0xf472b6,
      isGreenHill ? 0.7 : 0.8
    );
    rimLight.position.set(-85, 50, -90);
    scene.add(rimLight);

    // Sync preview grid when switching drivers or circuit in Arcade Briefing
    if (!raceStartedRef.current) {
      raceStateRef.current = createInitialKartRaceState(hasSteelBall, false, {
        playerDriver: activePlayerDriver,
        extraRivalDrivers,
        trackId: activeTrackId,
      });
    }

    const maxAniso = isSoftwareGl
      ? 1
      : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const world: KartWorldHandles = buildKartWorld(
      scene,
      maxAniso,
      standDef.accentColor,
      hasSteelBall,
      raceStateRef.current.itemBoxes,
      raceStateRef.current.boostPads,
      {
        playerDriver: activePlayerDriver,
        extraRivalDrivers,
        trackId: activeTrackId,
      }
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Seed initial camera cleanly behind player facing rivals
    const initPt = sampleTrackAt(0.0, activeTrackId);
    _camUp.set(initPt.ux, initPt.uy, initPt.uz).normalize();
    camera.up.copy(_camUp);
    _camGoal.set(
      initPt.x - initPt.tx * 11,
      initPt.y + 5.2,
      initPt.z - initPt.tz * 11
    );
    camera.position.copy(_camGoal);
    _camLookCurrent.set(
      initPt.x + initPt.tx * 12,
      initPt.y + 1.6,
      initPt.z + initPt.tz * 12
    );
    camera.lookAt(_camLookCurrent);

    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enabled = false;
    orbitControls.enableDamping = !isSoftwareGl;
    orbitControls.dampingFactor = 0.08;
    orbitControls.enablePan = true;
    orbitControls.minDistance = 2.5;
    orbitControls.maxDistance = 42;
    orbitControls.minPolarAngle = 0.08;
    orbitControls.maxPolarAngle = Math.PI * 0.49;

    focusPhotoTargetRef.current = (targetId: string, angleId: KartPhotoAngleId) => {
      const sim = raceStateRef.current;
      const allRacers = [sim.player, ...sim.rivals];
      const targetRacer = allRacers.find((r) => r.id === targetId) ?? sim.player;
      const pt = sampleTrackAt(targetRacer.s, activeTrackId);
      camera.up.set(0, 1, 0);
      orbitControls.maxPolarAngle = pt.isLoop ? Math.PI * 0.92 : Math.PI * 0.49;
      const placement = computePhotoCameraPlacement(
        targetRacer,
        angleId,
        activeTrackId
      );
      camera.position.set(...placement.position);
      orbitControls.target.set(...placement.target);
      orbitControls.update();
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let frameId = 0;
    let lastNow = performance.now();
    let hudSyncAccum = 0;
    let visualTimeSec = 0;
    let camRelYaw = 0;

    capturePhotoSnapshotRef.current = () => {
      const sim = raceStateRef.current;
      const allRacers = [sim.player, ...sim.rivals];
      const targetRacer =
        allRacers.find((r) => r.id === photoFocusIdRef.current) ?? sim.player;
      const standings = getKartStandings(sim);
      const posIdx = standings.findIndex((r) => r.id === targetRacer.id);

      camera.fov = photoFovRef.current;
      camera.updateProjectionMatrix();
      orbitControls.update();
      if (photoRollDegRef.current !== 0) {
        camera.rotateZ(THREE.MathUtils.degToRad(photoRollDegRef.current));
      }
      renderer.render(scene, camera);

      return composeKartSnapshotDataUrl(renderer.domElement, {
        filterId: photoFilterIdRef.current,
        frameId: photoFrameIdRef.current,
        driverId: targetRacer.driverId,
        hasSteelBall,
        speedKmh: Math.round(Math.max(0, targetRacer.speed) * 2.6),
        position: posIdx >= 0 ? posIdx + 1 : 1,
        totalRacers: standings.length,
        lap: Math.min(sim.totalLaps, Math.floor(targetRacer.s) + 1),
        totalLaps: sim.totalLaps,
        trackId: activeTrackId,
      });
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      const sim = raceStateRef.current;
      const inPhotoMode = photoModeOpenRef.current;
      const stepSlice = inPhotoMode && photoStepDtRef.current > 0 ? photoStepDtRef.current : 0;
      if (stepSlice > 0) {
        photoStepDtRef.current = 0;
      }
      const simActive = raceStartedRef.current && !isBlockedRef.current && (!inPhotoMode || stepSlice > 0);
      const simDt = stepSlice > 0 ? stepSlice : dt;

      if (simActive) {
        const frameInput: KartInputState = stepSlice > 0
          ? {
              accelerate: true,
              brake: false,
              left: inputRef.current.left,
              right: inputRef.current.right,
              drift: inputRef.current.drift,
              useItem: false,
            }
          : {
              ...inputRef.current,
              useItem: useItemLatchRef.current,
            };
        if (stepSlice === 0) {
          useItemLatchRef.current = false;
        }

        stepKartRace(sim, frameInput, simDt, hasSteelBall);

        const cjRacer =
          sim.player.driverId === 'cj_ps2'
            ? sim.player
            : sim.rivals.find((r) => r.driverId === 'cj_ps2') ?? null;
        const gtaProximity = cjRacer
          ? computeGtaVoiceProximity(
              sim.player.x,
              sim.player.z,
              sim.player.yaw,
              cjRacer.x,
              cjRacer.z,
              cjRacer.id === 'player'
            )
          : null;

        // Continuously attenuate active CJ / Big Smoke voice by 3D kart proximity
        if (gtaProximity) {
          updateGtaVoiceSpatialGain(gtaProximity.volume, gtaProximity.pan);
        }

        const sonicRacer =
          sim.player.driverId === 'sonic_md'
            ? sim.player
            : sim.rivals.find((r) => r.driverId === 'sonic_md') ?? null;
        const sonicProximity = sonicRacer
          ? computeSonicVoiceProximity(
              sim.player.x,
              sim.player.z,
              sim.player.yaw,
              sonicRacer.x,
              sonicRacer.z,
              sonicRacer.id === 'player'
            )
          : null;

        // Continuously attenuate active Sonic & Tails voices by 3D kart proximity
        if (sonicProximity) {
          updateSonicVoiceSpatialGain(sonicProximity.volume, sonicProximity.pan);
        }

        // Process discrete events for SFX, GTA Proximity Voices & Achievements
        for (const ev of sim.events) {
          if (ev === 'countdown_tick') playKartCountdownBeep(false);
          else if (ev === 'race_go') playKartCountdownBeep(true);
          else if (ev === 'hop') playKartHopSfx();
          else if (ev === 'drift_tier_1') playKartDriftTierSfx(1);
          else if (ev === 'drift_tier_2') playKartDriftTierSfx(2);
          else if (ev === 'drift_tier_3') playKartDriftTierSfx(3);
          else if (ev === 'boost' || ev === 'drift_turbo') playKartBoostSfx();
          else if (ev === 'ramp_jump') playKartRampJumpSfx();
          else if (ev === 'item_pickup') playKartItemSfx();
          else if (ev === 'item_throw') playKartThrowSfx();
          else if (ev === 'ak47_fire') playKartAk47ShotSfx();
          else if (ev === 'molotov_throw') playKartMolotovThrowSfx();
          else if (ev === 'molotov_explode') playKartMolotovExplodeSfx();
          else if (ev === 'tails_power_throw') {
            playTailsPowerThrowSfx();
            if (sonicProximity) {
              const dec = requestSonicVoiceCue(
                sonicVoiceDirRef.current,
                'power_ring',
                sim.elapsedTime,
                sonicProximity.audible,
                {
                  preferredClipId: 'tails_power_here_i_come',
                  bypassActionCooldown: true,
                }
              );
              sonicVoiceDirRef.current = dec.director;
              if (dec.clip) {
                playSonicVoiceClip(dec.clip, sonicProximity.volume, sonicProximity.pan);
              }
            }
          } else if (ev === 'gyro_throw') {
            playGyroSteelBallThrowSfx();
          } else if (ev === 'tusk_nail_fire') {
            playTuskNailShotSfx();
          } else if (ev === 'wall_bump') playKartWallBumpSfx();
          else if (ev === 'koopa_throw') {
            koopaAnimTimerRef.current = 0.7;
            playKartThrowSfx();
          } else if (ev === 'hit_player' || ev === 'hit_bowser') playKartShellHitSfx();
          else if (ev === 'lap_complete') playKartLapSfx();
          else if (ev === 'gta_crash_scream' && gtaProximity) {
            const dec = requestGtaVoiceCue(
              gtaVoiceDirRef.current,
              'crash_scream',
              sim.elapsedTime,
              gtaProximity.audible
            );
            gtaVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playGtaVoiceClip(dec.clip, gtaProximity.volume, gtaProximity.pan);
            }
          } else if (ev === 'gta_bump' && gtaProximity) {
            const dec = requestGtaVoiceCue(
              gtaVoiceDirRef.current,
              'bump',
              sim.elapsedTime,
              gtaProximity.audible
            );
            gtaVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playGtaVoiceClip(dec.clip, gtaProximity.volume, gtaProximity.pan);
            }
          } else if (ev === 'gta_action' && gtaProximity) {
            const dec = requestGtaVoiceCue(
              gtaVoiceDirRef.current,
              'action',
              sim.elapsedTime,
              gtaProximity.audible
            );
            gtaVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playGtaVoiceClip(dec.clip, gtaProximity.volume, gtaProximity.pan);
            }
          } else if (ev === 'sonic_crash_scream' && sonicProximity) {
            const dec = requestSonicVoiceCue(
              sonicVoiceDirRef.current,
              'crash_scream',
              sim.elapsedTime,
              sonicProximity.audible
            );
            sonicVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playSonicVoiceClip(dec.clip, sonicProximity.volume, sonicProximity.pan);
            }
          } else if (ev === 'sonic_bump' && sonicProximity) {
            const dec = requestSonicVoiceCue(
              sonicVoiceDirRef.current,
              'bump',
              sim.elapsedTime,
              sonicProximity.audible
            );
            sonicVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playSonicVoiceClip(dec.clip, sonicProximity.volume, sonicProximity.pan);
            }
          } else if (ev === 'sonic_emerald_boost' && sonicProximity) {
            const dec = requestSonicVoiceCue(
              sonicVoiceDirRef.current,
              'action',
              sim.elapsedTime,
              sonicProximity.audible,
              {
                preferredClipId: 'sonic_action_supersonic_speed',
                bypassActionCooldown: true,
              }
            );
            sonicVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playSonicVoiceClip(dec.clip, sonicProximity.volume, sonicProximity.pan);
            }
          } else if (ev === 'sonic_power_hit' && sonicProximity) {
            const dec = requestSonicVoiceCue(
              sonicVoiceDirRef.current,
              'power_ring',
              sim.elapsedTime,
              sonicProximity.audible,
              {
                preferredClipId: 'tails_power_all_right',
                bypassActionCooldown: true,
              }
            );
            sonicVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playSonicVoiceClip(dec.clip, sonicProximity.volume, sonicProximity.pan);
            }
          } else if (ev === 'sonic_action' && sonicProximity) {
            const dec = requestSonicVoiceCue(
              sonicVoiceDirRef.current,
              'action',
              sim.elapsedTime,
              sonicProximity.audible,
              {
                preferredClipId:
                  sim.elapsedTime < 0.8 ? 'sonic_action_here_we_go' : undefined,
              }
            );
            sonicVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playSonicVoiceClip(dec.clip, sonicProximity.volume, sonicProximity.pan);
            }
          } else if (ev === 'finish_win') {
            stopKartAudioEngine();
            playLevelUp();
            if (!winAchUnlockedRef.current) {
              winAchUnlockedRef.current = true;
              unlockAchievement('kart_grand_prix');
            }
          } else if (ev === 'sonic_win' && sonicProximity) {
            const dec = requestSonicVoiceCue(
              sonicVoiceDirRef.current,
              'win',
              sim.elapsedTime,
              sonicProximity.audible,
              { preferredClipId: 'sonic_win_i_win', bypassActionCooldown: true }
            );
            sonicVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playSonicVoiceClip(dec.clip, sonicProximity.volume, sonicProximity.pan);
            }
          } else if (ev === 'finish_lose') {
            stopKartAudioEngine();
            playKartShellHitSfx();
          }
        }

        // Occasional ambient passing/cruising line (heavy cooldown, proximity-gated)
        if (
          cjRacer &&
          gtaProximity &&
          gtaProximity.audible &&
          sim.phase === 'racing' &&
          cjRacer.speed > 28 &&
          sim.elapsedTime >= gtaVoiceDirRef.current.nextAmbientBanterSec &&
          (cjRacer.id === 'player' || gtaProximity.distance < 34)
        ) {
          const allRacers = [sim.player, ...sim.rivals];
          const nearTraffic = allRacers.some(
            (other) =>
              other.id !== cjRacer.id &&
              Math.hypot(other.x - cjRacer.x, other.z - cjRacer.z) < 22
          );
          if (nearTraffic) {
            const dec = requestGtaVoiceCue(
              gtaVoiceDirRef.current,
              'banter',
              sim.elapsedTime,
              gtaProximity.audible
            );
            gtaVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playGtaVoiceClip(dec.clip, gtaProximity.volume, gtaProximity.pan);
            }
          }
        }

        if (
          sonicRacer &&
          sonicProximity &&
          sonicProximity.audible &&
          sim.phase === 'racing' &&
          sonicRacer.speed > 28 &&
          sim.elapsedTime >= sonicVoiceDirRef.current.nextAmbientBanterSec &&
          (sonicRacer.id === 'player' || sonicProximity.distance < 34)
        ) {
          const allRacers = [sim.player, ...sim.rivals];
          const nearTraffic = allRacers.some(
            (other) =>
              other.id !== sonicRacer.id &&
              Math.hypot(other.x - sonicRacer.x, other.z - sonicRacer.z) < 22
          );
          if (nearTraffic) {
            const dec = requestSonicVoiceCue(
              sonicVoiceDirRef.current,
              'banter',
              sim.elapsedTime,
              sonicProximity.audible
            );
            sonicVoiceDirRef.current = dec.director;
            if (dec.clip) {
              playSonicVoiceClip(dec.clip, sonicProximity.volume, sonicProximity.pan);
            }
          }
        }

        if (sim.miniTurbosLanded >= 3 && !driftAchUnlockedRef.current) {
          driftAchUnlockedRef.current = true;
          unlockAchievement('kart_drift_king');
        }
      } else {
        // Silence live character speech cleanly during pause or Photo Mode freeze-frame
        if (isBlockedRef.current || inPhotoMode) {
          stopGtaKartVoices();
          stopSonicKartVoices();
        }
      }

      if (!inPhotoMode || stepSlice > 0) {
        visualTimeSec += simDt;
        if (koopaAnimTimerRef.current > 0) {
          koopaAnimTimerRef.current = Math.max(0, koopaAnimTimerRef.current - simDt);
        }
      }

      const isBoosting =
        sim.player.boostTimer > 0 || sim.player.starAuraTimer > 0;
      updateKartAudioEngine(
        Math.abs(sim.player.speed) / 56,
        sim.player.drifting,
        sim.player.driftTier,
        isBoosting,
        raceStartedRef.current &&
          sim.phase === 'racing' &&
          !isBlockedRef.current &&
          !inPhotoMode
      );

      const visualDt = inPhotoMode ? stepSlice : dt;
      world.updateVisuals(
        visualTimeSec,
        visualDt,
        sim.player,
        sim.rivals,
        sim.itemBoxes,
        sim.projectiles,
        koopaAnimTimerRef.current,
        sim.phase,
        sim.countdownTimer
      );

      if (inPhotoMode) {
        orbitControls.enabled = true;
        const targetPhotoFov = photoFovRef.current;
        if (Math.abs(camera.fov - targetPhotoFov) > 0.05) {
          camera.fov = targetPhotoFov;
          camera.updateProjectionMatrix();
        }
        orbitControls.update();
        if (photoRollDegRef.current !== 0) {
          camera.rotateZ(THREE.MathUtils.degToRad(photoRollDegRef.current));
        }
      } else {
        orbitControls.enabled = false;
        // Chase Camera following the Kart's TRUE world heading (yaw) + road apex anticipation
        const targetFov = isBoosting ? 74 : sim.player.drifting ? 66 : 62;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
          camera.updateProjectionMatrix();
        }

        if (!raceStartedRef.current) {
          const pPt = sampleTrackAt(sim.player.s, activeTrackId);
          const orbitYaw = Math.sin(visualTimeSec * 0.55) * 0.42;
          const cosY = Math.cos(orbitYaw);
          const sinY = Math.sin(orbitYaw);
          _camFwd
            .set(
              pPt.tx * cosY - pPt.rx * sinY,
              pPt.ty * cosY - pPt.ry * sinY,
              pPt.tz * cosY - pPt.rz * sinY
            )
            .normalize();
          _targetUp.set(pPt.ux, pPt.uy, pPt.uz).normalize();
          const latOffset = sim.player.lateral + 0.5;
          _targetPos.set(
            pPt.x + pPt.rx * latOffset,
            pPt.y + pPt.ry * latOffset,
            pPt.z + pPt.rz * latOffset
          );
          _camGoal
            .copy(_targetPos)
            .addScaledVector(_camFwd, -9.4)
            .addScaledVector(_targetUp, 3.8);
          _lookGoal
            .set(pPt.x + pPt.tx * 11, pPt.y + pPt.ty * 11, pPt.z + pPt.tz * 11)
            .addScaledVector(_targetUp, 1.8);
        } else {
          const pPt = sampleTrackAt(sim.player.s, activeTrackId);
          const roadYaw = Math.atan2(pPt.tx, pPt.tz);
          const playerRelYaw = pPt.isLoop
            ? sim.player.loopRelYaw
            : normalizeAngle(sim.player.yaw - roadYaw);
          const desiredRelYaw = playerRelYaw * 0.75;
          const relDiff = normalizeAngle(desiredRelYaw - camRelYaw);
          camRelYaw = normalizeAngle(camRelYaw + relDiff * (1 - Math.exp(-7.5 * dt)));

          const cosR = Math.cos(camRelYaw);
          const sinR = Math.sin(camRelYaw);
          _camFwd
            .set(
              pPt.tx * cosR - pPt.rx * sinR,
              pPt.ty * cosR - pPt.ry * sinR,
              pPt.tz * cosR - pPt.rz * sinR
            )
            .normalize();
          _targetUp.set(pPt.ux, pPt.uy, pPt.uz).normalize();

          const hop = sim.player.hopY * 0.45;
          if (pPt.isLoop) {
            _targetPos.set(
              pPt.x + pPt.rx * sim.player.lateral + pPt.ux * hop,
              pPt.y + pPt.ry * sim.player.lateral + pPt.uy * hop,
              pPt.z + pPt.rz * sim.player.lateral + pPt.uz * hop
            );
          } else {
            _targetPos.set(sim.player.x, pPt.y + hop, sim.player.z);
          }

          const boostPullback = isBoosting ? 1.1 : 0;
          const camBack = pPt.isLoop ? 8.2 + boostPullback : 7.4 + boostPullback;
          const camUpDist = pPt.isLoop ? 3.55 : 3.45;
          const lookAheadDist = pPt.isLoop ? 11.5 : 10.5;
          _camGoal
            .copy(_targetPos)
            .addScaledVector(_camFwd, -camBack)
            .addScaledVector(_targetUp, camUpDist);
          _lookGoal
            .copy(_targetPos)
            .addScaledVector(_camFwd, lookAheadDist)
            .addScaledVector(_targetUp, 1.35);
        }

        const dampFactor = 1 - Math.exp(-9.5 * dt);
        if (_camUp.dot(_targetUp) < -0.95) {
          _camUp.copy(_targetUp);
        } else {
          _camUp.lerp(_targetUp, 1 - Math.exp(-10.5 * dt)).normalize();
        }
        camera.up.copy(_camUp);
        camera.position.lerp(_camGoal, dampFactor);
        _camLookCurrent.lerp(_lookGoal, dampFactor);
        camera.lookAt(_camLookCurrent);
      }

      renderer.render(scene, camera);

      // Throttle React HUD updates (~12Hz) so React never stalls 3D rendering
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.08 || sim.events.length > 0 || stepSlice > 0) {
        hudSyncAccum = 0;
        const nextStage: KartHudSnapshot['stage'] = !raceStartedRef.current
          ? 'briefing'
          : sim.phase;
        const standings = getKartStandings(sim).map((r) => ({
          id: r.id,
          driverId: r.driverId,
          s: r.s,
          isPlayer: r.id === 'player',
        }));
        const playerPos = standings.findIndex((r) => r.isPlayer) + 1;
        setHud({
          stage: nextStage,
          countdownNum: Math.max(1, Math.ceil(sim.countdownTimer)),
          position: playerPos,
          totalRacers: standings.length,
          lap: Math.min(sim.totalLaps, Math.floor(sim.player.s) + 1),
          totalLaps: sim.totalLaps,
          speedKmh: Math.round(Math.max(0, sim.player.speed) * 2.6),
          elapsedSec: sim.elapsedTime,
          heldItem: sim.player.heldItem,
          driftTier: sim.player.driftTier,
          boosting: isBoosting,
          racersProgress: standings,
          standings,
          miniTurbos: sim.miniTurbosLanded,
          hitsOnBowser: sim.shellsHitRival,
          bannerText: sim.bannerText,
          winner: sim.winner,
          winnerDriverId: sim.winnerDriverId,
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      stopKartAudioEngine();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      orbitControls.dispose();
      focusPhotoTargetRef.current = null;
      capturePhotoSnapshotRef.current = null;
      world.heroKart.disposeAsync?.();
      world.extraRivalKarts.forEach((rig) => rig.disposeAsync?.());
      disposeSceneResources(scene);
      renderer.dispose();
    };
  }, [
    standDef.accentColor,
    hasSteelBall,
    activePlayerDriver,
    extraRivalDrivers,
    activeTrackId,
  ]);

  const handleFinishContinue = (wonFirst: boolean) => {
    playUiTick();
    if (!rewardClaimedRef.current && !isArcadeMode) {
      rewardClaimedRef.current = true;
      onApplyReward(wonFirst ? { charm: 2, guts: 1 } : { guts: 1 });
    }
    onComplete();
  };

  const holdKey = (key: keyof KartInputState, down: boolean) => {
    inputRef.current[key] = down;
  };

  const activeFilter = getKartPhotoFilter(photoFilterId);

  return (
    <main
      data-testid="bowser-kart-race-3d"
      className="relative h-screen w-full overflow-hidden bg-[#0f172a] text-[#f8f6f0] select-none"
    >
      {/* Isolated WebGL Viewport */}
      <div
        ref={mountRef}
        style={
          photoModeOpen && activeFilter.cssFilter !== 'none'
            ? { filter: activeFilter.cssFilter }
            : undefined
        }
        className="absolute inset-0 z-0"
      />

      {/* Photo Mode Shutter Flash */}
      {photoFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-white/85"
        />
      )}

      {/* Boost Edge Speed Lines */}
      {!photoModeOpen && hud.boosting && hud.stage === 'racing' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 border-[6px] border-[#38bdf8]/45 shadow-[inset_0_0_90px_rgba(56,189,248,0.35)]"
        />
      )}

      {/* Top Telemetry Strip (Hidden during Photo Mode) */}
      {!photoModeOpen && (
      <header className="pointer-events-none fixed top-14 left-0 right-0 z-10 px-4 sm:px-6 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="bg-[#0e1016]/90 border-2 border-[#f59e0b] shadow-[4px_4px_0px_#e11d48] px-4 py-2 flex items-center gap-4 font-mono tabular-nums">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-[#94a3b8]">
                Pos
              </div>
              <div
                data-testid="kart-pos"
                className={`font-display text-3xl font-extrabold leading-none ${
                  hud.position === 1 ? 'text-[#facc15]' : 'text-[#fb7185]'
                }`}
              >
                {formatKartOrdinal(hud.position)}
                <span className="text-sm text-[#94a3b8] ml-1">/{hud.totalRacers}</span>
              </div>
            </div>
            <div className="h-8 w-px bg-[#334155]" />
            <div>
              <div className="text-[10px] uppercase tracking-widest text-[#94a3b8]">
                Lap
              </div>
              <div className="font-display text-2xl font-extrabold leading-none text-[#f8f6f0]">
                {hud.lap}/{hud.totalLaps}
              </div>
            </div>
            <div className="h-8 w-px bg-[#334155]" />
            <div>
              <div className="text-[10px] uppercase tracking-widest text-[#94a3b8]">
                Time
              </div>
              <div className="font-display text-xl font-bold leading-none text-[#38bdf8]">
                {hud.elapsedSec.toFixed(1)}s
              </div>
            </div>
          </div>

          {/* Live Circuit Minimap */}
          {(() => {
            const startPt = sampleTrackAt(0, activeTrackId);
            const sortedForRender = [...hud.racersProgress].sort(
              (a, b) => Number(a.isPlayer) - Number(b.isPlayer)
            );
            return (
              <div className="hidden sm:flex flex-col items-center bg-[#0e1016]/88 border border-[#334155] p-1.5">
                <svg width="88" height="88" viewBox="0 0 120 120">
                  <path
                    d={minimapBounds.pathD}
                    fill="none"
                    stroke={activeTrackId === 'green_hill_zone' ? '#14532d' : '#334155'}
                    strokeWidth="9"
                    strokeLinejoin="round"
                  />
                  <path
                    d={minimapBounds.pathD}
                    fill="none"
                    stroke={activeTrackId === 'green_hill_zone' ? '#4ade80' : '#94a3b8'}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={minimapBounds.mapX(startPt.x)}
                    cy={minimapBounds.mapY(startPt.z)}
                    r="3.5"
                    fill="#f8fafc"
                  />
                  {sortedForRender.map((r) => {
                    const pt = sampleTrackAt(r.s, activeTrackId);
                    const dotColor =
                      r.driverId === 'cj_ps2'
                        ? '#10b981'
                        : r.driverId === 'sonic_md'
                        ? '#3b82f6'
                        : r.driverId === 'johnny_sbr'
                        ? '#38bdf8'
                        : r.driverId === 'bowser_koopa'
                        ? '#22c55e'
                        : '#f43f5e';
                    return (
                      <circle
                        key={r.id}
                        cx={minimapBounds.mapX(pt.x)}
                        cy={minimapBounds.mapY(pt.z)}
                        r={r.isPlayer ? 6.5 : 5.5}
                        fill={dotColor}
                        stroke={r.isPlayer ? '#fde047' : '#0e1016'}
                        strokeWidth={r.isPlayer ? 2.2 : 2}
                      />
                    );
                  })}
                </svg>
              </div>
            );
          })()}
        </div>

        <div className="pointer-events-auto flex items-start gap-2.5">
          <div className="bg-[#0e1016]/90 border border-[#334155] px-3.5 py-2 font-mono tabular-nums text-right">
            <div className="text-[10px] uppercase tracking-widest text-[#94a3b8]">
              Speed · Turbos {hud.miniTurbos}
            </div>
            <div className="font-display text-2xl font-extrabold leading-none text-[#f8f6f0]">
              {hud.speedKmh}{' '}
              <span className="text-xs text-[#94a3b8]">KM/H</span>
            </div>
            {/* 3-Tier Drift Charge Meter */}
            <div className="mt-1.5 flex items-center gap-1 justify-end">
              {[1, 2, 3].map((tier) => (
                <span
                  key={tier}
                  className={`h-1.5 w-6 ${
                    hud.driftTier >= tier
                      ? tier === 3
                        ? 'bg-[#ec4899]'
                        : tier === 2
                        ? 'bg-[#f97316]'
                        : 'bg-[#38bdf8]'
                      : 'bg-[#1e293b]'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            data-testid="kart-use-item-btn"
            onClick={triggerUseItem}
            disabled={!hud.heldItem || hud.stage !== 'racing'}
            className={`px-4 py-2 border-2 font-mono text-left transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default ${
              hud.heldItem
                ? 'bg-[#1e1b2e]/95 border-[#facc15] shadow-[4px_4px_0px_#e11d48] hover:bg-[#2a2542]'
                : 'bg-[#0e1016]/90 border-[#334155]'
            }`}
          >
            <div className="text-[10px] uppercase tracking-widest text-[#facc15]">
              Item Box [E]
            </div>
            <div className="font-display text-lg font-bold uppercase leading-tight text-[#f8f6f0]">
              {getKartItemLabel(hud.heldItem)}
            </div>
          </button>

          {isArcadeMode && hud.stage !== 'briefing' && (
            <button
              type="button"
              data-testid="kart-photo-mode-btn"
              onClick={openPhotoMode}
              className="px-3.5 py-2 bg-[#101c1a]/95 hover:bg-[#162b26] border-2 border-[#10b981] shadow-[4px_4px_0px_#059669] font-mono text-left transition-colors cursor-pointer"
            >
              <div className="text-[10px] uppercase tracking-widest text-[#34d399] inline-flex items-center gap-1">
                <Camera className="w-3 h-3" />
                <span>Photo [C]</span>
              </div>
              <div className="font-display text-lg font-bold uppercase leading-tight text-[#f8f6f0]">
                Camera
              </div>
            </button>
          )}
        </div>
      </header>
      )}

      {/* Mid-Top Dynamic Race Banner / Countdown */}
      {!photoModeOpen && hud.stage === 'countdown' && (
        <div className="pointer-events-none fixed inset-x-0 top-32 z-10 flex justify-center">
          <div className="bg-[#0e1016]/95 border-2 border-[#facc15] px-8 py-3 shadow-[6px_6px_0px_#e11d48]">
            <span className="font-display text-6xl font-extrabold text-[#facc15] tabular-nums">
              {hud.countdownNum}
            </span>
          </div>
        </div>
      )}

      {!photoModeOpen && hud.bannerText && hud.stage === 'racing' && (
        <div className="pointer-events-none fixed inset-x-0 top-32 z-10 flex justify-center px-4">
          <div className="bg-[#0e1016]/92 border-2 border-[#e11d48] px-5 py-1.5 font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider text-[#fde047]">
            {hud.bannerText}
          </div>
        </div>
      )}

      {/* Pre-Race Briefing / Arcade Driver Garage Overlay */}
      {hud.stage === 'briefing' && (
        <div className="fixed inset-0 z-20 bg-[#07080d]/70 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className={`w-full ${
              isArcadeMode ? 'max-w-3xl' : 'max-w-xl'
            } bg-[#131722]/96 border-2 border-[#f59e0b] shadow-[8px_8px_0px_#e11d48] p-6 sm:p-8 my-auto`}
          >
            <p className="font-mono text-xs uppercase tracking-widest text-[#38bdf8] mb-1">
              {isArcadeMode
                ? `3D ${activeTrackDef.name} Arcade · ${2 + extraRivalDrivers.length} Racers`
                : '3D Mt. Differential Grand Prix · 2 Karts Only'}
            </p>
            <h1 className="font-display text-4xl font-extrabold uppercase tracking-wide text-[#f8f6f0] mb-3">
              {isArcadeMode
                ? 'Arcade Kart Grand Prix!'
                : 'Dr. Bowser’s Ambulance Escape!'}
            </h1>

            {isArcadeMode ? (
              <>
                {/* Arcade-only Circuit Selector */}
                <div className="mb-4">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-[#94a3b8] mb-2">
                    Select Circuit (Arcade Exclusive)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                    <button
                      type="button"
                      data-testid="kart-track-mt_differential"
                      onClick={() => {
                        playUiTick();
                        setSelectedTrack('mt_differential');
                      }}
                      className={`p-2.5 text-left border-2 transition-colors cursor-pointer ${
                        activeTrackId === 'mt_differential'
                          ? 'bg-[#1c1a2e] border-[#facc15] shadow-[4px_4px_0px_#e11d48]'
                          : 'bg-[#0d1018] border-[#334155] hover:border-[#94a3b8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[#f8f6f0] font-bold uppercase">
                          Mt. Differential GP
                        </span>
                        {activeTrackId === 'mt_differential' && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-[#facc15] text-[#0e1016] font-bold">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        Snowy Alpine Highway · Cyber Speed Tunnel &amp; Sky-Bridge
                      </div>
                    </button>

                    <button
                      type="button"
                      data-testid="kart-track-green_hill_zone"
                      onClick={() => {
                        playUiTick();
                        setSelectedTrack('green_hill_zone');
                      }}
                      className={`p-2.5 text-left border-2 transition-colors cursor-pointer ${
                        activeTrackId === 'green_hill_zone'
                          ? 'bg-[#0b2919] border-[#facc15] shadow-[4px_4px_0px_#22c55e]'
                          : 'bg-[#0d1018] border-[#334155] hover:border-[#22c55e]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[#4ade80] font-bold uppercase">
                          Green Hill Zone GP
                        </span>
                        {activeTrackId === 'green_hill_zone' && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-[#facc15] text-[#0e1016] font-bold">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#a7f3d0]">
                        Extended Emerald Coast · Dual 360° Loops &amp; Spring Jumps
                      </div>
                    </button>
                  </div>
                </div>

                <p className="text-sm text-[#e2e8f0] leading-relaxed mb-4">
                  Pick your racer for <strong className="text-[#fde047]">{activeTrackDef.name}</strong>!{' '}
                  <strong className="text-[#fb7185]">Julia &amp; {hasSteelBall ? 'Johnny-House' : 'House'}</strong>,{' '}
                  <strong className="text-[#4ade80]">CJ &amp; Big Smoke</strong>,{' '}
                  <strong className="text-[#60a5fa]">Sonic &amp; Tails</strong>, or{' '}
                  <strong className="text-[#38bdf8]">Johnny &amp; Gyro</strong> (wheelchair sprint)!
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-xs font-mono">
                  <button
                    type="button"
                    data-testid="kart-select-julia_house"
                    onClick={() => {
                      playUiTick();
                      setSelectedDriver('julia_house');
                    }}
                    className={`p-3 text-left border-2 transition-colors cursor-pointer ${
                      activePlayerDriver === 'julia_house'
                        ? 'bg-[#2a1220] border-[#facc15] shadow-[4px_4px_0px_#e11d48]'
                        : 'bg-[#0d1018] border-[#334155] hover:border-[#fb7185]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[#fb7185] font-bold uppercase">
                        Julia &amp; {hasSteelBall ? 'Johnny-House' : 'House'}
                      </span>
                      {activePlayerDriver === 'julia_house' && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-[#facc15] text-[#0e1016] font-bold">
                          SELECTED
                        </span>
                      )}
                    </div>
                    <div className="text-[#cbd5e1] leading-snug">
                      House M.D. ? Blocks: Vicodin Turbo, Homing Capsule, Lupus Trap &amp; Golden Spin. Stand Wing: {standDef.name}.
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="kart-select-cj_ps2"
                    disabled={!isCjUnlocked}
                    onClick={() => {
                      if (!isCjUnlocked) return;
                      playUiTick();
                      preloadGtaKartVoices(true);
                      playGtaVoiceClipById('smoke_banter_pedal_right');
                      setSelectedDriver('cj_ps2');
                    }}
                    className={`p-3 text-left border-2 transition-colors ${
                      !isCjUnlocked
                        ? 'bg-[#0b0e14] border-[#334155] opacity-75 cursor-not-allowed'
                        : activePlayerDriver === 'cj_ps2'
                        ? 'bg-[#0d261c] border-[#facc15] shadow-[4px_4px_0px_#10b981] cursor-pointer'
                        : 'bg-[#0d1018] border-[#334155] hover:border-[#10b981] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[#4ade80] font-bold uppercase inline-flex items-center gap-1">
                        {!isCjUnlocked && <Lock className="w-3.5 h-3.5 text-[#94a3b8]" />}
                        <span>CJ &amp; Big Smoke · Lowrider</span>
                      </span>
                      {isCjUnlocked ? (
                        activePlayerDriver === 'cj_ps2' && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-[#facc15] text-[#0e1016] font-bold">
                            SELECTED
                          </span>
                        )
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 bg-[#1e293b] text-[#94a3b8] font-bold">
                          LOCKED
                        </span>
                      )}
                    </div>
                    <div className="text-[#cbd5e1] leading-snug">
                      {isCjUnlocked
                        ? 'GTA SA Exclusive: Big Smoke unleashes AK-47 cover fire or tosses a flaming rear Molotov from ? Blocks while CJ drives!'
                        : 'Unlock by picking up the GTA: San Andreas PS2 DVD in the Hospital Annex.'}
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="kart-select-sonic_md"
                    disabled={!isSonicUnlocked}
                    onClick={() => {
                      if (!isSonicUnlocked) return;
                      playUiTick();
                      preloadSonicKartVoices(true);
                      playSonicVoiceClipById('sonic_action_here_we_go');
                      setSelectedDriver('sonic_md');
                    }}
                    className={`p-3 text-left border-2 transition-colors ${
                      !isSonicUnlocked
                        ? 'bg-[#0b0e14] border-[#334155] opacity-75 cursor-not-allowed'
                        : activePlayerDriver === 'sonic_md'
                        ? 'bg-[#0e1f3a] border-[#facc15] shadow-[4px_4px_0px_#3b82f6] cursor-pointer'
                        : 'bg-[#0d1018] border-[#334155] hover:border-[#3b82f6] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[#60a5fa] font-bold uppercase inline-flex items-center gap-1">
                        {!isSonicUnlocked && <Lock className="w-3.5 h-3.5 text-[#94a3b8]" />}
                        <span>Sonic &amp; Tails · Speed Star</span>
                      </span>
                      {isSonicUnlocked ? (
                        activePlayerDriver === 'sonic_md' && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-[#facc15] text-[#0e1016] font-bold">
                            SELECTED
                          </span>
                        )
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 bg-[#1e293b] text-[#94a3b8] font-bold">
                          LOCKED
                        </span>
                      )}
                    </div>
                    <div className="text-[#cbd5e1] leading-snug">
                      {isSonicUnlocked
                        ? 'SEGA Exclusive: Chaos Emerald turbo-boosts the Speed Star, and Power Ring makes flying Tails blast the nearest rival!'
                        : 'Unlock by collecting the Sonic Mega Drive Cartridge in the Hospital Annex.'}
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="kart-select-johnny_sbr"
                    disabled={!isJohnnyDriverUnlocked}
                    onClick={() => {
                      if (!isJohnnyDriverUnlocked) return;
                      playUiTick();
                      setSelectedDriver('johnny_sbr');
                    }}
                    className={`p-3 text-left border-2 transition-colors ${
                      !isJohnnyDriverUnlocked
                        ? 'bg-[#0b0e14] border-[#334155] opacity-75 cursor-not-allowed'
                        : activePlayerDriver === 'johnny_sbr'
                        ? 'bg-[#0c2334] border-[#facc15] shadow-[4px_4px_0px_#38bdf8] cursor-pointer'
                        : 'bg-[#0d1018] border-[#334155] hover:border-[#38bdf8] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[#38bdf8] font-bold uppercase inline-flex items-center gap-1">
                        {!isJohnnyDriverUnlocked && (
                          <Lock className="w-3.5 h-3.5 text-[#94a3b8]" />
                        )}
                        <span>Johnny &amp; Gyro · Wheelchair</span>
                      </span>
                      {isJohnnyDriverUnlocked ? (
                        activePlayerDriver === 'johnny_sbr' && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-[#facc15] text-[#0e1016] font-bold">
                            SELECTED
                          </span>
                        )
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 bg-[#1e293b] text-[#94a3b8] font-bold">
                          LOCKED
                        </span>
                      )}
                    </div>
                    <div className="text-[#cbd5e1] leading-snug">
                      {isJohnnyDriverUnlocked
                        ? 'Steel Ball Run: Gyro throws Steel Balls and Johnny fires homing Tusk Nail barrages ahead (or behind when in 1st)!'
                        : 'Unlock by clearing the game with the Steel Ball.'}
                    </div>
                  </button>
                </div>

                <div className="mb-5 px-3 py-2 bg-[#0d1018] border border-[#334155] font-mono text-[11px] text-[#cbd5e1] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    GRID: <strong className="text-[#fde047]">{getKartDriverDisplayName(activePlayerDriver, hasSteelBall)}</strong>
                    {' vs '}
                    <strong className="text-[#4ade80]">Dr. Bowser &amp; Koopa</strong>
                    {extraRivalDrivers.map((d) => (
                      <span key={d}>
                        {' + '}
                        <strong className="text-[#38bdf8]">
                          NPC {getKartDriverDisplayName(d, hasSteelBall)}
                        </strong>
                      </span>
                    ))}
                  </span>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-[#e2e8f0] leading-relaxed mb-4">
                  Defeated in the pill bottle, <strong className="text-[#fde047]">Dr. Bowser</strong> and a{' '}
                  <strong className="text-[#4ade80]">Koopa Troopa</strong> jumped into a spiked medical ambulance and floored it down the snowy highway!
                  <strong className="text-[#fb7185]"> Julia</strong> takes the wheel of the Double Kart with{' '}
                  <strong className="text-[#38bdf8]">
                    {hasSteelBall ? 'Johnny-House' : 'Dr. House'}
                  </strong>{' '}
                  riding gunner behind her!
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 text-xs font-mono">
                  <div className="p-3 bg-[#0d1018] border border-[#e11d48]">
                    <div className="text-[#fb7185] font-bold uppercase mb-1">
                      Kart 1 · Julia &amp; {hasSteelBall ? 'Johnny-House' : 'House'}
                    </div>
                    <div className="text-[#cbd5e1]">
                      Stand Wing: {standDef.name}. Hold Shift + Turn to charge Drift Mini-Turbos!
                    </div>
                  </div>
                  <div className="p-3 bg-[#0d1018] border border-[#22c55e]">
                    <div className="text-[#4ade80] font-bold uppercase mb-1">
                      Kart 2 · Dr. Bowser &amp; Koopa Troopa
                    </div>
                    <div className="text-[#cbd5e1]">
                      Koopa rides the rear bumper tossing Green Shells! Dodge or blast them with ? Box items.
                    </div>
                  </div>
                </div>
              </>
            )}

            <button
              type="button"
              data-testid="start-kart-race-btn"
              onClick={startRace}
              className="w-full py-3.5 px-6 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-extrabold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Flag className="w-5 h-5" />
              <span>Start 3D Race!</span>
            </button>
          </div>
        </div>
      )}

      {/* Post-Race Podium Modal (Hidden while snapping finish-line Photo Mode shots) */}
      {hud.stage === 'finished' && !photoModeOpen && (
        <div className="fixed inset-0 z-20 bg-[#07080d]/82 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#131722] border-2 border-[#facc15] shadow-[8px_8px_0px_#e11d48] p-6 sm:p-8 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 bg-[#0d1018] border border-[#f59e0b] font-mono text-xs uppercase tracking-widest text-[#facc15]">
              <Award className="w-4 h-4" />
              <span>Checkered Flag · {activeTrackDef.name}</span>
            </div>

            <h2 className="font-display text-4xl font-extrabold uppercase tracking-wide mb-2">
              {hud.winner === 'player'
                ? activePlayerDriver === 'cj_ps2'
                  ? '1st Place! Grove Street Rules!'
                  : activePlayerDriver === 'sonic_md'
                  ? '1st Place! Supersonic Speed Star!'
                  : activePlayerDriver === 'johnny_sbr'
                  ? '1st Place! Steel Ball Run Victory!'
                  : '1st Place! Ambulance Intercepted!'
                : `${formatKartOrdinal(hud.position).toLowerCase()} Place! ${getKartDriverDisplayName(
                    hud.winnerDriverId ?? 'bowser_koopa',
                    hasSteelBall
                  )} Won!`}
            </h2>

            <p className="text-sm text-[#cbd5e1] mb-4">
              {hud.winner === 'player'
                ? activePlayerDriver === 'cj_ps2'
                  ? `CJ & Big Smoke tore up ${activeTrackDef.shortName} in the green lowrider with AK-47 cover fire and flaming Molotov blasts!`
                  : activePlayerDriver === 'sonic_md'
                  ? 'Sonic tore through every curve with the Chaos Emerald while Tails flew wingman blasting rivals with Power Rings!'
                  : activePlayerDriver === 'johnny_sbr'
                  ? `Gyro Zeppeli and Johnny stormed ${activeTrackDef.shortName} with Steel Balls and Tusk Nail Spin barrages!`
                  : 'Julia & House out-drifted Dr. Bowser’s ambulance and dodged Koopa Troopa’s green shells straight to the finish!'
                : 'The rival kart crossed the checkered banner ahead—want a rematch for 1st place?'}
            </p>

            {hud.standings.length > 2 && (
              <div className="mb-4 flex flex-col gap-1 text-left font-mono text-xs bg-[#0d1018] border border-[#334155] p-2.5">
                {hud.standings.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between px-2 py-1 ${
                      entry.isPlayer ? 'bg-[#1e293b] text-[#fde047] font-bold' : 'text-[#cbd5e1]'
                    }`}
                  >
                    <span>
                      #{idx + 1} · {getKartDriverDisplayName(entry.driverId, hasSteelBall)}
                    </span>
                    <span className="text-[10px] uppercase">
                      {entry.isPlayer ? 'YOU' : 'NPC'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 mb-6 p-3 bg-[#0d1018] border border-[#334155] font-mono text-xs tabular-nums">
              <div>
                <div className="text-[#94a3b8]">Time</div>
                <div className="text-lg font-bold text-[#38bdf8]">
                  {hud.elapsedSec.toFixed(1)}s
                </div>
              </div>
              <div>
                <div className="text-[#94a3b8]">Mini-Turbos</div>
                <div className="text-lg font-bold text-[#facc15]">
                  {hud.miniTurbos}
                </div>
              </div>
              <div>
                <div className="text-[#94a3b8]">Rival Hits</div>
                <div className="text-lg font-bold text-[#fb7185]">
                  {hud.hitsOnBowser}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {hud.winner === 'player' ? (
                <button
                  type="button"
                  data-testid="kart-finish-continue"
                  onClick={() => handleFinishContinue(true)}
                  className="w-full py-3.5 px-5 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-extrabold uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>
                    {isArcadeMode ? 'Return to Arcade' : 'Continue Adventure (+2 Charm, +1 Guts)'}
                  </span>
                </button>
              ) : (
                <>
                <button
                  type="button"
                  data-testid="kart-rematch-btn"
                  onClick={startRace}
                  className="w-full py-3.5 px-5 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-extrabold uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>Rematch (Go for 1st!)</span>
                </button>
                {isArcadeMode && (
                  <button
                    type="button"
                    data-testid="kart-finish-photo-btn"
                    onClick={openPhotoMode}
                    className="w-full py-2.5 px-4 bg-[#101c1a] hover:bg-[#162b26] text-[#34d399] font-display text-lg uppercase tracking-wider border border-[#10b981] cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Open Photo Mode [C]</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="kart-skip-continue"
                  onClick={() => handleFinishContinue(false)}
                  className="w-full py-2.5 px-4 bg-[#1e2433] hover:bg-[#283044] text-[#cbd5e1] font-display text-lg uppercase tracking-wider border border-[#475569] cursor-pointer"
                >
                  {isArcadeMode ? 'Return to Title' : 'Keep Chasing Anyway (+1 Guts)'}
                </button>
              </>
            )}
            {hud.winner === 'player' && isArcadeMode && (
              <button
                type="button"
                data-testid="kart-finish-photo-btn"
                onClick={openPhotoMode}
                className="w-full py-2.5 px-4 bg-[#101c1a] hover:bg-[#162b26] text-[#34d399] font-display text-lg uppercase tracking-wider border border-[#10b981] cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Finish Line Photo Mode [C]</span>
              </button>
            )}
            </div>
          </div>
        </div>
      )}

      {/* Arcade Photo Mode Overlay (Freeze-Frame Orbit + Lens + Snapshot) */}
      {isArcadeMode && photoModeOpen && (
        <div
          data-testid="kart-photo-mode-overlay"
          className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between"
        >
          {/* Optional Rule-of-Thirds Viewfinder Grid */}
          {photoGridVisible && !capturedPhotoUrl && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/15" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/15" />
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/15" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/15" />
              <div className="absolute inset-6 border border-[#10b981]/30" />
            </div>
          )}

          {/* Top Bar */}
          {!photoUiHidden ? (
            <div className="pointer-events-auto mt-14 mx-4 sm:mx-6 flex flex-wrap items-center justify-between gap-2">
              <div className="bg-[#0b0e15]/94 border border-[#10b981] px-4 py-2 flex items-center gap-3">
                <Camera className="w-4 h-4 text-[#34d399]" />
                <span className="font-display text-xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
                  Arcade Photo Mode
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-[#94a3b8]">
                  Drag Orbit · Right-Drag Pan · Scroll Zoom
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="photo-step-frame-btn"
                  onClick={() => {
                    playUiTick();
                    photoStepDtRef.current = 0.045;
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#0b0e15]/94 hover:bg-[#161c2a] border border-[#334155] font-mono text-xs uppercase text-[#e2e8f0] cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5 text-[#facc15]" />
                  <span>+1 Frame</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoGridVisible((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 border font-mono text-xs uppercase cursor-pointer ${
                    photoGridVisible
                      ? 'bg-[#10261f] border-[#10b981] text-[#34d399]'
                      : 'bg-[#0b0e15]/94 border-[#334155] text-[#94a3b8]'
                  }`}
                >
                  <Grid3x3 className="w-3.5 h-3.5" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoUiHidden(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#0b0e15]/94 hover:bg-[#161c2a] border border-[#334155] font-mono text-xs uppercase text-[#e2e8f0] cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide UI [H]</span>
                </button>
                <button
                  type="button"
                  data-testid="photo-mode-exit-btn"
                  onClick={closePhotoMode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#e11d48] hover:bg-[#be123c] border border-[#f8f6f0] font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Resume [C]</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto mt-14 mx-4 sm:mx-6 flex justify-end">
              <button
                type="button"
                onClick={() => setPhotoUiHidden(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0b0e15]/90 border border-[#334155] font-mono text-xs uppercase text-[#cbd5e1] cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Show Photo UI [H]</span>
              </button>
            </div>
          )}

          {/* Bottom Studio Dock */}
          {!photoUiHidden && !capturedPhotoUrl && (
            <div className="pointer-events-auto mx-auto mb-4 w-[min(980px,95vw)] bg-[#0b0e15]/95 border-2 border-[#334155] shadow-[6px_6px_0px_#05070b] p-3.5 space-y-3">
              {/* Row 1: Subject Target + Camera Presets */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] pb-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#94a3b8] mr-1">
                    Focus:
                  </span>
                  {hud.racersProgress.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      data-testid={`photo-focus-${r.id}`}
                      onClick={() => {
                        playUiTick();
                        setPhotoFocusId(r.id);
                        focusPhotoTargetRef.current?.(r.id, photoAngleId);
                      }}
                      className={`px-2.5 py-1 font-mono text-[11px] uppercase border cursor-pointer transition-colors ${
                        photoFocusId === r.id
                          ? 'bg-[#10b981] text-[#080a10] border-[#10b981] font-bold'
                          : 'bg-[#141925] text-[#cbd5e1] border-[#334155] hover:border-[#10b981]'
                      }`}
                    >
                      {getKartDriverDisplayName(r.driverId, hasSteelBall)}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#94a3b8] mr-1">
                    Angle:
                  </span>
                  {KART_PHOTO_ANGLES.map((ang) => (
                    <button
                      key={ang.id}
                      type="button"
                      data-testid={`photo-angle-${ang.id}`}
                      onClick={() => {
                        playUiTick();
                        setPhotoAngleId(ang.id);
                        focusPhotoTargetRef.current?.(photoFocusId, ang.id);
                      }}
                      className={`px-2.5 py-1 font-mono text-[11px] uppercase border cursor-pointer ${
                        photoAngleId === ang.id
                          ? 'bg-[#f59e0b] text-[#080a10] border-[#f59e0b] font-bold'
                          : 'bg-[#141925] text-[#cbd5e1] border-[#334155] hover:border-[#f59e0b]'
                      }`}
                    >
                      {ang.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 2: Lens Sliders, Filters, Frame & Shutter */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                  <label className="flex items-center gap-2 text-[#cbd5e1] tabular-nums">
                    <span className="text-[11px] uppercase text-[#94a3b8]">FOV {photoFov}°</span>
                    <input
                      type="range"
                      min={28}
                      max={95}
                      value={photoFov}
                      onChange={(e) => setPhotoFov(Number(e.target.value))}
                      className="w-24 accent-[#10b981] cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-[#cbd5e1] tabular-nums">
                    <span className="text-[11px] uppercase text-[#94a3b8]">
                      Tilt {photoRollDeg > 0 ? `+${photoRollDeg}` : photoRollDeg}°
                    </span>
                    <input
                      type="range"
                      min={-25}
                      max={25}
                      value={photoRollDeg}
                      onChange={(e) => setPhotoRollDeg(Number(e.target.value))}
                      className="w-24 accent-[#f59e0b] cursor-pointer"
                    />
                  </label>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-1">
                  {KART_PHOTO_FILTERS.map((flt) => (
                    <button
                      key={flt.id}
                      type="button"
                      data-testid={`photo-filter-${flt.id}`}
                      onClick={() => {
                        playUiTick();
                        setPhotoFilterId(flt.id);
                      }}
                      className={`px-2 py-1 font-mono text-[10px] uppercase border cursor-pointer ${
                        photoFilterId === flt.id
                          ? 'bg-[#38bdf8] text-[#080a10] border-[#38bdf8] font-bold'
                          : 'bg-[#141925] text-[#cbd5e1] border-[#334155]'
                      }`}
                    >
                      {flt.label}
                    </button>
                  ))}
                </div>

                {/* Frame + Shutter */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 border border-[#334155] bg-[#141925] px-2 py-1">
                    <Frame className="w-3.5 h-3.5 text-[#facc15]" />
                    <select
                      aria-label="Photo Frame Style"
                      value={photoFrameId}
                      onChange={(e) =>
                        setPhotoFrameId(e.target.value as KartPhotoFrameId)
                      }
                      className="bg-transparent font-mono text-[11px] uppercase text-[#f8f6f0] outline-none cursor-pointer"
                    >
                      {KART_PHOTO_FRAMES.map((fr) => (
                        <option key={fr.id} value={fr.id} className="bg-[#0e1016]">
                          {fr.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    data-testid="photo-shutter-btn"
                    onClick={takePhotoSnapshot}
                    className="inline-flex items-center gap-2 px-5 py-2 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] shadow-[3px_3px_0px_#f59e0b] font-display text-lg font-extrabold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Snap [Space]</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Captured Photo Review Modal */}
          {capturedPhotoUrl && (
            <div className="pointer-events-auto fixed inset-0 z-30 bg-[#05070c]/88 flex items-center justify-center p-4">
              <div className="w-full max-w-2xl bg-[#10131c] border-2 border-[#10b981] shadow-[8px_8px_0px_#059669] p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
                    Snapshot Captured
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCapturedPhotoUrl(null)}
                    className="px-3 py-1 bg-[#1e2433] border border-[#475569] font-mono text-xs uppercase text-[#cbd5e1] cursor-pointer"
                  >
                    Back to Lens
                  </button>
                </div>

                <div className="bg-[#07080d] border border-[#334155] p-2 flex justify-center">
                  <img
                    src={capturedPhotoUrl}
                    alt="Captured 3D Arcade Race Snapshot"
                    data-testid="photo-captured-preview"
                    className="max-h-[58vh] w-auto object-contain"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  <a
                    href={capturedPhotoUrl}
                    download={`${activeTrackId}-${Date.now()}.png`}
                    data-testid="photo-download-btn"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#1e293b] hover:bg-[#293548] border border-[#38bdf8] font-mono text-xs font-bold uppercase text-[#38bdf8]"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PNG</span>
                  </a>

                  {onSavePhotoToAlbum && (
                    <button
                      type="button"
                      data-testid="photo-save-album-btn"
                      disabled={savedToAlbumSuccess}
                      onClick={handleSaveSnapshotToAlbum}
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 border font-mono text-xs font-bold uppercase cursor-pointer ${
                        savedToAlbumSuccess
                          ? 'bg-[#064e3b] border-[#34d399] text-[#6ee7b7] cursor-default'
                          : 'bg-[#10b981] hover:bg-[#059669] border-[#f8f6f0] text-[#080a10]'
                      }`}
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>
                        {savedToAlbumSuccess ? 'Saved to 20th Album!' : 'Save to 20th Album'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      {!photoModeOpen && (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(900px,95vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="px-3.5 py-1 bg-[#0e1016]/95 border border-b-0 border-[#475569] font-mono text-[11px] uppercase tracking-wider text-[#cbd5e1] hover:text-[#facc15] cursor-pointer inline-flex items-center gap-1"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Controls [H]</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls [H]</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full bg-[#0e1016]/95 border-2 border-[#334155] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <button
                type="button"
                onPointerDown={() => holdKey('left', true)}
                onPointerUp={() => holdKey('left', false)}
                onPointerLeave={() => holdKey('left', false)}
                className="px-3 py-2 bg-[#1e293b] active:bg-[#e11d48] border border-[#475569] font-bold cursor-pointer"
              >
                ◀ A
              </button>
              <button
                type="button"
                onPointerDown={() => holdKey('accelerate', true)}
                onPointerUp={() => holdKey('accelerate', false)}
                onPointerLeave={() => holdKey('accelerate', false)}
                className="px-4 py-2 bg-[#16a34a] active:bg-[#15803d] border border-[#f8f6f0] font-bold text-[#0e1016] cursor-pointer"
              >
                GAS [W]
              </button>
              <button
                type="button"
                onPointerDown={() => holdKey('brake', true)}
                onPointerUp={() => holdKey('brake', false)}
                onPointerLeave={() => holdKey('brake', false)}
                className="px-3 py-2 bg-[#1e293b] active:bg-[#e11d48] border border-[#475569] font-bold cursor-pointer"
              >
                BRAKE [S]
              </button>
              <button
                type="button"
                onPointerDown={() => holdKey('right', true)}
                onPointerUp={() => holdKey('right', false)}
                onPointerLeave={() => holdKey('right', false)}
                className="px-3 py-2 bg-[#1e293b] active:bg-[#e11d48] border border-[#475569] font-bold cursor-pointer"
              >
                D ▶
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2 font-mono text-[11px] text-[#94a3b8]">
              <span>WASD / Arrows Drive</span>
              <span>·</span>
              <span>Shift / Space Drift</span>
              <span>·</span>
              <span>E / Enter Item</span>
              {isArcadeMode && (
                <>
                  <span>·</span>
                  <span className="text-[#34d399]">C Photo Mode</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <button
                type="button"
                onPointerDown={() => holdKey('drift', true)}
                onPointerUp={() => holdKey('drift', false)}
                onPointerLeave={() => holdKey('drift', false)}
                className={`px-3.5 py-2 border font-bold cursor-pointer inline-flex items-center gap-1 ${
                  hud.driftTier > 0
                    ? 'bg-[#f59e0b] text-[#0e1016] border-[#f8f6f0]'
                    : 'bg-[#1e293b] text-[#fde047] border-[#f59e0b]/70'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>DRIFT [SHIFT]</span>
              </button>
              <button
                type="button"
                onClick={triggerUseItem}
                disabled={!hud.heldItem}
                className="px-3.5 py-2 bg-[#e11d48] disabled:bg-[#1e293b] disabled:text-[#64748b] border border-[#f8f6f0] font-bold cursor-pointer"
              >
                ITEM [E]
              </button>
            </div>
          </div>
        )}
      </div>
      )}
    </main>
  );
}
