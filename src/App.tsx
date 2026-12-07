import { useCallback, useEffect, useMemo, useState } from 'react';
import { GAME_ASSETS } from './components/AssetImage';
import { BattleArena } from './components/BattleArena';
import { BirthdayFinale } from './components/BirthdayFinale';
import { ClinicAnnexExplore } from './components/ClinicAnnexExplore';
import { DialogueScene } from './components/DialogueScene';
import { DrBowserPuzzle } from './components/DrBowserPuzzle';
import { FicNoteModal } from './components/FicNoteModal';
import { ForemanFighterArena } from './components/ForemanFighterArena';
import { ForemanTrialScene } from './components/ForemanTrialScene';
import { GameHud } from './components/GameHud';
import { HorseRaceMinigame } from './components/HorseRaceMinigame';
import { HospitalExplore } from './components/HospitalExplore';
import { HospitalLockerModal } from './components/HospitalLockerModal';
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
import {
  getAudioMuted,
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
} from './game/combatEngine';
import {
  ALL_ENDING_IDS,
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
} from './game/ficNote';
import { getPostHospitalCutsceneStage } from './game/horseRaceEngine';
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
  FINALE_INTRO_LINES,
  HOSPITAL_ARRIVAL_LINES,
  PROLOGUE_LINES,
  SEPHIROTH_INTRO_LINES,
} from './game/storyData';
import {
  ALL_RETRO_CHARACTER_IDS,
  RetroCharacterId,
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
      params.get('bowsercutscene') === '1'
      ? 'playing'
      : 'title';
  });

  const [stage, setStage] = useState<ChapterStage>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('finale') === '1') return 'FINALE';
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
  const [isFicNoteOpen, setIsFicNoteOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('ficnote') === '1';
  });
  const [isMuted, setIsMuted] = useState(getAudioMuted());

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
        isFicNoteOpen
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
      setUnlockedRetroChars((prev) =>
        prev.includes(charId) ? prev : [...prev, charId]
      );
    },
    []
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

  const handleInscribeFicWish = useCallback(
    (wishText: string) => {
      const res = appendFicNoteEntry(ficNoteEntries, wishText);
      if (res.created) {
        setFicNoteEntries(res.entries);
      }
      return res.created;
    },
    [ficNoteEntries]
  );

  const handleDeleteFicEntry = useCallback(
    (id: string) => {
      setFicNoteEntries((prev) => removeFicNoteEntry(prev, id));
    },
    []
  );

  const ficNoteUnlocked = isFicNoteUnlocked(unlockedEndings);

  if (shellState === 'title') {
    return (
      <>
        <TitleScreen
          unlockedEndingsCount={unlockedEndings.length}
          ficNoteUnlocked={ficNoteUnlocked}
          ficNoteCount={ficNoteEntries.length}
          isFicNoteOpen={isFicNoteOpen}
          onOpenFicNote={() => setIsFicNoteOpen(true)}
          onStart={startNewRun}
        />
        {isFicNoteOpen && (
          <FicNoteModal
            entries={ficNoteEntries}
            onInscribeWish={handleInscribeFicWish}
            onDeleteEntry={handleDeleteFicEntry}
            onClose={() => setIsFicNoteOpen(false)}
          />
        )}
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
          hasSteelBall={hasSteelBall}
          isBlocked={
            shellState === 'paused' ||
            isInventoryOpen ||
            isFicNoteOpen ||
            Boolean(evolutionCutscene)
          }
          onApplyReward={handleApplyReward}
          onComplete={() => setStage('HOSPITAL_EXIT_CUTSCENE')}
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
          isBlocked={shellState === 'paused' || isInventoryOpen || Boolean(evolutionCutscene)}
          onComplete={(reward) => {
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
            } else if (reward.collectedAll) {
              setStandOverdrive(true);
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
            setPickedLupusFinale(true);
            setCurrentEndingId('lupus_discharge');
            setUnlockedEndings(saveUnlockedEnding('lupus_discharge'));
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
          isBlocked={shellState === 'paused' || isInventoryOpen || Boolean(evolutionCutscene)}
          onVictory={() => {
            setStats((prev) => applyStatReward(prev, { guts: 1, knowledge: 1 }));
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
          isBlocked={shellState === 'paused' || isInventoryOpen || Boolean(evolutionCutscene)}
          onComplete={(reward) => {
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
            const resolved = resolveVictoryEnding({
              standId: resolvedStandId,
              collectedCount: collectedIds.length,
              pickedLupusFinale,
            });
            setCurrentEndingId(resolved);
            setUnlockedEndings(saveUnlockedEnding(resolved));
            setFinaleSubPhase('card');
          }}
          continueLabel="Approach Birthday Table"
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
          onOpenFicNote={() => setIsFicNoteOpen(true)}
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
          onDeleteEntry={handleDeleteFicEntry}
          onClose={() => setIsFicNoteOpen(false)}
        />
      )}

      {shellState === 'paused' && (
        <StatusModal
          stats={stats}
          onResume={() => setShellState('playing')}
          onRestart={startNewRun}
          onTitle={() => {
            setBattle(null);
            setIsInventoryOpen(false);
            setIsOcarinaOpen(false);
            setIsFicNoteOpen(false);
            setActiveLockerId(null);
            setEvolutionCutscene(null);
            setShellState('title');
          }}
        />
      )}
    </div>
  );
}
