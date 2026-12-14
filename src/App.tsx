import { useCallback, useEffect, useMemo, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { AchievementToast } from './components/AchievementToast';
import { ArcadeGameId, ArcadeReplayModal } from './components/ArcadeReplayModal';
import { GAME_ASSETS } from './components/AssetImage';
import { BattleArena } from './components/BattleArena';
import { BirthdayAlbumModal } from './components/BirthdayAlbumModal';
import { BirthdayBakeryMinigame } from './components/BirthdayBakeryMinigame';
import { BirthdayFinale } from './components/BirthdayFinale';
import { BowserKartRace3D } from './components/BowserKartRace3D';
import { ClinicAnnexExplore } from './components/ClinicAnnexExplore';
import { DialogueScene } from './components/DialogueScene';
import { DrBowserPuzzle } from './components/DrBowserPuzzle';
import { ElectronicsTycoonModal } from './components/ElectronicsTycoonModal';
import { EndingsModal } from './components/EndingsModal';
import { FicNoteModal } from './components/FicNoteModal';
import { ForemanFighterArena } from './components/ForemanFighterArena';
import { ForemanTrialScene } from './components/ForemanTrialScene';
import { GameHud } from './components/GameHud';
import { GiftWrapOverlay } from './components/GiftWrapOverlay';
import { HorseRaceMinigame } from './components/HorseRaceMinigame';
import { HospitalExplore } from './components/HospitalExplore';
import { HospitalLockerModal } from './components/HospitalLockerModal';
import { IntroLetterOverlay } from './components/IntroLetterOverlay';
import { IntroShowtimeOverlay } from './components/IntroShowtimeOverlay';
import { JoJoMangaCutscene } from './components/JoJoMangaCutscene';
import { OcarinaSpinModal } from './components/OcarinaSpinModal';
import { PianoRhythmBattle } from './components/PianoRhythmBattle';
import { ReInventoryModal, UseSlotOutcome } from './components/ReInventoryModal';
import { StandArrowCutscene } from './components/StandArrowCutscene';
import {
  StandEvolutionKind,
  StandEvolutionOverlay,
} from './components/StandEvolutionOverlay';
import { StandLotteryModal } from './components/StandLotteryModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { TuckerUndertaleBattle } from './components/TuckerUndertaleBattle';
import { TycoonShopModal } from './components/TycoonShopModal';
import { WallBreachStage } from './components/WallBreachStage';
import { WarioWareMedley } from './components/WarioWareMedley';
import {
  addAlbumPageNote,
  addAlbumPageSticker,
  AlbumDoodleStroke,
  AlbumNoteVariant,
  AlbumPageNote,
  AlbumPagesMap,
  AlbumPageSticker,
  AlbumPaperStyle,
  AlbumPhoto,
  AlbumSheetStickerId,
  appendAlbumPageStroke,
  clearAlbumPageStrokes,
  CopiedAlbumPageSnapshot,
  deleteAlbumPageNote,
  deleteAlbumPageSticker,
  loadAlbumPages,
  loadAlbumPhotos,
  pasteAlbumPageSnapshot,
  saveAlbumPages,
  saveAlbumPhotos,
  setAlbumPagePaperStyle,
  sortAlbumPhotos,
  undoAlbumPageStroke,
  updateAlbumPageNote,
  updateAlbumPageSticker,
  updateAlbumPhotoMeta,
} from './game/albumStorage';
import { mergeBuiltinAlbumDefaults } from './game/albumBuiltinDefaults';
import {
  ACHIEVEMENT_EVENT_NAME,
  ACHIEVEMENT_MAP,
  ACHIEVEMENTS,
  AchievementDefinition,
  AchievementId,
  loadUnlockedAchievements,
  resetUnlockedAchievements,
  unlockAchievement,
  UnlockedAchievementMap,
} from './game/achievements';
import {
  getAudioMuted,
  playAchievementSfx,
  playAllOutAttack,
  playHeal,
  playLevelUp,
  playUiTick,
  playWeaknessHit,
  setAudioMuted,
} from './game/audio';
import {
  applyInventoryEffectToBattle,
  applyStatReward,
  createBattleState,
  createInitialStats,
  STANDS,
} from './game/combatEngine';
import {
  ElectronicsTycoonState,
  formatBigCash,
  loadTycoonState,
  saveTycoonState,
} from './game/electronicsTycoonEngine';
import {
  ALL_ENDING_IDS,
  ENDINGS,
  loadUnlockedEndings,
  resolveVictoryEnding,
  saveUnlockedEnding,
} from './game/endings';
import {
  appendFicNoteEntry,
  FicNoteEntry,
  isFicNoteUnlocked,
  loadFicNoteEntries,
  removeFicNoteEntry,
  saveFicNoteEntries,
  updateFicNoteEntryText,
} from './game/ficNote';
import {
  FighterRosterUnlockTier,
  loadFighterRosterUnlock,
  saveFighterRosterUnlock,
} from './game/fighterEngine';
import {
  isJohnnyKartUnlockedState,
  loadJohnnyKartUnlock,
  saveJohnnyKartUnlock,
} from './game/kartRaceEngine';
import {
  saveGiftWrapUnwrapped,
  saveIntroLetterRead,
  shouldResetGiftWrapFromSearch,
  shouldShowGiftWrap,
  shouldShowIntroLetter,
} from './game/giftWrap';
import { getPostHospitalCutsceneStage } from './game/horseRaceEngine';
import { ALL_RHYTHM_TRACK_IDS, RhythmTrackId } from './game/ilVentoDoro';
import {
  isRhythmTrackUnlocked,
  isShopItemPurchased,
  loadTycoonShopState,
  purchaseTycoonShopItem,
  saveTycoonShopState,
  TycoonShopItemId,
  TycoonShopState,
} from './game/tycoonShopEngine';
import {
  createInitialLockerStates,
  HOSPITAL_LOCKER_MAP,
  LockerRuntimeState,
  storeInventoryItemInLocker,
  transferLockerItemToInventory,
  unlockLockerWithKey,
  unlockLockerWithPin,
} from './game/hospitalLockers';
import {
  addInventoryItem,
  combineInventorySlots,
  createInitialInventory,
  moveInventorySlot,
  ReInventoryItem,
  ReItemId,
  useInventorySlot,
} from './game/inventory';
import {
  createHouseExamLines,
  createIntermissionLines,
  createTuckerIntroLines,
  FINALE_INTRO_LINES,
  HOSPITAL_ARRIVAL_LINES,
  PROLOGUE_LINES,
  SEPHIROTH_INTRO_LINES,
} from './game/storyData';
import {
  ALL_RETRO_CHARACTER_IDS,
  loadPersistentArcadeRetroUnlocks,
  RetroCharacterId,
  savePersistentArcadeRetroUnlock,
} from './game/retroCharacters';
import {
  BattleState,
  ChapterStage,
  EndingId,
  GameShellState,
  SocialStats,
  StandId,
} from './game/types';

export default function App() {
  const [shellState, setShellState] = useState<GameShellState>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ||
      params.get('finale') === '1' ||
      params.get('cutscene') === '1' ||
      params.get('race') === '1' ||
      params.get('rhythm') === '1' ||
      params.get('arrow') === '1' ||
      params.get('lottery') === '1' ||
      params.get('trial') === '1' ||
      params.get('fighter') === '1' ||
      params.get('annex') === '1' ||
      params.get('pkmn') === '1' ||
      params.get('drbowser') === '1' ||
      params.get('kart') === '1' ||
      params.get('bowsercutscene') === '1' ||
      params.get('warioware') === '1' ||
      params.get('tucker') === '1' ||
      params.get('tuckerintro') === '1' ||
      params.get('bakery') === '1' ||
      params.get('wall') === 'glass' ||
      params.get('wall') === 'stone'
      ? 'playing'
      : 'title';
  });

  const [isGiftWrapActive, setIsGiftWrapActive] = useState<boolean>(() => {
    const search = window.location.search;
    if (shouldResetGiftWrapFromSearch(search)) {
      saveGiftWrapUnwrapped(false);
    }
    return shouldShowGiftWrap({ search, shellState });
  });

  const [introLetterState, setIntroLetterState] = useState<{
    open: boolean;
    mode: 'intro' | 'replay';
  }>(() => {
    const search = window.location.search;
    if (shouldResetGiftWrapFromSearch(search)) {
      saveIntroLetterRead(false);
    }
    return {
      open: shouldShowIntroLetter({ search, shellState }),
      mode: 'intro',
    };
  });

  const handleGiftUnwrapped = useCallback(() => {
    saveGiftWrapUnwrapped(true);
    setIsGiftWrapActive(false);
  }, []);

  const handleRewrapGift = useCallback(() => {
    saveGiftWrapUnwrapped(false);
    setIsGiftWrapActive(true);
  }, []);

  const handleOpenLetterFromTitle = useCallback(() => {
    setIntroLetterState({ open: true, mode: 'replay' });
  }, []);

  const handleIntroLetterDone = useCallback(() => {
    saveIntroLetterRead(true);
    setIntroLetterState((prev) => ({ ...prev, open: false }));
  }, []);

  const [stage, setStage] = useState<ChapterStage>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('wall') === 'glass') return 'GLASS_BREACH';
    if (params.get('wall') === 'stone') return 'STONE_BREACH';
    if (params.get('finale') === '1') return 'FINALE';
    if (params.get('bakery') === '1') return 'BIRTHDAY_BAKERY';
    if (params.get('tucker') === '1') return 'TUCKER_BATTLE';
    if (params.get('tuckerintro') === '1') return 'TUCKER_INTRO';
    if (params.get('warioware') === '1') return 'WARIOWARE_MEDLEY';
    if (params.get('kart') === '1') return 'BOWSER_KART_CHASE';
    if (params.get('cutscene') === '1') return 'HOSPITAL_EXIT_CUTSCENE';
    if (params.get('race') === '1') return 'HORSE_RACE';
    if (params.get('rhythm') === '1') return 'PIANO_RHYTHM';
    if (params.get('arrow') === '1') return 'ARROW_CUTSCENE';
    if (params.get('lottery') === '1') return 'STAND_LOTTERY';
    if (params.get('fighter') === '1') return 'FOREMAN_FIGHT';
    if (params.get('trial') === '1') return 'FOREMAN_TRIAL';
    if (params.get('drbowser') === '1') return 'DR_BOWSER_PUZZLE';
    if (
      params.get('annex') === '1' ||
      params.get('pkmn') === '1' ||
      params.get('bowsercutscene') === '1'
    )
      return 'CLINIC_ANNEX';
    if (params.get('hospital') === '1') return 'HOSPITAL_EXPLORE';
    return 'PROLOGUE';
  });

  const [finaleSubPhase, setFinaleSubPhase] = useState<'intro' | 'card'>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('finale') === '1' ? 'card' : 'intro';
  });

  const [stats, setStats] = useState<SocialStats>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('finale') === '1') {
      return { charm: 6, guts: 5, knowledge: 5, confidantRank: 10 };
    }
    return createInitialStats();
  });
  const [hasSeenHouse, setHasSeenHouse] = useState(false);
  const [hasShownChapterBanner, setHasShownChapterBanner] = useState(false);
  const [showIntroCurtain, setShowIntroCurtain] = useState(false);
  const [drawnStandId, setDrawnStandId] = useState<StandId | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('stand');
    if (
      s === 'star_platinum' ||
      s === 'magicians_red' ||
      s === 'crazy_diamond' ||
      s === 'sticky_fingers' ||
      s === 'silver_chariot' ||
      s === 'tusk' ||
      s === 'ball_breaker' ||
      s === 'd4c' ||
      s === 'scary_monsters' ||
      s === 'mandom' ||
      s === 'the_world_sbr' ||
      s === 'tusk_act_4' ||
      s === 'd4c_love_train' ||
      s === 'gold_experience' ||
      s === 'gold_experience_requiem'
    ) {
      return s;
    }
    return null;
  });
  const [collectedIds, setCollectedIds] = useState<string[]>(() => {
    const params = new URLSearchParams(window.location.search);
    const ids: string[] = [];
    if (params.get('trial') === '1' && params.get('lame') !== '1') {
      ids.push(
        'pickup_tetanus_report',
        'pickup_stand_scan',
        'pickup_never_lupus_note'
      );
    }
    if (params.get('johnny') === '1' || params.get('steelball') === '1') {
      ids.push('pickup_steel_ball');
    }
    return ids;
  });
  const [standOverdrive, setStandOverdrive] = useState(false);
  const [inventory, setInventory] = useState<Array<ReInventoryItem | null>>(() => {
    const params = new URLSearchParams(window.location.search);
    let items = createInitialInventory();
    if (params.get('trial') === '1' && params.get('lame') !== '1') {
      items = addInventoryItem(items, 'tetanus_report').items;
      items = addInventoryItem(items, 'stand_scan').items;
      items = addInventoryItem(items, 'never_lupus_note').items;
    }
    if (params.get('johnny') === '1' || params.get('steelball') === '1') {
      items = addInventoryItem(items, 'steel_ball').items;
    }
    if (params.get('requiemkit') === '1') {
      items = addInventoryItem(items, 'stand_arrow').items;
      items = addInventoryItem(items, 'chocobo_feather').items;
    }
    return items;
  });
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isOcarinaOpen, setIsOcarinaOpen] = useState(false);
  const [activeLockerId, setActiveLockerId] = useState<string | null>(null);
  const [lockersState, setLockersState] = useState<
    Record<string, LockerRuntimeState>
  >(() => createInitialLockerStates());
  const [isSpinDoorUnlocked, setIsSpinDoorUnlocked] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('johnny') === '1' || params.get('steelball') === '1';
  });
  const [evolutionCutscene, setEvolutionCutscene] =
    useState<StandEvolutionKind | null>(null);
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [totalAllOuts, setTotalAllOuts] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('finale') === '1' ? 3 : 0;
  });
  const [totalDamage, setTotalDamage] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('finale') === '1' ? 580 : 0;
  });
  const [pickedLupusFinale, setPickedLupusFinale] = useState(false);
  const [currentEndingId, setCurrentEndingId] = useState<EndingId>(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('ending');
    if (q && ALL_ENDING_IDS.includes(q as EndingId)) {
      return q as EndingId;
    }
    return 'differential_cure';
  });
  const [unlockedEndings, setUnlockedEndings] = useState<EndingId[]>(() => {
    const existing = loadUnlockedEndings();
    const params = new URLSearchParams(window.location.search);
    if (params.get('finale') === '1') {
      const q = params.get('ending');
      const target: EndingId =
        q && ALL_ENDING_IDS.includes(q as EndingId)
          ? (q as EndingId)
          : 'differential_cure';
      return saveUnlockedEnding(target);
    }
    return existing;
  });
  const [fighterUnlockTier, setFighterUnlockTier] =
    useState<FighterRosterUnlockTier>(() => {
      const params = new URLSearchParams(window.location.search);
      const u = params.get('unlock');
      if (u === 'all') return 'all_12';
      if (u === 'classic') return 'classic_6';
      if (u === 'none') return 'none';
      return loadFighterRosterUnlock();
    });
  const [johnnyKartSavedUnlock, setJohnnyKartSavedUnlock] = useState<boolean>(() =>
    loadJohnnyKartUnlock()
  );
  const [ficNoteEntries, setFicNoteEntries] = useState<FicNoteEntry[]>(() =>
    loadFicNoteEntries()
  );
  const [unlockedRetroChars, setUnlockedRetroChars] = useState<RetroCharacterId[]>(
    () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('cj') === '1' || params.get('pkmn') === '1') {
        return [...ALL_RETRO_CHARACTER_IDS];
      }
      return [];
    }
  );
  const [persistentArcadeRetroChars, setPersistentArcadeRetroChars] = useState<
    RetroCharacterId[]
  >(() => {
    const saved = loadPersistentArcadeRetroUnlocks();
    const params = new URLSearchParams(window.location.search);
    if (params.get('cj') === '1' || params.get('pkmn') === '1') {
      return Array.from(new Set([...saved, ...ALL_RETRO_CHARACTER_IDS]));
    }
    return saved;
  });
  const [isFicNoteOpen, setIsFicNoteOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('ficnote') === '1';
  });
  const [albumPhotos, setAlbumPhotos] = useState<AlbumPhoto[]>(
    () => mergeBuiltinAlbumDefaults({}, []).photos
  );
  const [albumPages, setAlbumPages] = useState<AlbumPagesMap>(
    () => mergeBuiltinAlbumDefaults({}, []).pages
  );
  const [albumInitialTab, setAlbumInitialTab] = useState<'album' | 'upload' | 'booth'>('album');
  const [isAlbumOpen, setIsAlbumOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('album') === '1';
  });
  const [isArcadeOpen, setIsArcadeOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('arcade') === '1' &&
      params.get('fighter') !== '1' &&
      params.get('drbowser') !== '1' &&
      params.get('kart') !== '1'
    );
  });
  const [arcadeReplayStage, setArcadeReplayStage] = useState<ArcadeGameId | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (
      params.get('fighter') === '1' &&
      (params.get('arcade') === '1' || params.get('unlock') !== null)
    ) {
      return 'FOREMAN_FIGHT';
    }
    if (params.get('drbowser') === '1' && params.get('arcade') === '1') {
      return 'DR_BOWSER_PUZZLE';
    }
    if (params.get('kart') === '1' && params.get('arcade') === '1') {
      return 'BOWSER_KART_CHASE';
    }
    return null;
  });
  const [arcadeTrackId, setArcadeTrackId] = useState<RhythmTrackId | undefined>(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('track');
    if (t === 'il_vento' || t === 'dance_sbr') {
      return t;
    }
    if (
      t === 'its_going_down' &&
      isRhythmTrackUnlocked('its_going_down', loadTycoonShopState())
    ) {
      return t;
    }
    return undefined;
  });
  const [arcadeStandId, setArcadeStandId] = useState<StandId | null>(null);
  const [unlockedAchievements, setUnlockedAchievements] =
    useState<UnlockedAchievementMap>(() => loadUnlockedAchievements());
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('trophies') === '1';
  });
  const [isEndingsOpen, setIsEndingsOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('endings') === '1';
  });
  const [isTycoonOpen, setIsTycoonOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('tycoon') === '1';
  });
  const [tycoonState, setTycoonState] = useState<ElectronicsTycoonState>(() =>
    loadTycoonState()
  );
  const [tycoonShopState, setTycoonShopState] = useState<TycoonShopState>(() =>
    loadTycoonShopState()
  );
  const [isShopOpen, setIsShopOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('shop') === '1';
  });
  const [toastQueue, setToastQueue] = useState<AchievementDefinition[]>([]);
  const [isMuted, setIsMuted] = useState(getAudioMuted());

  const unlockedAchievementsCount = useMemo(
    () => Object.keys(unlockedAchievements).length,
    [unlockedAchievements]
  );

  useEffect(() => {
    const onAchievementUnlocked = (event: Event) => {
      const id = (event as CustomEvent<AchievementId>).detail;
      setUnlockedAchievements(loadUnlockedAchievements());
      const def = ACHIEVEMENT_MAP[id];
      if (def) {
        playAchievementSfx();
        setToastQueue((prev) => [...prev, def]);
      }
    };
    window.addEventListener(ACHIEVEMENT_EVENT_NAME, onAchievementUnlocked);
    return () => {
      window.removeEventListener(ACHIEVEMENT_EVENT_NAME, onAchievementUnlocked);
    };
  }, []);

  useEffect(() => {
    if (toastQueue.length === 0) return;
    const timer = window.setTimeout(() => {
      setToastQueue((prev) => prev.slice(1));
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [toastQueue]);

  useEffect(() => {
    let active = true;
    Promise.all([loadAlbumPhotos(), loadAlbumPages()]).then(([loadedPhotos, loadedPages]) => {
      if (!active) return;
      const merged = mergeBuiltinAlbumDefaults(loadedPages, loadedPhotos);
      setAlbumPhotos(merged.photos);
      setAlbumPages(merged.pages);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (stage === 'FINALE' && finaleSubPhase === 'card' && shellState === 'playing') {
      document.body.dataset.state = 'gameover';
      return;
    }
    if (battle?.outcome === 'defeat' && shellState === 'playing') {
      document.body.dataset.state = 'gameover';
      return;
    }
    document.body.dataset.state = shellState;
  }, [shellState, stage, finaleSubPhase, battle?.outcome]);

  useEffect(() => {
    if (!showIntroCurtain) return;
    if (shellState === 'title') {
      setShowIntroCurtain(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowIntroCurtain(false);
    }, 1900);
    return () => window.clearTimeout(timer);
  }, [showIntroCurtain, shellState]);

  const startNewRun = useCallback(() => {
    setStats(createInitialStats());
    setHasSeenHouse(false);
    setHasShownChapterBanner(false);
    setDrawnStandId(null);
    setCollectedIds([]);
    setStandOverdrive(false);
    setPickedLupusFinale(false);
    setCurrentEndingId('differential_cure');
    setInventory(createInitialInventory());
    setIsInventoryOpen(false);
    setIsOcarinaOpen(false);
    setIsFicNoteOpen(false);
    setIsAlbumOpen(false);
    setIsArcadeOpen(false);
    setIsAchievementsOpen(false);
    setIsEndingsOpen(false);
    setIsTycoonOpen(false);
    setIsShopOpen(false);
    setArcadeReplayStage(null);
    setArcadeTrackId(undefined);
    setArcadeStandId(null);
    setActiveLockerId(null);
    setLockersState(createInitialLockerStates());
    setUnlockedRetroChars([]);
    setIsSpinDoorUnlocked(false);
    setEvolutionCutscene(null);
    setBattle(null);
    setTotalAllOuts(0);
    setTotalDamage(0);
    setFinaleSubPhase('intro');
    setStage('PROLOGUE');
    setShowIntroCurtain(true);
    setShellState('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !isMuted;
    setAudioMuted(next);
    setIsMuted(next);
    if (!next) {
      playUiTick();
    }
  }, [isMuted]);

  const handleTogglePause = useCallback(() => {
    setShellState((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shellState === 'title') return;
      if (
        isInventoryOpen ||
        evolutionCutscene ||
        isOcarinaOpen ||
        activeLockerId ||
        isFicNoteOpen ||
        isAlbumOpen ||
        isArcadeOpen ||
        isAchievementsOpen ||
        isEndingsOpen ||
        isTycoonOpen ||
        isShopOpen
      )
        return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handleTogglePause();
      } else if (e.key.toLowerCase() === 'i' && stage !== 'FINALE') {
        e.preventDefault();
        playUiTick();
        setIsInventoryOpen(true);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
      } else if (e.key.toLowerCase() === 'r' && shellState === 'paused') {
        e.preventDefault();
        startNewRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shellState,
    stage,
    isInventoryOpen,
    isOcarinaOpen,
    activeLockerId,
    isFicNoteOpen,
    isAlbumOpen,
    isArcadeOpen,
    isAchievementsOpen,
    isEndingsOpen,
    isTycoonOpen,
    isShopOpen,
    evolutionCutscene,
    handleTogglePause,
    handleToggleMute,
    startNewRun,
  ]);

  const handleApplyReward = useCallback((reward?: Partial<SocialStats>) => {
    setStats((prev) => applyStatReward(prev, reward));
  }, []);

  const startBattle = useCallback(
    (
      battleId: 'lupus' | 'sephiroth',
      currentStats: SocialStats,
      standId: StandId,
      overdrive: boolean,
      steelBallActive: boolean
    ) => {
      setBattle(
        createBattleState(
          battleId,
          currentStats,
          standId,
          overdrive,
          steelBallActive
        )
      );
      setStage(battleId === 'lupus' ? 'BATTLE_1' : 'BATTLE_2');
    },
    []
  );

  const handlePickupItem = useCallback((spotId: string, itemId: ReItemId) => {
    setCollectedIds((prev) => (prev.includes(spotId) ? prev : [...prev, spotId]));
    setInventory((prev) => addInventoryItem(prev, itemId).items);
  }, []);

  const handleUnlockRetroCharacter = useCallback(
    (spotId: string, charId: RetroCharacterId) => {
      setCollectedIds((prev) => (prev.includes(spotId) ? prev : [...prev, spotId]));
      if (
        !unlockedRetroChars.includes(charId) &&
        unlockedRetroChars.length + 1 >= ALL_RETRO_CHARACTER_IDS.length
      ) {
        unlockAchievement('retro_squad');
      }
      setUnlockedRetroChars((prev) =>
        prev.includes(charId) ? prev : [...prev, charId]
      );
      setPersistentArcadeRetroChars(savePersistentArcadeRetroUnlock(charId));
    },
    [unlockedRetroChars]
  );

  const handleUseInventorySlot = useCallback(
    (slotIdx: number): UseSlotOutcome => {
      const clickedItem = inventory[slotIdx];
      if (
        clickedItem?.id === 'ocarina' &&
        stage === 'HOSPITAL_EXPLORE' &&
        !isSpinDoorUnlocked
      ) {
        playUiTick();
        setIsInventoryOpen(false);
        setIsOcarinaOpen(true);
        return {
          message:
            'Opening the Ocarina of Spin! Play Kroi’s "SPIN" to unlock the Spin Wing door.',
        };
      }

      const inBattle = Boolean(battle && battle.outcome === 'ongoing');
      const currentStand = battle ? battle.player.activeStandId : drawnStandId;
      const result = useInventorySlot(inventory, slotIdx, inBattle, currentStand);
      setInventory(result.items);

      if (result.evolveToRequiem) {
        setDrawnStandId('gold_experience_requiem');
        setStandOverdrive(true);
        setIsInventoryOpen(false);
        setEvolutionCutscene('gold_experience_requiem');
        unlockAchievement('requiem_awakening');
        playAllOutAttack();
        playLevelUp();
      } else if (result.steelBallDamage) {
        playWeaknessHit();
      } else if (result.hpRestore || result.spRestore || result.fullHp) {
        playHeal();
      } else {
        playUiTick();
      }

      if (
        battle &&
        (result.hpRestore ||
          result.spRestore ||
          result.fullHp ||
          result.steelBallDamage ||
          result.evolveToRequiem)
      ) {
        setBattle((prev) =>
          prev
            ? applyInventoryEffectToBattle(prev, {
                hpRestore: result.hpRestore,
                spRestore: result.spRestore,
                fullHp: result.fullHp,
                steelBallDamage: result.steelBallDamage,
                evolveToRequiem: result.evolveToRequiem,
                message: result.message,
              })
            : prev
        );
      }

      return {
        message: result.message,
        houseRejectionQuote: result.houseRejectionQuote,
        evolvedToRequiem: result.evolveToRequiem,
      };
    },
    [inventory, battle, drawnStandId, stage, isSpinDoorUnlocked]
  );

  const handleCombineInventorySlots = useCallback(
    (sourceIdx: number, targetIdx: number): string => {
      const result = combineInventorySlots(inventory, sourceIdx, targetIdx);
      setInventory(result.items);
      if (result.items[sourceIdx]?.id === 'requiem_arrow') {
        playLevelUp();
      } else {
        playUiTick();
      }
      return result.message;
    },
    [inventory]
  );

  const handleMoveInventorySlot = useCallback(
    (fromIdx: number, toIdx: number): string => {
      const result = moveInventorySlot(inventory, fromIdx, toIdx);
      setInventory(result.items);
      playUiTick();
      return result.message;
    },
    [inventory]
  );

  const handleLockerKeyUnlock = useCallback(
    (lockerId: string) => {
      const res = unlockLockerWithKey(lockersState, lockerId, inventory);
      setLockersState(res.lockers);
      if (res.unlocked) {
        playLevelUp();
      } else {
        playUiTick();
      }
      return { unlocked: res.unlocked, message: res.message };
    },
    [lockersState, inventory]
  );

  const handleLockerPinUnlock = useCallback(
    (lockerId: string, pin: string) => {
      const res = unlockLockerWithPin(lockersState, lockerId, pin);
      setLockersState(res.lockers);
      if (res.unlocked) {
        unlockAchievement('safe_cracker');
        playLevelUp();
      } else {
        playUiTick();
      }
      return { unlocked: res.unlocked, message: res.message };
    },
    [lockersState]
  );

  const handleTransferLockerToInventory = useCallback(
    (lockerId: string, lockerSlotIdx: number, targetInventoryIdx?: number) => {
      const res = transferLockerItemToInventory(
        lockersState,
        lockerId,
        lockerSlotIdx,
        inventory,
        targetInventoryIdx
      );
      setLockersState(res.lockers);
      setInventory(res.inventory);
      if (res.transferredItem) {
        playLevelUp();
        const spotMap: Partial<Record<ReItemId, string>> = {
          steel_ball: 'pickup_steel_ball',
          ocarina: 'pickup_ocarina',
          never_lupus_note: 'pickup_never_lupus_note',
          tetanus_report: 'pickup_tetanus_report',
          stand_scan: 'pickup_stand_scan',
          red_herb: 'pickup_red_herb',
          chocobo_feather: 'pickup_feather',
          er_chart: 'pickup_chart',
          vicodin_mints: 'pickup_mints',
        };
        const spotId = spotMap[res.transferredItem.id];
        if (spotId) {
          setCollectedIds((prev) =>
            prev.includes(spotId) ? prev : [...prev, spotId]
          );
        }
      } else {
        playUiTick();
      }
      return {
        transferred: Boolean(res.transferredItem),
        message: res.message,
      };
    },
    [lockersState, inventory]
  );

  const handleStoreInLocker = useCallback(
    (lockerId: string, inventorySlotIdx: number, lockerSlotIdx?: number) => {
      const res = storeInventoryItemInLocker(
        lockersState,
        lockerId,
        inventory,
        inventorySlotIdx,
        lockerSlotIdx
      );
      setLockersState(res.lockers);
      setInventory(res.inventory);
      playUiTick();
      return { message: res.message };
    },
    [lockersState, inventory]
  );

  const resolvedStandId: StandId = drawnStandId ?? 'star_platinum';
  const hasSteelBall =
    collectedIds.includes('pickup_steel_ball') ||
    inventory.some((item) => item?.id === 'steel_ball');
  const hasOcarina =
    collectedIds.includes('pickup_ocarina') ||
    inventory.some((item) => item?.id === 'ocarina');
  const hasTetanusReport =
    collectedIds.includes('pickup_tetanus_report') ||
    inventory.some((item) => item?.id === 'tetanus_report');
  const hasStandScan =
    collectedIds.includes('pickup_stand_scan') ||
    inventory.some((item) => item?.id === 'stand_scan');
  const hasNeverLupusNote =
    collectedIds.includes('pickup_never_lupus_note') ||
    inventory.some((item) => item?.id === 'never_lupus_note');
  const fallbackMaxHp = 150 + stats.guts * 8 + (standOverdrive ? 25 : 0);
  const fallbackMaxSp = 70 + stats.knowledge * 6 + (standOverdrive ? 20 : 0);
  const houseExamLines = useMemo(
    () => createHouseExamLines(hasSteelBall),
    [hasSteelBall]
  );
  const intermissionLines = useMemo(
    () => createIntermissionLines(hasSteelBall, resolvedStandId),
    [hasSteelBall, resolvedStandId]
  );
  const tuckerIntroLines = useMemo(() => {
    const standName =
      STANDS.find((s) => s.id === resolvedStandId)?.name ?? 'Star Platinum';
    return createTuckerIntroLines(standName, hasSteelBall);
  }, [resolvedStandId, hasSteelBall]);

  const handleInscribeFicWish = useCallback(
    (wishText: string, pageIndex = 1) => {
      const res = appendFicNoteEntry(ficNoteEntries, wishText, pageIndex);
      if (res.created) {
        setFicNoteEntries(res.entries);
      }
      return res.created;
    },
    [ficNoteEntries]
  );

  const handleUpdateFicEntry = useCallback((id: string, wishText: string) => {
    setFicNoteEntries((prev) => updateFicNoteEntryText(prev, id, wishText));
  }, []);

  const handleDeleteFicEntry = useCallback(
    (id: string) => {
      setFicNoteEntries((prev) => removeFicNoteEntry(prev, id));
    },
    []
  );

  const handleReplaceFicEntries = useCallback((nextEntries: FicNoteEntry[]) => {
    saveFicNoteEntries(nextEntries);
    setFicNoteEntries(nextEntries);
  }, []);

  const handleAddAlbumPhotos = useCallback((newPhotos: AlbumPhoto[]) => {
    setAlbumPhotos((prev) => {
      const next = sortAlbumPhotos([...newPhotos, ...prev]);
      void saveAlbumPhotos(next);
      return next;
    });
  }, []);

  const handleUpdateAlbumPhoto = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          AlbumPhoto,
          | 'title'
          | 'caption'
          | 'dateLabel'
          | 'frameTheme'
          | 'sticker'
          | 'favorite'
          | 'rotationDeg'
          | 'tapeColor'
          | 'pageX'
          | 'pageY'
          | 'zIndex'
          | 'pageIndex'
        >
      >
    ) => {
      setAlbumPhotos((prev) => {
        const next = sortAlbumPhotos(updateAlbumPhotoMeta(prev, id, patch));
        void saveAlbumPhotos(next);
        return next;
      });
    },
    []
  );

  const handleDeleteAlbumPhoto = useCallback((id: string) => {
    setAlbumPhotos((prev) => {
      const next = prev.filter((item) => item.id !== id);
      void saveAlbumPhotos(next);
      return next;
    });
  }, []);

  const handleAddAlbumNote = useCallback(
    (
      pageIndex: number,
      input: {
        text?: string;
        xPct?: number;
        yPct?: number;
        color?: string;
        variant?: AlbumNoteVariant;
      }
    ): AlbumPageNote => {
      const noteId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const preview = addAlbumPageNote(albumPages, pageIndex, {
        ...input,
        id: noteId,
      }).note;
      setAlbumPages((prev) => {
        const next = addAlbumPageNote(prev, pageIndex, { ...input, id: noteId }).pages;
        void saveAlbumPages(next);
        return next;
      });
      return preview;
    },
    [albumPages]
  );

  const handleUpdateAlbumNote = useCallback(
    (
      pageIndex: number,
      noteId: string,
      patch: Partial<
        Pick<
          AlbumPageNote,
          'text' | 'xPct' | 'yPct' | 'color' | 'variant' | 'rotationDeg' | 'zIndex'
        >
      >
    ) => {
      setAlbumPages((prev) => {
        const next = updateAlbumPageNote(prev, pageIndex, noteId, patch);
        void saveAlbumPages(next);
        return next;
      });
    },
    []
  );

  const handleDeleteAlbumNote = useCallback((pageIndex: number, noteId: string) => {
    setAlbumPages((prev) => {
      const next = deleteAlbumPageNote(prev, pageIndex, noteId);
      void saveAlbumPages(next);
      return next;
    });
  }, []);

  const handleAddAlbumStroke = useCallback(
    (pageIndex: number, stroke: AlbumDoodleStroke) => {
      setAlbumPages((prev) => {
        const next = appendAlbumPageStroke(prev, pageIndex, stroke);
        void saveAlbumPages(next);
        return next;
      });
    },
    []
  );

  const handleUndoAlbumStroke = useCallback((pageIndex: number) => {
    setAlbumPages((prev) => {
      const next = undoAlbumPageStroke(prev, pageIndex);
      void saveAlbumPages(next);
      return next;
    });
  }, []);

  const handleClearAlbumStrokes = useCallback((pageIndex: number) => {
    setAlbumPages((prev) => {
      const next = clearAlbumPageStrokes(prev, pageIndex);
      void saveAlbumPages(next);
      return next;
    });
  }, []);

  const handleSetAlbumPaperStyle = useCallback(
    (pageIndex: number, paperStyle: AlbumPaperStyle) => {
      setAlbumPages((prev) => {
        const next = setAlbumPagePaperStyle(prev, pageIndex, paperStyle);
        void saveAlbumPages(next);
        return next;
      });
    },
    []
  );

  const handlePasteAlbumPage = useCallback(
    (snapshot: CopiedAlbumPageSnapshot, targetPageIndex: number) => {
      const result = pasteAlbumPageSnapshot(
        albumPages,
        albumPhotos,
        snapshot,
        targetPageIndex
      );
      setAlbumPages(result.pages);
      setAlbumPhotos(result.photos);
      void saveAlbumPages(result.pages);
      void saveAlbumPhotos(result.photos);
    },
    [albumPages, albumPhotos]
  );

  const handleImportAlbumBundle = useCallback(
    (bundle: { pages: AlbumPagesMap; photos: AlbumPhoto[] }) => {
      setAlbumPages(bundle.pages);
      setAlbumPhotos(bundle.photos);
      void saveAlbumPages(bundle.pages);
      void saveAlbumPhotos(bundle.photos);
    },
    []
  );

  const handleAddAlbumSticker = useCallback(
    (
      pageIndex: number,
      input: {
        stickerId: AlbumSheetStickerId;
        emoji?: string;
        scale?: number;
        xPct?: number;
        yPct?: number;
      }
    ): AlbumPageSticker => {
      const stickerIdKey = `stk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const preview = addAlbumPageSticker(albumPages, pageIndex, {
        ...input,
        id: stickerIdKey,
      }).sticker;
      setAlbumPages((prev) => {
        const next = addAlbumPageSticker(prev, pageIndex, {
          ...input,
          id: stickerIdKey,
        }).pages;
        void saveAlbumPages(next);
        return next;
      });
      return preview;
    },
    [albumPages]
  );

  const handleUpdateAlbumSticker = useCallback(
    (
      pageIndex: number,
      stickerRecordId: string,
      patch: Partial<
        Pick<AlbumPageSticker, 'xPct' | 'yPct' | 'rotationDeg' | 'scale' | 'zIndex'>
      >
    ) => {
      setAlbumPages((prev) => {
        const next = updateAlbumPageSticker(prev, pageIndex, stickerRecordId, patch);
        void saveAlbumPages(next);
        return next;
      });
    },
    []
  );

  const handleDeleteAlbumSticker = useCallback(
    (pageIndex: number, stickerRecordId: string) => {
      setAlbumPages((prev) => {
        const next = deleteAlbumPageSticker(prev, pageIndex, stickerRecordId);
        void saveAlbumPages(next);
        return next;
      });
    },
    []
  );

  const refreshTycoonState = useCallback(() => {
    setTycoonState(loadTycoonState());
  }, []);

  const unlockedRhythmTracks = useMemo<RhythmTrackId[]>(
    () =>
      ALL_RHYTHM_TRACK_IDS.filter((id) =>
        isRhythmTrackUnlocked(id, tycoonShopState)
      ),
    [tycoonShopState]
  );

  const effectiveArcadeRetroChars = useMemo<RetroCharacterId[]>(() => {
    if (isShopItemPurchased(tycoonShopState, 'kart_retro_vip')) {
      return [...ALL_RETRO_CHARACTER_IDS];
    }
    return persistentArcadeRetroChars;
  }, [persistentArcadeRetroChars, tycoonShopState]);

  const handleBuyShopItem = useCallback(
    (itemId: TycoonShopItemId): { ok: boolean; message: string } => {
      const freshTycoon = loadTycoonState();
      const outcome = purchaseTycoonShopItem(freshTycoon, tycoonShopState, itemId);
      if (!outcome.ok || !outcome.item) {
        setTycoonState(freshTycoon);
        if (outcome.reason === 'already_owned') {
          return { ok: false, message: 'You already own this unlock.' };
        }
        if (outcome.reason === 'insufficient_funds') {
          const needed = Math.max(
            0,
            (outcome.item?.cost ?? 0) - freshTycoon.cash
          );
          return {
            ok: false,
            message: `Not enough Tycoon money! Earn ${formatBigCash(needed)} more in Electronics Tycoon.`,
          };
        }
        return { ok: false, message: 'Unable to complete purchase.' };
      }

      saveTycoonState(outcome.tycoonState);
      saveTycoonShopState(outcome.shopState);
      setTycoonState(outcome.tycoonState);
      setTycoonShopState(outcome.shopState);

      if (itemId === 'kart_retro_vip') {
        const nextChars = Array.from(
          new Set([...persistentArcadeRetroChars, ...ALL_RETRO_CHARACTER_IDS])
        );
        ALL_RETRO_CHARACTER_IDS.forEach((cid) => savePersistentArcadeRetroUnlock(cid));
        setPersistentArcadeRetroChars(nextChars);
      } else if (itemId === 'kart_johnny_pass') {
        setJohnnyKartSavedUnlock(saveJohnnyKartUnlock(true));
      }

      const suffix =
        itemId === 'track_its_going_down'
          ? ' Available now in Arcade Rhythm Vault!'
          : itemId === 'tycoon_chip_pack'
            ? ' Delivered +15 Robotics Chips to your Tycoon Lab!'
            : ' Ready to play in Arcade!';
      return {
        ok: true,
        message: `Purchased ${outcome.item.name} for ${formatBigCash(outcome.item.cost)}.${suffix}`,
      };
    },
    [tycoonShopState, persistentArcadeRetroChars]
  );

  const handleLaunchArcadeMinigame = useCallback(
    (id: ArcadeGameId, trackId?: RhythmTrackId, standId?: StandId) => {
      if (
        id === 'PIANO_RHYTHM' &&
        trackId &&
        !isRhythmTrackUnlocked(trackId, tycoonShopState)
      ) {
        setIsArcadeOpen(false);
        refreshTycoonState();
        setIsShopOpen(true);
        return;
      }
      setIsArcadeOpen(false);
      setArcadeReplayStage(id);
      setArcadeTrackId(trackId);
      setArcadeStandId(standId ?? null);
      setStage(id);
      setShellState('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [tycoonShopState, refreshTycoonState]
  );

  const ficNoteUnlocked = isFicNoteUnlocked(unlockedEndings);
  const arcadeUnlocked = unlockedEndings.length > 0;
  const tycoonUnlocked = unlockedEndings.length > 0;
  const isJohnnyKartUnlocked = useMemo(() => {
    if (isShopItemPurchased(tycoonShopState, 'kart_johnny_pass')) {
      return true;
    }
    const params = new URLSearchParams(window.location.search);
    if (
      params.get('unlock') === 'all' ||
      (params.get('kart') === '1' &&
        (params.get('johnny') === '1' || params.get('steelball') === '1'))
    ) {
      return true;
    }
    return isJohnnyKartUnlockedState(unlockedEndings, johnnyKartSavedUnlock);
  }, [unlockedEndings, johnnyKartSavedUnlock, tycoonShopState]);

  if (shellState === 'title') {
    return (
      <>
        <div
          aria-hidden={isGiftWrapActive || introLetterState.open || undefined}
          inert={isGiftWrapActive || introLetterState.open || undefined}
        >
          <TitleScreen
            unlockedEndingsCount={unlockedEndings.length}
            ficNoteUnlocked={ficNoteUnlocked}
            ficNoteCount={ficNoteEntries.length}
            isFicNoteOpen={isFicNoteOpen}
            albumCount={albumPhotos.length}
            isAlbumOpen={isAlbumOpen}
            isArcadeOpen={isArcadeOpen}
            isTycoonOpen={isTycoonOpen}
            isShopOpen={isShopOpen}
            tycoonCash={tycoonState.cash}
            isEndingsOpen={isEndingsOpen}
            achievementsCount={unlockedAchievementsCount}
            achievementsTotal={ACHIEVEMENTS.length}
            isAchievementsOpen={isAchievementsOpen}
            isBlockedByGiftWrap={isGiftWrapActive || introLetterState.open}
            onOpenLetter={handleOpenLetterFromTitle}
            onRewrapGift={handleRewrapGift}
            onOpenFicNote={() => setIsFicNoteOpen(true)}
            onOpenAlbum={() => {
              setAlbumInitialTab('album');
              setIsAlbumOpen(true);
            }}
            onOpenArcade={arcadeUnlocked ? () => setIsArcadeOpen(true) : undefined}
            onOpenTycoon={tycoonUnlocked ? () => setIsTycoonOpen(true) : undefined}
            onOpenShop={() => {
              refreshTycoonState();
              setIsShopOpen(true);
            }}
            onOpenEndings={() => setIsEndingsOpen(true)}
            onOpenAchievements={() => setIsAchievementsOpen(true)}
            onStart={startNewRun}
          />
        </div>
        {isGiftWrapActive && !introLetterState.open && (
          <GiftWrapOverlay onUnwrapped={handleGiftUnwrapped} />
        )}
        {introLetterState.open && (
          <IntroLetterOverlay
            mode={introLetterState.mode}
            onDone={handleIntroLetterDone}
          />
        )}
        {isFicNoteOpen && (
          <FicNoteModal
            entries={ficNoteEntries}
            onInscribeWish={handleInscribeFicWish}
            onUpdateEntry={handleUpdateFicEntry}
            onDeleteEntry={handleDeleteFicEntry}
            onReplaceEntries={handleReplaceFicEntries}
            onClose={() => setIsFicNoteOpen(false)}
          />
        )}
        {isAlbumOpen && (
          <BirthdayAlbumModal
            photos={albumPhotos}
            albumPages={albumPages}
            hasSteelBall={hasSteelBall}
            initialTab={albumInitialTab}
            onAddPhotos={handleAddAlbumPhotos}
            onUpdatePhoto={handleUpdateAlbumPhoto}
            onDeletePhoto={handleDeleteAlbumPhoto}
            onAddNote={handleAddAlbumNote}
            onUpdateNote={handleUpdateAlbumNote}
            onDeleteNote={handleDeleteAlbumNote}
            onAddStroke={handleAddAlbumStroke}
            onUndoStroke={handleUndoAlbumStroke}
            onClearStrokes={handleClearAlbumStrokes}
            onSetPaperStyle={handleSetAlbumPaperStyle}
            onPastePage={handlePasteAlbumPage}
            onImportBundle={handleImportAlbumBundle}
            onAddSticker={handleAddAlbumSticker}
            onUpdateSticker={handleUpdateAlbumSticker}
            onDeleteSticker={handleDeleteAlbumSticker}
            onClose={() => setIsAlbumOpen(false)}
          />
        )}
        {isArcadeOpen && (
          <ArcadeReplayModal
            unlockedRetroChars={effectiveArcadeRetroChars}
            isJohnnyKartUnlocked={isJohnnyKartUnlocked}
            unlockedRhythmTracks={unlockedRhythmTracks}
            onOpenShop={() => {
              setIsArcadeOpen(false);
              refreshTycoonState();
              setIsShopOpen(true);
            }}
            onLaunchMinigame={handleLaunchArcadeMinigame}
            onClose={() => setIsArcadeOpen(false)}
          />
        )}
        {isTycoonOpen && (
          <ElectronicsTycoonModal
            onClose={() => {
              setIsTycoonOpen(false);
              refreshTycoonState();
            }}
          />
        )}
        {isShopOpen && (
          <TycoonShopModal
            tycoonState={tycoonState}
            shopState={tycoonShopState}
            canOpenTycoon={tycoonUnlocked}
            onBuyItem={handleBuyShopItem}
            onOpenTycoon={
              tycoonUnlocked
                ? () => {
                    setIsShopOpen(false);
                    setIsTycoonOpen(true);
                  }
                : undefined
            }
            onPlayItsGoingDown={
              unlockedRhythmTracks.includes('its_going_down')
                ? () => {
                    setIsShopOpen(false);
                    handleLaunchArcadeMinigame('PIANO_RHYTHM', 'its_going_down');
                  }
                : undefined
            }
            onClose={() => setIsShopOpen(false)}
          />
        )}
        {isEndingsOpen && (
          <EndingsModal
            unlockedEndings={unlockedEndings}
            onClose={() => setIsEndingsOpen(false)}
          />
        )}
        {isAchievementsOpen && (
          <AchievementsModal
            unlockedMap={unlockedAchievements}
            unlockedEndingsCount={unlockedEndings.length}
            onResetAchievements={() => {
              setUnlockedAchievements(resetUnlockedAchievements());
            }}
            onClose={() => setIsAchievementsOpen(false)}
          />
        )}
        <AchievementToast achievement={toastQueue[0] ?? null} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#0e1016] text-[#f8f6f0]">
      <GameHud
        stage={stage}
        stats={stats}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenInventory={() => {
          playUiTick();
          setIsInventoryOpen(true);
        }}
        onPause={handleTogglePause}
        onRestart={startNewRun}
      />

      {stage === 'PROLOGUE' && (
        <DialogueScene
          lines={HOSPITAL_ARRIVAL_LINES}
          backdropSrc={GAME_ASSETS.titleBg}
          hasSteelBall={hasSteelBall}
          onApplyReward={handleApplyReward}
          onComplete={() => setStage('HOSPITAL_EXPLORE')}
          continueLabel="Enter Hospital"
        />
      )}

      {showIntroCurtain && shellState === 'playing' && stage === 'PROLOGUE' && (
        <IntroShowtimeOverlay />
      )}

      {stage === 'HOSPITAL_EXPLORE' && (
        <HospitalExplore
          hasSeenHouse={hasSeenHouse}
          hasShownChapterBanner={hasShownChapterBanner}
          hasSteelBall={hasSteelBall}
          hasOcarina={hasOcarina}
          hasNeverLupusNote={hasNeverLupusNote}
          hasTetanusReport={hasTetanusReport}
          hasStandScan={hasStandScan}
          isSpinDoorUnlocked={isSpinDoorUnlocked}
          isOcarinaOpen={isOcarinaOpen}
          isLockerOpen={Boolean(activeLockerId)}
          lockersState={lockersState}
          collectedIds={collectedIds}
          isPaused={shellState === 'paused' || Boolean(evolutionCutscene)}
          isInventoryOpen={isInventoryOpen}
          onChapterBannerShown={() => setHasShownChapterBanner(true)}
          onMeetHouse={() => {
            if (!hasSeenHouse) {
              setStage('HOUSE_EXAM');
            } else {
              setStage('HOUSE_EXAM');
            }
          }}
          onPickupItem={handlePickupItem}
          onUnlockRetroCharacter={handleUnlockRetroCharacter}
          onOpenLocker={(lockerId) => setActiveLockerId(lockerId)}
          onOpenOcarina={() => setIsOcarinaOpen(true)}
          onStartAdventure={() => setStage('FOREMAN_TRIAL')}
        />
      )}

      {stage === 'HOUSE_EXAM' && (
        <DialogueScene
          lines={houseExamLines}
          backdropSrc={GAME_ASSETS.titleBg}
          hasSteelBall={hasSteelBall}
          onApplyReward={handleApplyReward}
          onComplete={() => {
            if (!drawnStandId) {
              setStage('ARROW_CUTSCENE');
            } else {
              setStage('HOSPITAL_EXPLORE');
            }
          }}
          continueLabel={drawnStandId ? 'Return to Hospital' : 'Use the Stand Arrow!'}
        />
      )}

      {stage === 'ARROW_CUTSCENE' && (
        <StandArrowCutscene
          hasSteelBall={hasSteelBall}
          isBlocked={shellState === 'paused' || isInventoryOpen}
          onComplete={() => setStage('STAND_LOTTERY')}
        />
      )}

      {stage === 'STAND_LOTTERY' && (
        <StandLotteryModal
          hasSteelBall={hasSteelBall}
          onClaimStand={(standId) => {
            setDrawnStandId(standId);
            setHasSeenHouse(true);
            setInventory((prev) => addInventoryItem(prev, 'stand_arrow').items);
            unlockAchievement('stand_awakened');
            playLevelUp();
            setStage('HOSPITAL_EXPLORE');
          }}
        />
      )}

      {stage === 'FOREMAN_TRIAL' && (
        <ForemanTrialScene
          standId={resolvedStandId}
          proofs={{
            hasTetanusReport,
            hasStandScan,
            hasNeverLupusNote,
            hasSteelBall,
          }}
          isBlocked={
            shellState === 'paused' ||
            isInventoryOpen ||
            Boolean(evolutionCutscene)
          }
          onApplyReward={handleApplyReward}
          onComplete={() => setStage('FOREMAN_FIGHT')}
        />
      )}

      {stage === 'FOREMAN_FIGHT' && (
        <ForemanFighterArena
          standId={resolvedStandId}
          hasSteelBall={
            hasSteelBall ||
            (arcadeReplayStage === 'FOREMAN_FIGHT' &&
              fighterUnlockTier === 'all_12')
          }
          isArcadeMode={arcadeReplayStage === 'FOREMAN_FIGHT'}
          rosterTier={fighterUnlockTier}
          isBlocked={
            shellState === 'paused' ||
            isInventoryOpen ||
            isFicNoteOpen ||
            isAlbumOpen ||
            Boolean(evolutionCutscene)
          }
          onApplyReward={handleApplyReward}
          onComplete={() => {
            if (arcadeReplayStage === 'FOREMAN_FIGHT') {
              setArcadeReplayStage(null);
              setShellState('title');
              return;
            }
            setStage('GLASS_BREACH');
          }}
        />
      )}

      {stage === 'GLASS_BREACH' && (
        <WallBreachStage
          material="glass"
          standId={resolvedStandId}
          hasSteelBall={hasSteelBall}
          isBlocked={
            shellState === 'paused' ||
            isInventoryOpen ||
            isFicNoteOpen ||
            isAlbumOpen ||
            Boolean(evolutionCutscene)
          }
          onComplete={() => {
            unlockAchievement('court_objection');
            setStage('HOSPITAL_EXIT_CUTSCENE');
          }}
        />
      )}

      {stage === 'HOSPITAL_EXIT_CUTSCENE' && (
        <JoJoMangaCutscene
          standId={resolvedStandId}
          hasSteelBall={hasSteelBall}
          isBlocked={shellState === 'paused' || isInventoryOpen}
          onComplete={() => setStage(getPostHospitalCutsceneStage(hasSteelBall))}
        />
      )}

      {stage === 'HORSE_RACE' && (
        <HorseRaceMinigame
          standId={resolvedStandId}
          hasSteelBall={hasSteelBall}
          isBlocked={shellState === 'paused' || isInventoryOpen || isAlbumOpen || Boolean(evolutionCutscene)}
          onComplete={(reward) => {
            if (arcadeReplayStage === 'HORSE_RACE') {
              setArcadeReplayStage(null);
              setShellState('title');
              return;
            }
            setStats((prev) =>
              applyStatReward(prev, {
                charm: reward.charmBonus,
                guts: reward.gutsBonus,
                knowledge: reward.knowledgeBonus,
              })
            );
            if (reward.evolvedStandId) {
              setDrawnStandId(reward.evolvedStandId);
              setStandOverdrive(true);
              setEvolutionCutscene(reward.evolvedStandId);
              unlockAchievement('spin_evolution');
            } else if (reward.collectedAll) {
              setStandOverdrive(true);
            }
            if (reward.collectedAll) {
              unlockAchievement('corpse_collector');
            }
            setStage('BATTLE_INTRO');
          }}
        />
      )}

      {stage === 'BATTLE_INTRO' && (
        <DialogueScene
          lines={PROLOGUE_LINES}
          backdropSrc={GAME_ASSETS.titleBg}
          hasSteelBall={hasSteelBall}
          isBlocked={shellState === 'paused' || isInventoryOpen || Boolean(evolutionCutscene)}
          onApplyReward={handleApplyReward}
          onComplete={() =>
            startBattle('lupus', stats, resolvedStandId, standOverdrive, hasSteelBall)
          }
          continueLabel="Engage Shadow!"
        />
      )}

      {(stage === 'BATTLE_1' || stage === 'BATTLE_2') && battle && (
        <BattleArena
          battle={battle}
          stats={stats}
          isPaused={shellState === 'paused' || Boolean(evolutionCutscene)}
          isInventoryOpen={isInventoryOpen}
          onOpenInventory={() => {
            playUiTick();
            setIsInventoryOpen(true);
          }}
          onUpdateBattle={setBattle}
          onVictoryProceed={(summary) => {
            setTotalAllOuts((prev) => prev + summary.allOutCount);
            setTotalDamage((prev) => prev + summary.damageDealt);
            if (stage === 'BATTLE_1') {
              setBattle(null);
              setStage('CLINIC_ANNEX');
            } else {
              setBattle(null);
              setFinaleSubPhase('intro');
              setStage('FINALE');
            }
          }}
          onRetryBattle={() =>
            startBattle(
              stage === 'BATTLE_1' ? 'lupus' : 'sephiroth',
              stats,
              resolvedStandId,
              standOverdrive,
              hasSteelBall
            )
          }
          onRestartGame={startNewRun}
          onLupusDischargeEnding={() => {
            setBattle(null);
            setCurrentEndingId('emergency_discharge');
            const nextEndings = saveUnlockedEnding('emergency_discharge');
            setUnlockedEndings(nextEndings);
            unlockAchievement('malpractice_bailout');
            unlockAchievement('secret_ending_hunter');
            if (nextEndings.length >= 5) {
              unlockAchievement('timeline_explorer');
            }
            if (nextEndings.length >= ALL_ENDING_IDS.length) {
              unlockAchievement('ending_collector');
            }
            setFighterUnlockTier(saveFighterRosterUnlock(hasSteelBall));
            setJohnnyKartSavedUnlock(saveJohnnyKartUnlock(hasSteelBall));
            setFinaleSubPhase('card');
            setStage('FINALE');
          }}
        />
      )}

      {stage === 'CLINIC_ANNEX' && (
        <ClinicAnnexExplore
          unlockedRetroChars={unlockedRetroChars}
          collectedIds={collectedIds}
          hasSteelBall={hasSteelBall}
          isPaused={shellState === 'paused' || Boolean(evolutionCutscene)}
          isInventoryOpen={isInventoryOpen}
          initialBattleOpen={new URLSearchParams(window.location.search).get('pkmn') === '1'}
          initialBowserCutscene={
            new URLSearchParams(window.location.search).get('bowsercutscene') === '1'
          }
          onUnlockRetroCharacter={handleUnlockRetroCharacter}
          onComplete={() => setStage('DR_BOWSER_PUZZLE')}
        />
      )}

      {stage === 'DR_BOWSER_PUZZLE' && (
        <DrBowserPuzzle
          isBlocked={shellState === 'paused' || isInventoryOpen || isAlbumOpen || Boolean(evolutionCutscene)}
          isArcadeMode={arcadeReplayStage === 'DR_BOWSER_PUZZLE'}
          onVictory={() => {
            unlockAchievement('prescribed_victory');
            if (arcadeReplayStage === 'DR_BOWSER_PUZZLE') {
              setArcadeReplayStage(null);
              setShellState('title');
              return;
            }
            setStats((prev) => applyStatReward(prev, { guts: 1, knowledge: 1 }));
            setStage('BOWSER_KART_CHASE');
          }}
        />
      )}

      {stage === 'BOWSER_KART_CHASE' && (
        <BowserKartRace3D
          standId={resolvedStandId}
          hasSteelBall={hasSteelBall}
          isBlocked={
            shellState === 'paused' ||
            isInventoryOpen ||
            isAlbumOpen ||
            isAchievementsOpen ||
            isEndingsOpen ||
            Boolean(evolutionCutscene)
          }
          isArcadeMode={arcadeReplayStage === 'BOWSER_KART_CHASE'}
          unlockedRetroChars={effectiveArcadeRetroChars}
          isJohnnyUnlocked={isJohnnyKartUnlocked}
          onApplyReward={handleApplyReward}
          onSavePhotoToAlbum={(photo) => handleAddAlbumPhotos([photo])}
          onComplete={() => {
            if (arcadeReplayStage === 'BOWSER_KART_CHASE') {
              setArcadeReplayStage(null);
              setShellState('title');
              return;
            }
            setStage('STONE_BREACH');
          }}
        />
      )}

      {stage === 'STONE_BREACH' && (
        <WallBreachStage
          material="stone"
          standId={resolvedStandId}
          hasSteelBall={hasSteelBall}
          isBlocked={
            shellState === 'paused' ||
            isInventoryOpen ||
            isFicNoteOpen ||
            isAlbumOpen ||
            Boolean(evolutionCutscene)
          }
          onComplete={() => setStage('WARIOWARE_MEDLEY')}
        />
      )}

      {stage === 'WARIOWARE_MEDLEY' && (
        <WarioWareMedley
          isBlocked={shellState === 'paused' || isInventoryOpen || isAlbumOpen || Boolean(evolutionCutscene)}
          isArcadeReplay={arcadeReplayStage === 'WARIOWARE_MEDLEY'}
          onComplete={(summary) => {
            unlockAchievement('wario_survivor');
            if (arcadeReplayStage === 'WARIOWARE_MEDLEY') {
              setArcadeReplayStage(null);
              setShellState('title');
              return;
            }
            setStats((prev) =>
              applyStatReward(prev, {
                guts: summary.gutsBonus,
                charm: summary.charmBonus,
                knowledge: summary.knowledgeBonus,
              })
            );
            setStage('TUCKER_INTRO');
          }}
        />
      )}

      {stage === 'TUCKER_INTRO' && (
        <DialogueScene
          lines={tuckerIntroLines}
          backdropSrc={GAME_ASSETS.titleBg}
          hasSteelBall={hasSteelBall}
          isBlocked={shellState === 'paused' || isInventoryOpen || Boolean(evolutionCutscene)}
          onApplyReward={handleApplyReward}
          onComplete={() => setStage('TUCKER_BATTLE')}
          continueLabel="Face Shou Tucker & THE WORLD!"
        />
      )}

      {stage === 'TUCKER_BATTLE' && (
        <TuckerUndertaleBattle
          standId={
            arcadeReplayStage === 'TUCKER_BATTLE' && arcadeStandId
              ? arcadeStandId
              : resolvedStandId
          }
          isBlocked={
            shellState === 'paused' ||
            isInventoryOpen ||
            isAlbumOpen ||
            Boolean(evolutionCutscene)
          }
          isArcadeMode={arcadeReplayStage === 'TUCKER_BATTLE'}
          onApplyReward={handleApplyReward}
          onComplete={() => {
            if (arcadeReplayStage === 'TUCKER_BATTLE') {
              setArcadeReplayStage(null);
              setArcadeStandId(null);
              setShellState('title');
              return;
            }
            setStage('INTERMISSION');
          }}
        />
      )}

      {stage === 'INTERMISSION' && (
        <DialogueScene
          lines={intermissionLines}
          backdropSrc={GAME_ASSETS.titleBg}
          hasSteelBall={hasSteelBall}
          onApplyReward={handleApplyReward}
          onUnlockRequiem={() => setStandOverdrive(true)}
          onComplete={() => setStage('PIANO_RHYTHM')}
          continueLabel="Hit the Basecamp Piano!"
        />
      )}

      {stage === 'PIANO_RHYTHM' && (
        <PianoRhythmBattle
          standId={resolvedStandId}
          hasSteelBall={hasSteelBall}
          isArcadeMode={arcadeReplayStage === 'PIANO_RHYTHM'}
          initialTrackId={
            arcadeReplayStage === 'PIANO_RHYTHM' ? arcadeTrackId : undefined
          }
          unlockedArcadeTracks={unlockedRhythmTracks}
          isBlocked={shellState === 'paused' || isInventoryOpen || isAlbumOpen || Boolean(evolutionCutscene)}
          onComplete={(reward) => {
            unlockAchievement('piano_virtuoso');
            if (arcadeReplayStage === 'PIANO_RHYTHM') {
              setArcadeReplayStage(null);
              setArcadeTrackId(undefined);
              setShellState('title');
              return;
            }
            setStats((prev) =>
              applyStatReward(prev, {
                charm: reward.charmBonus,
                knowledge: reward.knowledgeBonus,
                guts: reward.gutsBonus,
              })
            );
            setStandOverdrive(true);
            playLevelUp();
            setStage('BOSS_INTRO');
          }}
        />
      )}

      {stage === 'BOSS_INTRO' && (
        <DialogueScene
          lines={SEPHIROTH_INTRO_LINES}
          backdropSrc={GAME_ASSETS.titleBg}
          hasSteelBall={hasSteelBall}
          isBlocked={shellState === 'paused' || isInventoryOpen || Boolean(evolutionCutscene)}
          onApplyReward={handleApplyReward}
          onComplete={() =>
            startBattle('sephiroth', stats, resolvedStandId, true, hasSteelBall)
          }
          continueLabel="Face Summit Boss!"
        />
      )}

      {stage === 'FINALE' && finaleSubPhase === 'intro' && (
        <DialogueScene
          lines={FINALE_INTRO_LINES}
          backdropSrc={GAME_ASSETS.finaleCake}
          hasSteelBall={hasSteelBall}
          onApplyReward={handleApplyReward}
          onChoicePicked={(choiceId) => {
            if (choiceId === 'f2_lupus') {
              setPickedLupusFinale(true);
            }
          }}
          onComplete={() => {
            setStage('BIRTHDAY_BAKERY');
          }}
          continueLabel="Head to Birthday Kitchen!"
        />
      )}

      {stage === 'BIRTHDAY_BAKERY' && (
        <BirthdayBakeryMinigame
          hasSteelBall={hasSteelBall}
          isBlocked={shellState === 'paused' || isInventoryOpen || isAlbumOpen || Boolean(evolutionCutscene)}
          isArcadeReplay={arcadeReplayStage === 'BIRTHDAY_BAKERY'}
          onComplete={(summary) => {
            unlockAchievement('master_baker');
            if (arcadeReplayStage === 'BIRTHDAY_BAKERY') {
              setArcadeReplayStage(null);
              setShellState('title');
              return;
            }
            setStats((prev) =>
              applyStatReward(prev, {
                charm: summary.charmBonus,
                guts: summary.gutsBonus,
              })
            );
            const resolved = resolveVictoryEnding({
              standId: resolvedStandId,
              collectedCount: collectedIds.length,
              pickedLupusFinale,
              retroSquadComplete:
                unlockedRetroChars.length >= ALL_RETRO_CHARACTER_IDS.length,
              hasSteelBall,
              allMedicalProofs:
                hasTetanusReport && hasStandScan && hasNeverLupusNote,
            });
            setCurrentEndingId(resolved);
            const nextEndings = saveUnlockedEnding(resolved);
            setUnlockedEndings(nextEndings);
            unlockAchievement('summit_victor');
            if (ENDINGS[resolved].isSecretOrSpecial) {
              unlockAchievement('secret_ending_hunter');
            }
            if (nextEndings.length >= 5) {
              unlockAchievement('timeline_explorer');
            }
            if (nextEndings.length >= ALL_ENDING_IDS.length) {
              unlockAchievement('ending_collector');
            }
            setFighterUnlockTier(saveFighterRosterUnlock(hasSteelBall));
            setJohnnyKartSavedUnlock(saveJohnnyKartUnlock(hasSteelBall));
            setFinaleSubPhase('card');
            setStage('FINALE');
          }}
        />
      )}

      {stage === 'FINALE' && finaleSubPhase === 'card' && (
        <BirthdayFinale
          endingId={currentEndingId}
          unlockedEndings={unlockedEndings}
          drawnStandId={drawnStandId}
          stats={stats}
          totalAllOuts={totalAllOuts}
          totalDamage={totalDamage}
          albumCount={albumPhotos.length}
          achievementsCount={unlockedAchievementsCount}
          achievementsTotal={ACHIEVEMENTS.length}
          onOpenAlbum={(tab = 'album') => {
            setAlbumInitialTab(tab);
            setIsAlbumOpen(true);
          }}
          onOpenFicNote={() => setIsFicNoteOpen(true)}
          onOpenEndings={() => setIsEndingsOpen(true)}
          onOpenAchievements={() => setIsAchievementsOpen(true)}
          onPlayAgain={startNewRun}
        />
      )}

      {isInventoryOpen && (
        <ReInventoryModal
          items={inventory}
          hp={battle ? battle.player.hp : fallbackMaxHp}
          maxHp={battle ? battle.player.maxHp : fallbackMaxHp}
          sp={battle ? battle.player.sp : fallbackMaxSp}
          maxSp={battle ? battle.player.maxSp : fallbackMaxSp}
          activeStandId={battle ? battle.player.activeStandId : drawnStandId}
          requiemOverdrive={
            battle ? battle.player.requiemOverdrive : standOverdrive
          }
          hasSteelBall={hasSteelBall}
          inBattle={Boolean(battle && battle.outcome === 'ongoing')}
          onUseSlot={handleUseInventorySlot}
          onCombineSlots={handleCombineInventorySlots}
          onMoveSlot={handleMoveInventorySlot}
          onClose={() => {
            playUiTick();
            setIsInventoryOpen(false);
          }}
        />
      )}

      {activeLockerId &&
        HOSPITAL_LOCKER_MAP[activeLockerId] &&
        lockersState[activeLockerId] && (
          <HospitalLockerModal
            spec={HOSPITAL_LOCKER_MAP[activeLockerId]}
            lockerState={lockersState[activeLockerId]}
            inventory={inventory}
            onAttemptKeyUnlock={handleLockerKeyUnlock}
            onAttemptPinUnlock={handleLockerPinUnlock}
            onTransferToInventory={handleTransferLockerToInventory}
            onStoreInLocker={handleStoreInLocker}
            onMoveInventorySlot={handleMoveInventorySlot}
            onClose={() => setActiveLockerId(null)}
          />
        )}

      {isOcarinaOpen && (
        <OcarinaSpinModal
          isBlocked={shellState === 'paused' || isInventoryOpen}
          onSolved={() => {
            setIsSpinDoorUnlocked(true);
            setIsOcarinaOpen(false);
            unlockAchievement('spin_melody');
            playLevelUp();
          }}
          onClose={() => setIsOcarinaOpen(false)}
        />
      )}

      {evolutionCutscene && (
        <StandEvolutionOverlay
          kind={evolutionCutscene}
          hasSteelBall={hasSteelBall}
          isBlocked={shellState === 'paused' || isInventoryOpen}
          onComplete={() => setEvolutionCutscene(null)}
        />
      )}

      {isFicNoteOpen && (
        <FicNoteModal
          entries={ficNoteEntries}
          onInscribeWish={handleInscribeFicWish}
          onUpdateEntry={handleUpdateFicEntry}
          onDeleteEntry={handleDeleteFicEntry}
          onReplaceEntries={handleReplaceFicEntries}
          onClose={() => setIsFicNoteOpen(false)}
        />
      )}

      {isAlbumOpen && (
        <BirthdayAlbumModal
          photos={albumPhotos}
          albumPages={albumPages}
          hasSteelBall={hasSteelBall}
          initialTab={albumInitialTab}
          onAddPhotos={handleAddAlbumPhotos}
          onUpdatePhoto={handleUpdateAlbumPhoto}
          onDeletePhoto={handleDeleteAlbumPhoto}
          onAddNote={handleAddAlbumNote}
          onUpdateNote={handleUpdateAlbumNote}
          onDeleteNote={handleDeleteAlbumNote}
          onAddStroke={handleAddAlbumStroke}
          onUndoStroke={handleUndoAlbumStroke}
          onClearStrokes={handleClearAlbumStrokes}
          onSetPaperStyle={handleSetAlbumPaperStyle}
          onPastePage={handlePasteAlbumPage}
          onImportBundle={handleImportAlbumBundle}
          onAddSticker={handleAddAlbumSticker}
          onUpdateSticker={handleUpdateAlbumSticker}
          onDeleteSticker={handleDeleteAlbumSticker}
          onClose={() => setIsAlbumOpen(false)}
        />
      )}

      {shellState === 'paused' && (
        <StatusModal
          stats={stats}
          achievementsCount={unlockedAchievementsCount}
          achievementsTotal={ACHIEVEMENTS.length}
          endingsCount={unlockedEndings.length}
          onOpenEndings={() => setIsEndingsOpen(true)}
          onOpenAchievements={() => setIsAchievementsOpen(true)}
          onResume={() => setShellState('playing')}
          onRestart={startNewRun}
          onTitle={() => {
            setBattle(null);
            setIsInventoryOpen(false);
            setIsOcarinaOpen(false);
            setIsFicNoteOpen(false);
            setIsAlbumOpen(false);
            setIsArcadeOpen(false);
            setIsShopOpen(false);
            setIsAchievementsOpen(false);
            setIsEndingsOpen(false);
            setArcadeReplayStage(null);
            setArcadeTrackId(undefined);
            setArcadeStandId(null);
            setActiveLockerId(null);
            setEvolutionCutscene(null);
            setShowIntroCurtain(false);
            refreshTycoonState();
            setShellState('title');
          }}
        />
      )}

      {isEndingsOpen && (
        <EndingsModal
          unlockedEndings={unlockedEndings}
          currentEndingId={
            stage === 'FINALE' && finaleSubPhase === 'card'
              ? currentEndingId
              : null
          }
          onClose={() => setIsEndingsOpen(false)}
        />
      )}

      {isAchievementsOpen && (
        <AchievementsModal
          unlockedMap={unlockedAchievements}
          unlockedEndingsCount={unlockedEndings.length}
          onResetAchievements={() => {
            setUnlockedAchievements(resetUnlockedAchievements());
          }}
          onClose={() => setIsAchievementsOpen(false)}
        />
      )}

      <AchievementToast achievement={toastQueue[0] ?? null} />
    </div>
  );
}
