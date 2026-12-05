import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  FastForward,
  FileCheck2,
  Gavel,
  Lock,
  Music,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import {
  getAudioMuted,
  playAllOutAttack,
  playEnemyHit,
  playLevelUp,
  playSlash,
  playToBeContinuedChime,
  playUiTick,
  playWeaknessHit,
} from '../game/audio';
import { getStandDefinition } from '../game/combatEngine';
import {
  createTrackSynth,
  getRhythmTrackMeta,
  IlVentoSynthController,
  preloadTrackAudio,
  RhythmTrackId,
} from '../game/ilVentoDoro';
import { SocialStats, StandId } from '../game/types';

export interface ForemanProofs {
  hasTetanusReport: boolean;
  hasStandScan: boolean;
  hasNeverLupusNote: boolean;
  hasSteelBall: boolean;
}

interface ForemanTrialSceneProps {
  standId: StandId;
  proofs?: ForemanProofs;
  isBlocked?: boolean;
  onApplyReward: (reward?: Partial<SocialStats>) => void;
  onComplete: () => void;
}

type TrialSubPhase =
  | 'persona_intro'
  | 'jojo_twist'
  | 'ace_trial'
  | 'nani_breakdown'
  | 'boring_victory';

interface PersonaBeat {
  id: string;
  speaker: string;
  role: string;
  portraitSrc: string;
  portraitAlt: string;
  memeTag: string;
  text: string;
}

interface JoJoTwistPanel {
  id: string;
  speaker: string;
  narration: string;
  speechText: string;
  imageSrc: string;
  imageAlt: string;
  sfxKana: string;
  sfxMeaning: string;
  sfxColor: string;
  isSetup?: boolean;
  isNani?: boolean;
  isTwist?: boolean;
  isFullSpread?: boolean;
}

interface TrialOption {
  id: string;
  label: string;
  evidenceTag: string;
  kind: 'proof' | 'boring' | 'wrong';
  lockedHint?: string;
  rebuttalCallout:
    | 'OBJECTION!!'
    | 'HOLD IT!!'
    | 'TAKE THAT!!'
    | 'GOLDEN SPIN!!'
    | 'WAIVER...'
    | 'PENALTY!';
  rebuttalSpeaker: string;
  rebuttalText: string;
  foremanReaction: string;
}

interface TrialTestimony {
  id: string;
  title: string;
  foremanImage: string;
  statement: string;
  options: TrialOption[];
}

interface BreakdownBeat {
  id: string;
  badge: string;
  title: string;
  speaker: string;
  quote: string;
  sfxKana: string;
  sfxMeaning: string;
  mode: 'evidence' | 'house' | 'shock' | 'nani' | 'dismissed' | 'helipad_challenge';
}

function buildPersonaIntroBeats(hasSteelBall: boolean): PersonaBeat[] {
  return [
    {
      id: 'pi_1',
      speaker: 'Dr. Gregory House',
      role: hasSteelBall
        ? 'Johnny-Style Diagnostician · Hospital Exit'
        : 'Attending Diagnostician · Hospital Exit',
      portraitSrc: getHouseAsset('house', hasSteelBall),
      portraitAlt: 'Dr. Gregory House looking toward the corridor',
      memeTag: 'CONFRONTATION',
      text: 'Foreman?',
    },
    {
      id: 'pi_2',
      speaker: 'Dr. Eric Foreman',
      role: 'Neurologist · Medical Ethics Patrol',
      portraitSrc: GAME_ASSETS.foremanCalm,
      portraitAlt: 'Dr. Eric Foreman looking skeptical in his suit',
      memeTag: 'MEDICAL OBJECTION',
      text: "You're being completely reckless sending your patient out on a mountain journey and stabbing her with a mysterious arrow! What if she catches tetanus?!",
    },
    {
      id: 'pi_3',
      speaker: 'Dr. Gregory House',
      role: hasSteelBall ? 'Spin-Charged Diagnostician' : 'Attending Diagnostician',
      portraitSrc: getHouseAsset('houseSmugArrow', hasSteelBall),
      portraitAlt: 'Dr. Gregory House smirking confidently with the golden Stand Arrow',
      memeTag: 'HOUSE CONFIDENCE',
      text: hasSteelBall
        ? 'Relax. I found a Steel Ball, upgraded my wardrobe, and I definitely know what I’m doing.'
        : 'Relax. I know what I’m doing.',
    },
    {
      id: 'pi_4',
      speaker: 'Dr. Eric Foreman',
      role: 'Neurologist · Differential Challenge',
      portraitSrc: GAME_ASSETS.foremanCalm,
      portraitAlt: 'Dr. Eric Foreman pressing his medical diagnosis',
      memeTag: 'PROSECUTION CLAIM',
      text: 'Enough of this, House! Look at those strange symptoms—my initial diagnosis is that it has to be Lupus.',
    },
  ];
}

function buildJoJoTwistPanels(hasSteelBall: boolean): JoJoTwistPanel[] {
  return [
    {
      id: 'jt_1',
      speaker: 'Dr. Gregory House',
      narration: 'THE GOLDEN RULE OF PRINCETON-PLAINSBORO',
      speechText: "You idiot! IT'S NEVER LUPUS!!",
      imageSrc: getHouseAsset('mangaHousePose', hasSteelBall),
      imageAlt: 'JoJo manga panel of Dr. House pointing his cane dramatically',
      sfxKana: 'ドン!!',
      sfxMeaning: 'NEVER LUPUS!!',
      sfxColor: '#e11d48',
    },
    {
      id: 'jt_2',
      speaker: 'Dr. Eric Foreman',
      narration: 'PROSECUTOR PUSHBACK',
      speechText:
        "You can't take responsibility like that for a 19-year-old girl!",
      imageSrc: GAME_ASSETS.foremanSweat,
      imageAlt: 'Dr. Eric Foreman sweating nervously and biting his nail',
      sfxKana: 'ザワッ…',
      sfxMeaning: 'CORNERED',
      sfxColor: '#9333ea',
    },
    {
      id: 'jt_3',
      speaker: 'Dr. Gregory House',
      narration: 'SMUG COUNTER-SETUP',
      speechText: "Oh, that's where you're mistaken, Foreman...",
      imageSrc: getHouseAsset('houseSmugArrow', hasSteelBall),
      imageAlt: 'Smug Dr. House with a cocky smirk holding the golden Stand Arrow',
      sfxKana: 'ニヤリ…',
      sfxMeaning: 'DEAD WRONG',
      sfxColor: '#9333ea',
      isSetup: true,
    },
    {
      id: 'jt_4',
      speaker: 'Dr. Gregory House',
      narration: 'CRITICAL COUNTER-REVEAL · AGE 20',
      speechText: 'SHE TURNED 20 TODAY!!',
      imageSrc: getHouseAsset('houseSmugTwist', hasSteelBall),
      imageAlt: 'Smug JoJo-style Dr. House pointing forward with an arrogant grin',
      sfxKana: 'バァーン!!',
      sfxMeaning: 'SHE TURNED 20!!',
      sfxColor: '#d97706',
      isTwist: true,
      isFullSpread: true,
    },
    {
      id: 'jt_5',
      speaker: 'Dr. Eric Foreman',
      narration: 'SHOCKING REVELATION',
      speechText: '何?! (NANI?!)',
      imageSrc: GAME_ASSETS.foremanNani,
      imageAlt: 'Wide-eyed sweating Foreman shocked in JoJo style',
      sfxKana: '何?!',
      sfxMeaning: 'NANI?!',
      sfxColor: '#e11d48',
      isNani: true,
      isFullSpread: true,
    },
  ];
}

function buildTestimonies(
  standName: string,
  proofs: ForemanProofs
): TrialTestimony[] {
  return [
    {
      id: 't1',
      title: 'Testimony 1 / 4 · The Tetanus Accusation',
      foremanImage: GAME_ASSETS.foremanSweat,
      statement:
        '"That golden arrow punctured her wrist! Any metal object from a hospital closet obviously causes Tetanus—lockjaw and spasms are inevitable!"',
      options: [
        {
          id: 't1_proof',
          evidenceTag: proofs.hasTetanusReport
            ? 'EPIC PROOF: ZERO-TETANUS BIO-ASSAY'
            : 'LOCKED PROOF · PHARMACY & BIO LAB',
          lockedHint: proofs.hasTetanusReport
            ? undefined
            : 'Explore the Pharmacy & Bio Lab (top-left) to collect the Zero-Tetanus Bio-Assay!',
          label: `"OBJECTION! Check this Zero-Tetanus Bio-Assay—0% Clostridium tetani spores! The arrow awakened my Stand: ${standName}!"`,
          kind: 'proof',
          rebuttalCallout: 'OBJECTION!!',
          rebuttalSpeaker: 'Julia',
          rebuttalText: `Read the lab printout, Dr. Foreman! Zero bacteria, zero toxins, steady heart rate, and golden Stand energy—I didn't catch tetanus, I awakened ${standName}!`,
          foremanReaction: proofs.hasSteelBall
            ? 'Gah!! Wait—where did you get a full toxicology bio-assay, and why is Dance With Steel Ball Run suddenly blasting?!'
            : 'Gah!! Wait—where did you get a full toxicology bio-assay, and why did an epic piano riff just start playing?!',
        },
        {
          id: 't1_boring',
          evidenceTag: 'NO-PROOF · BORING COMPLIANCE',
          label:
            '"Look, I feel fine—I’ll just sign the standard waiver and promise to get a booster shot tomorrow."',
          kind: 'boring',
          rebuttalCallout: 'WAIVER...',
          rebuttalSpeaker: 'Julia',
          rebuttalText:
            'Here’s my signature on the outpatient waiver, Dr. Foreman. No drama, no lab proof, just paperwork.',
          foremanReaction:
            'Hmph... legally dull, yet surprisingly cooperative. Still, you haven’t explained that glowing aura!',
        },
        {
          id: 't1_wrong',
          evidenceTag: 'BLUNDER',
          label: '"Actually, now that you mention it, my jaw feels kinda tight..."',
          kind: 'wrong',
          rebuttalCallout: 'PENALTY!',
          rebuttalSpeaker: 'Dr. Gregory House',
          rebuttalText:
            'Stop agreeing with the prosecution! You were literally yawning!',
          foremanReaction: 'Aha! Lockjaw! Call the ICU immediately!',
        },
      ],
    },
    {
      id: 't2',
      title: 'Testimony 2 / 4 · The "Invisible Ghost" Claim',
      foremanImage: GAME_ASSETS.foremanCalm,
      statement:
        '"A Stand?! Ridiculous! I am standing three feet away from you and I don’t see any spirit beside you—so you’re hallucinating!"',
      options: [
        {
          id: 't2_proof',
          evidenceTag: proofs.hasStandScan
            ? 'EPIC PROOF: SPECTRAL AURA EEG SCAN'
            : 'LOCKED PROOF · RADIOLOGY & SPIN WING',
          lockedHint: proofs.hasStandScan
            ? undefined
            : 'Explore Radiology & Spin Wing (bottom-right) for the Spectral Aura EEG Scan!',
          label: `"HOLD IT! This Spectral Aura EEG Scan proves ${standName} is real—non-Stand users literally CANNOT see Stands!"`,
          kind: 'proof',
          rebuttalCallout: 'HOLD IT!!',
          rebuttalSpeaker: 'Julia',
          rebuttalText: `Bizarre Law #1, Doctor: normal humans cannot perceive Stands! The Radiology scan caught ${standName}’s full silhouette—the fact you can't see it proves you're a normie!`,
          foremanReaction: proofs.hasSteelBall
            ? 'N-No way... why are those disco-orchestral Steel Ball drums pounding through my stethoscope?!'
            : 'N-No way... why are the bass notes getting louder inside my stethoscope?!',
        },
        {
          id: 't2_boring',
          evidenceTag: 'NO-PROOF · BORING COMPLIANCE',
          label:
            '"Okay, maybe I was exaggerating about the spirit thing. Just let me head upstairs."',
          kind: 'boring',
          rebuttalCallout: 'WAIVER...',
          rebuttalSpeaker: 'Julia',
          rebuttalText:
            'Forget I said Stand—let’s just call it birthday adrenaline and skip the argument.',
          foremanReaction:
            'Seriously? You back down that easily? Fine, moving to my main diagnosis...',
        },
        {
          id: 't2_wrong',
          evidenceTag: 'BLUNDER',
          label: '"Try squinting really hard toward the vending machine?"',
          kind: 'wrong',
          rebuttalCallout: 'PENALTY!',
          rebuttalSpeaker: 'Dr. Eric Foreman',
          rebuttalText:
            'The only thing by the vending machine is an expired sandwich!',
          foremanReaction: 'You have zero medical proof!',
        },
      ],
    },
    {
      id: 't3',
      title: 'Testimony 3 / 4 · The Lupus Diagnosis Trap',
      foremanImage: GAME_ASSETS.foremanSweat,
      statement:
        '"Fine! Maybe my eyes are tired... but mysterious golden energy on a 20th birthday STILL leaves only one textbook answer: IT HAS TO BE LUPUS!"',
      options: [
        {
          id: 't3_proof',
          evidenceTag: proofs.hasNeverLupusNote
            ? 'EPIC PROOF: LOCKER #7 PAPER ("IT’S NEVER LUPUS")'
            : 'LOCKED PROOF · RECORDS & LOCKER ROOM',
          lockedHint: proofs.hasNeverLupusNote
            ? undefined
            : 'Open Locker #7 in the Records & Locker Room (top-center) to find the "It’s Never Lupus" paper!',
          label:
            '"TAKE THAT! Read this paper from Locker #7 in bold crimson ink: IT’S NEVER LUPUS!!"',
          kind: 'proof',
          rebuttalCallout: 'TAKE THAT!!',
          rebuttalSpeaker: 'Julia',
          rebuttalText:
            'I literally pulled House’s sacred diagnostic decree out of Locker #7: "IT’S NEVER LUPUS!" Zero inflammation, 100% Stand synergy, and officially 20 years old today!',
          foremanReaction:
            'NO... NOT THE SECRET LOCKER PAPER!! MY WHITEBOARD JUST CRACKED IN HALF!!',
        },
        {
          id: 't3_boring',
          evidenceTag: 'NO-PROOF · BORING COMPLIANCE',
          label:
            '"Sure, write "stress or mild dehydration" on the clipboard so we can wrap this up."',
          kind: 'boring',
          rebuttalCallout: 'WAIVER...',
          rebuttalSpeaker: 'Julia',
          rebuttalText:
            'Let’s compromise on mild dehydration and call it a day without any dramatic objections.',
          foremanReaction:
            'Dehydration? How anticlimactic... Wait—you’re still trying to leave?!',
        },
        {
          id: 't3_wrong',
          evidenceTag: 'BLUNDER',
          label: '"Wait... could it be mild celebratory Birthday Lupus?"',
          kind: 'wrong',
          rebuttalCallout: 'PENALTY!',
          rebuttalSpeaker: 'Dr. Gregory House',
          rebuttalText:
            'I did NOT risk malpractice with a golden Stand Arrow for you to fold to Lupus!',
          foremanReaction: 'Aha! She admitted it! Write Lupus on the board!',
        },
      ],
    },
    {
      id: 't4',
      title: 'Testimony 4 / 4 · Foreman’s Desperate Appeal',
      foremanImage: GAME_ASSETS.foremanSweat,
      statement:
        '"Wait—I refuse to accept this!! Even if it’s not Tetanus and not Lupus, how could a 20-year-old birthday patient possibly survive Mt. Differential?!"',
      options: [
        {
          id: 't4_proof',
          evidenceTag: proofs.hasSteelBall
            ? 'ULTIMATE PROOF: STEEL BALL + STAND RESONANCE'
            : 'EPIC PROOF: STAND OVERDRIVE + VITAL CHART',
          lockedHint:
            proofs.hasTetanusReport &&
            proofs.hasStandScan &&
            proofs.hasNeverLupusNote
              ? undefined
              : 'Collect all 3 Hospital Proofs (Bio-Assay, Stand Scan & "It’s Never Lupus" paper) to unleash the Epic Verdict!',
          label: proofs.hasSteelBall
            ? `"GOLDEN SPIN!! Witness Gyro's Steel Ball + ${standName} + House in Johnny Joestar's fit—WE ARE UNSTOPPABLE!!"`
            : `"OBJECTION! 200% Stand Resonance, Age 20 Critical Badassery, and House's differential backing—NOTHING is wrong with me!!"`,
          kind: 'proof',
          rebuttalCallout: proofs.hasSteelBall ? 'GOLDEN SPIN!!' : 'TAKE THAT!!',
          rebuttalSpeaker: 'Julia & Dr. House',
          rebuttalText: proofs.hasSteelBall
            ? `NYO-HO!! With the emerald Steel Ball spinning at the Golden Rectangle, ${standName} surging, and Dance With Steel Ball Run hitting the climax—your medical objection is OVER!!`
            : `All three hospital proofs verified, ${standName} blazing, and Il Vento d’Oro hitting the climax! Your diagnosis is officially shredded, Foreman!!`,
          foremanReaction: proofs.hasSteelBall
            ? 'IMPOSSIBLE!! DANCE WITH STEEL BALL RUN IS SHATTERING MY ENTIRE MEDICAL CAREER!!'
            : 'IMPOSSIBLE!! THE GOLDEN WIND DROP IS TOO STRONG—MY ENTIRE MEDICAL CAREER IS SHATTERING!!',
        },
        {
          id: 't4_boring',
          evidenceTag: 'NO-PROOF · BORING COMPLIANCE',
          label:
            '"I promise I’ll wear a warm jacket, take breaks, and text you from the trail."',
          kind: 'boring',
          rebuttalCallout: 'WAIVER...',
          rebuttalSpeaker: 'Julia',
          rebuttalText:
            'Just stamp the Against-Medical-Advice form, Foreman. No epic speech needed.',
          foremanReaction:
            '*Sigh*... Fine. Take your discharge stamp. That was the least dramatic victory I have ever witnessed.',
        },
        {
          id: 't4_wrong',
          evidenceTag: 'BLUNDER',
          label: '"Blame Sephiroth! He’s the one waiting on the summit!"',
          kind: 'wrong',
          rebuttalCallout: 'PENALTY!',
          rebuttalSpeaker: 'Dr. Eric Foreman',
          rebuttalText:
            'Who on earth is Sephiroth?! Stick to clinical reality!',
          foremanReaction: 'Your defense makes zero sense!',
        },
      ],
    },
  ];
}

function buildBreakdownBeats(
  standName: string,
  proofs: ForemanProofs
): BreakdownBeat[] {
  return [
    {
      id: 'bd_1',
      badge: 'PHASE 1 · PROOF BARRAGE',
      title: 'ALL HOSPITAL PROOFS SLAMMED ON THE BENCH!!',
      speaker: 'Julia',
      quote: `Check every single exhibit, Dr. Foreman! Bio-Assay: 0% Tetanus! Spectral Scan: ${standName} caught on camera! Locker #7 Paper: "IT’S NEVER LUPUS"!`,
      sfxKana: 'オラオラ!!',
      sfxMeaning: 'EVIDENCE OVERDRIVE',
      mode: 'evidence',
    },
    {
      id: 'bd_2',
      badge: 'PHASE 2 · HOUSE CHECKMATE',
      title: proofs.hasSteelBall
        ? 'JOHNNY JOESTAR HOUSE ENTERS THE STAND!!'
        : 'THE DIAGNOSTICIAN’S FINAL SMIRK!!',
      speaker: 'Dr. Gregory House',
      quote: proofs.hasSteelBall
        ? 'She turned 20 today, she’s rocking a Stand AND Gyro’s Steel Ball, and I look way too good in Johnny Joestar’s hat. Admit defeat, Foreman.'
        : 'She turned 20 today, her vitals are heroic, and your Lupus whiteboard just went 0-for-48. Admit defeat, Foreman.',
      sfxKana: 'ドヤァ…',
      sfxMeaning: 'CHECKMATE',
      mode: 'house',
    },
    {
      id: 'bd_3',
      badge: proofs.hasSteelBall
        ? 'PHASE 3 · GOLDEN SPIN GROOVE'
        : 'PHASE 3 · GOLDEN WIND DROP',
      title: proofs.hasSteelBall
        ? 'THE COURTROOM FLOOR ERUPTS TO DANCE WITH STEEL BALL RUN!!'
        : 'THE COURTROOM FLOOR TREMBLES TO IL VENTO D’ORO!!',
      speaker: 'Dr. Eric Foreman',
      quote: proofs.hasSteelBall
        ? 'W-Wait... why is Dance With Steel Ball Run echoing down the ICU while House poses like a horse jockey?!'
        : 'W-Wait... why is there an electric guitar and a choir screaming "JOJO! GOLDEN WIND!" in the middle of Princeton-Plainsboro?!',
      sfxKana: 'ゴゴゴゴ!!',
      sfxMeaning: proofs.hasSteelBall ? 'INFINITE ROTATION' : 'STAND PRESSURE',
      mode: 'shock',
    },
    {
      id: 'bd_4',
      badge: 'PHASE 4 · TOTAL BREAKDOWN',
      title: 'FOREMAN SHATTERS IN PURE JOJO TERROR!!',
      speaker: 'Dr. Eric Foreman (Defeated)',
      quote:
        '何ィィィィィ?!?! Zero tetanus, an invisible Stand, an "IT’S NEVER LUPUS" locker paper, AND she’s 20 today?! MY MEDICAL DEGREE JUST TOOK 9999 DAMAGE!!',
      sfxKana: '何ィィィ!!',
      sfxMeaning: 'NANIIII!!!!!',
      mode: 'nani',
    },
    {
      id: 'bd_5',
      badge: 'PHASE 5 · CASE DISMISSED',
      title: 'TOTAL COURTROOM VICTORY · MEDICAL CASE SHATTERED!!',
      speaker: 'Dr. Gregory House',
      quote:
        'Case dismissed, Foreman. Keep icing your ego—Julia and I have a birthday mountain to conquer!',
      sfxKana: '勝利!!',
      sfxMeaning: 'CASE DISMISSED',
      mode: 'dismissed',
    },
    {
      id: 'bd_6',
      badge: 'PHASE 6 · HELIPAD CHALLENGE',
      title: 'FOREMAN SNAPS — STREET FIGHTER SHOWDOWN ON THE HELIPAD!!',
      speaker: 'Dr. Eric Foreman (Enraged)',
      quote:
        'WAIT!! Forget medical charts and cross-examinations—my clipboard may be shattered, but my fists aren’t! Step onto the Hospital Helipad RIGHT NOW and settle this, Stand vs Neurologist!!',
      sfxKana: 'ゴゴゴゴ!!',
      sfxMeaning: 'HELIPAD DUEL!',
      mode: 'helipad_challenge',
    },
  ];
}

export function ForemanTrialScene({
  standId,
  proofs = {
    hasTetanusReport: false,
    hasStandScan: false,
    hasNeverLupusNote: false,
    hasSteelBall: false,
  },
  isBlocked = false,
  onApplyReward,
  onComplete,
}: ForemanTrialSceneProps) {
  const standDef = getStandDefinition(standId);
  const personaIntroBeats = buildPersonaIntroBeats(proofs.hasSteelBall);
  const jojoTwistPanels = buildJoJoTwistPanels(proofs.hasSteelBall);
  const testimonies = buildTestimonies(standDef.name, proofs);
  const breakdownBeats = buildBreakdownBeats(standDef.name, proofs);

  const [subPhase, setSubPhase] = useState<TrialSubPhase>('persona_intro');
  const [introIdx, setIntroIdx] = useState(0);
  const [twistStep, setTwistStep] = useState(0);
  const [twistFlash, setTwistFlash] = useState<'gold' | 'crimson' | null>(null);

  const [testimonyIdx, setTestimonyIdx] = useState(0);
  const [badges, setBadges] = useState(5);
  const [proofHits, setProofHits] = useState(0);
  const [activeRebuttal, setActiveRebuttal] = useState<TrialOption | null>(null);
  const [calloutBanner, setCalloutBanner] = useState<string | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [breakdownStep, setBreakdownStep] = useState(0);

  const trackId: RhythmTrackId = proofs.hasSteelBall ? 'dance_sbr' : 'il_vento';
  const trackMeta = getRhythmTrackMeta(trackId);

  const ilVentoRef = useRef<IlVentoSynthController | null>(null);
  const isBlockedRef = useRef(isBlocked);

  useEffect(() => {
    isBlockedRef.current = isBlocked;
    if (ilVentoRef.current) {
      if (isBlocked) {
        ilVentoRef.current.pause();
      } else {
        ilVentoRef.current.resume();
      }
    }
  }, [isBlocked]);

  useEffect(() => {
    void preloadTrackAudio(trackId);
    const mutePoll = window.setInterval(() => {
      ilVentoRef.current?.syncMute(getAudioMuted());
    }, 100);
    return () => {
      window.clearInterval(mutePoll);
      ilVentoRef.current?.dispose();
      ilVentoRef.current = null;
    };
  }, [trackId]);

  const triggerIlVentoTheme = async () => {
    if (ilVentoRef.current) return;
    const ctrl = createTrackSynth(trackId);
    ilVentoRef.current = ctrl;
    setMusicPlaying(true);
    // Start right at the track's iconic drop (1.85s for Il Vento, 11.55s for Dance With Steel Ball Run)
    await ctrl.start(trackMeta.trialOffsetSec, true);
  };

  const handleAdvancePersonaIntro = () => {
    if (introIdx < personaIntroBeats.length - 1) {
      playUiTick();
      setIntroIdx((p) => p + 1);
    } else {
      playSlash();
      playWeaknessHit();
      setTwistStep(0);
      setSubPhase('jojo_twist');
    }
  };

  const handleAdvanceTwist = () => {
    if (twistStep < jojoTwistPanels.length - 1) {
      const next = twistStep + 1;
      setTwistStep(next);
      if (next === 3) {
        playAllOutAttack();
        playWeaknessHit();
        setTwistFlash('gold');
        setCalloutBanner('SHE TURNED 20!!');
        window.setTimeout(() => setTwistFlash(null), 450);
        window.setTimeout(() => setCalloutBanner(null), 850);
      } else if (next === jojoTwistPanels.length - 1) {
        playEnemyHit();
        playToBeContinuedChime();
        setTwistFlash('crimson');
        window.setTimeout(() => setTwistFlash(null), 450);
      } else {
        playSlash();
      }
    } else {
      playUiTick();
      setSubPhase('ace_trial');
    }
  };

  const handleSelectOption = (option: TrialOption) => {
    if (activeRebuttal || badges <= 0 || option.lockedHint) return;

    if (option.kind === 'proof') {
      playAllOutAttack();
      setProofHits((c) => c + 1);
      setCalloutBanner(option.rebuttalCallout);
      window.setTimeout(() => setCalloutBanner(null), 950);
      setActiveRebuttal(option);
      void triggerIlVentoTheme();
    } else if (option.kind === 'boring') {
      playUiTick();
      setCalloutBanner('WAIVER...');
      window.setTimeout(() => setCalloutBanner(null), 650);
      setActiveRebuttal(option);
    } else {
      playEnemyHit();
      setCalloutBanner('PENALTY!');
      window.setTimeout(() => setCalloutBanner(null), 700);
      setBadges((b) => Math.max(0, b - 1));
      setActiveRebuttal(option);
    }
  };

  const handleContinueAfterRebuttal = () => {
    if (!activeRebuttal) return;
    const wasWrong = activeRebuttal.kind === 'wrong';
    setActiveRebuttal(null);

    if (wasWrong) {
      playUiTick();
      return;
    }

    if (testimonyIdx < testimonies.length - 1) {
      playUiTick();
      setTestimonyIdx((p) => p + 1);
    } else if (proofHits >= 3) {
      playWeaknessHit();
      setBreakdownStep(0);
      setSubPhase('nani_breakdown');
    } else {
      ilVentoRef.current?.dispose();
      ilVentoRef.current = null;
      setMusicPlaying(false);
      playUiTick();
      setSubPhase('boring_victory');
    }
  };

  const handleAdvanceBreakdown = () => {
    if (breakdownStep < breakdownBeats.length - 1) {
      const next = breakdownStep + 1;
      setBreakdownStep(next);
      if (next === 3 || next === 5) {
        playEnemyHit();
        playToBeContinuedChime();
        setTwistFlash('crimson');
        window.setTimeout(() => setTwistFlash(null), 450);
      } else if (next === 1) {
        playAllOutAttack();
      } else {
        playSlash();
      }
    } else {
      handleFinishEpic();
    }
  };

  const handleRetryTrial = () => {
    playUiTick();
    setBadges(5);
    setProofHits(0);
    setTestimonyIdx(0);
    setActiveRebuttal(null);
  };

  const handleFinishEpic = () => {
    ilVentoRef.current?.dispose();
    ilVentoRef.current = null;
    playAllOutAttack();
    playLevelUp();
    onApplyReward({ charm: 3, knowledge: 3, guts: 2 });
    onComplete();
  };

  const handleFinishBoring = () => {
    ilVentoRef.current?.dispose();
    ilVentoRef.current = null;
    playUiTick();
    onApplyReward({ charm: 1 });
    onComplete();
  };

  const handleSkipAll = () => {
    ilVentoRef.current?.dispose();
    ilVentoRef.current = null;
    playUiTick();
    onApplyReward({ charm: 1, knowledge: 1 });
    onComplete();
  };

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlockedRef.current) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;

      if (subPhase === 'persona_intro') {
        e.preventDefault();
        handleAdvancePersonaIntro();
      } else if (subPhase === 'jojo_twist') {
        e.preventDefault();
        handleAdvanceTwist();
      } else if (subPhase === 'ace_trial' && activeRebuttal) {
        e.preventDefault();
        handleContinueAfterRebuttal();
      } else if (subPhase === 'nani_breakdown') {
        e.preventDefault();
        handleAdvanceBreakdown();
      } else if (subPhase === 'boring_victory') {
        e.preventDefault();
        handleFinishBoring();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // =========================================================================
  // SUB-PHASE 1: PERSONA HOSPITAL CONFRONTATION (HOUSE vs FOREMAN)
  // =========================================================================
  if (subPhase === 'persona_intro') {
    const beat = personaIntroBeats[introIdx];
    const isLast = introIdx >= personaIntroBeats.length - 1;

    return (
      <main className="relative min-h-screen w-full overflow-hidden bg-[#0e1016] text-[#f8f6f0] flex flex-col justify-end pt-20 pb-6 px-4 sm:px-8">
        <div className="absolute inset-0">
          <AssetImage
            src={GAME_ASSETS.titleBg}
            alt="Princeton-Plainsboro corridor backdrop"
            className="h-full w-full object-cover opacity-30"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0e1016] via-[#0e1016]/80 to-[#0e1016]/70"
            aria-hidden="true"
          />
        </div>

        <svg
          viewBox="0 0 1200 600"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points="820,0 1200,0 1200,600 640,600" fill="#e11d48" />
          <line x1="640" y1="600" x2="820" y2="0" stroke="#f59e0b" strokeWidth="4" />
        </svg>

        <div className="relative z-10 max-w-5xl w-full mx-auto flex flex-col gap-5">
          <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6">
            <div className="w-56 sm:w-64 md:w-72 shrink-0 border-2 border-[#f8f6f0] bg-[#141720] shadow-[6px_6px_0px_#e11d48] overflow-hidden">
              <AssetImage
                src={beat.portraitSrc}
                alt={beat.portraitAlt}
                className="w-full h-72 sm:h-80 object-cover object-top"
                fallbackLabel={beat.speaker}
              />
            </div>

            <div className="flex flex-col items-start md:items-end gap-3 self-stretch justify-between">
              <button
                type="button"
                onClick={handleSkipAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141720] hover:bg-[#1e2433] border border-[#475569] text-xs font-mono uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>Skip Scene</span>
              </button>

              <div className="bg-[#141720] border border-[#f59e0b] px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-[#f59e0b]">
                {beat.memeTag}
              </div>
            </div>
          </div>

          <section
            aria-live="polite"
            className="relative bg-[#f8f6f0] text-[#11131a] border-2 border-[#11131a] shadow-[8px_8px_0px_#e11d48] p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <div className="inline-flex items-center gap-3">
                <span className="bg-[#e11d48] text-[#f8f6f0] font-display text-xl sm:text-2xl font-bold uppercase tracking-wider px-4 py-1 -mt-10 border-2 border-[#11131a] shadow-[3px_3px_0px_#11131a]">
                  {beat.speaker}
                </span>
                <span className="text-xs font-mono uppercase tracking-wider text-[#475569]">
                  {beat.role}
                </span>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#475569]">
                Line {introIdx + 1} / {personaIntroBeats.length}
              </span>
            </div>

            <p className="text-base sm:text-lg leading-relaxed font-medium text-[#11131a] max-w-3xl">
              {beat.text}
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={handleAdvancePersonaIntro}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#141720] hover:bg-[#e11d48] text-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider border-2 border-[#11131a] transition-colors cursor-pointer"
              >
                <span>{isLast ? 'TRIGGER JOJO TWIST!' : 'Next'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>
      </main>
    );
  }

  // =========================================================================
  // SUB-PHASE 2: DRAMATIC JOJO MANGA CUTSCENE (SETUP -> FULL-SPREAD 20! -> 何?!)
  // =========================================================================
  if (subPhase === 'jojo_twist') {
    const activePanel = jojoTwistPanels[twistStep];
    const isFinalTwist = twistStep >= jojoTwistPanels.length - 1;
    const buildupPanels = jojoTwistPanels.filter((panel) => !panel.isFullSpread);

    return (
      <main className="relative min-h-screen w-full bg-[#11131a] text-[#0a0a0d] pt-16 pb-6 px-3 sm:px-6 flex items-center justify-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#f8f6f0 1.25px, transparent 1.25px)',
            backgroundSize: '12px 12px',
          }}
        />

        {twistFlash && (
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-0 z-40 transition-opacity ${
              twistFlash === 'gold' ? 'bg-[#facc15]/60' : 'bg-[#e11d48]/60'
            }`}
          />
        )}

        {calloutBanner && (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
            <div className="px-8 py-4 border-4 border-[#0a0a0d] shadow-[10px_10px_0px_#e11d48] bg-[#facc15] text-[#0a0a0d] font-display text-5xl sm:text-7xl font-black uppercase tracking-wider -rotate-6 animate-cut-in">
              {calloutBanner}
            </div>
          </div>
        )}

        <section
          key={activePanel.isFullSpread ? `spread-${activePanel.id}` : 'buildup-spread'}
          aria-live="polite"
          className={`relative z-10 max-w-6xl w-full bg-[#f4efe6] border-[4px] border-[#0a0a0d] shadow-[10px_10px_0px_#e11d48] p-4 sm:p-6 ${
            activePanel.isFullSpread ? 'animate-hit-shake' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#0a0a0d] pb-3 mb-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span
                className={`font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider px-3 py-0.5 ${
                  activePanel.isTwist
                    ? 'bg-[#facc15] text-[#0a0a0d] border-2 border-[#0a0a0d]'
                    : activePanel.isNani
                      ? 'bg-[#e11d48] text-[#ffffff] border-2 border-[#0a0a0d]'
                      : 'bg-[#0a0a0d] text-[#f8f6f0]'
                }`}
              >
                {activePanel.isTwist
                  ? 'DOUBLE-PAGE CLIMAX · AGE 20!!'
                  : activePanel.isNani
                    ? 'PROSECUTION SHATTERED · 何?!'
                    : 'BIZARRE DIFFERENTIAL · PLOT TWIST!'}
              </span>
              <span className="font-mono text-xs uppercase tracking-widest text-[#334155] font-bold">
                Beat {twistStep + 1} / {jojoTwistPanels.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSkipAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#ffffff] hover:bg-[#fee2e2] text-[#0a0a0d] font-mono text-xs font-bold uppercase tracking-wider border-2 border-[#0a0a0d] cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Skip Scene</span>
            </button>
          </div>

          {!activePanel.isFullSpread ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {buildupPanels.map((panel, idx) => {
                const revealed = twistStep >= idx;
                const newest = twistStep === idx;

                return (
                  <article
                    key={panel.id}
                    className={`relative bg-[#ffffff] border-[4px] border-[#0a0a0d] flex flex-col justify-between transition-all duration-300 ${
                      revealed
                        ? newest
                          ? panel.isSetup
                            ? 'opacity-100 shadow-[7px_7px_0px_#9333ea] ring-4 ring-[#f59e0b]'
                            : 'opacity-100 shadow-[6px_6px_0px_#e11d48]'
                          : 'opacity-95'
                        : 'opacity-20 translate-y-1'
                    }`}
                  >
                    <div className="relative h-60 sm:h-72 w-full bg-[#0e1016] overflow-hidden border-b-[3px] border-[#0a0a0d]">
                      <AssetImage
                        src={panel.imageSrc}
                        alt={panel.imageAlt}
                        className={`w-full h-full object-cover object-top contrast-125 transition-all duration-300 ${
                          !revealed ? 'grayscale brightness-50' : ''
                        }`}
                      />

                      {revealed && (
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 ${
                            panel.isSetup
                              ? 'bg-gradient-to-tr from-[#9333ea]/30 via-transparent to-[#f59e0b]/20'
                              : 'bg-gradient-to-t from-[#0a0a0d]/35 via-transparent to-transparent'
                          }`}
                        />
                      )}

                      {revealed && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-3 right-3 px-3 py-1 bg-[#ffffff]/95 border-2 border-[#0a0a0d] shadow-[3px_3px_0px_#0a0a0d] -rotate-3"
                        >
                          <div
                            className="font-display text-2xl sm:text-3xl font-black tracking-widest leading-none"
                            style={{ color: panel.sfxColor }}
                          >
                            {panel.sfxKana}
                          </div>
                          <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#0a0a0d] text-center">
                            {panel.sfxMeaning}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-3 bg-[#f8f6f0]">
                      {revealed ? (
                        <div
                          className={`border-[3px] border-[#0a0a0d] shadow-[4px_4px_0px_#0a0a0d] px-3 py-2.5 ${
                            panel.isSetup
                              ? 'bg-[#faf5ff] text-[#0a0a0d]'
                              : 'bg-[#ffffff] text-[#0a0a0d]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider mb-1">
                            <span className="font-bold text-[#0a0a0d]">
                              {panel.speaker}
                            </span>
                            <span className="font-bold text-[#b45309] truncate">
                              {panel.narration}
                            </span>
                          </div>
                          <p className="text-sm sm:text-base font-bold leading-snug text-[#0a0a0d]">
                            {panel.speechText}
                          </p>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-[#94a3b8] px-3 py-4 text-center font-mono text-xs uppercase tracking-widest text-[#64748b]">
                          Next Manga Panel...
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <article
              className={`relative border-[4px] border-[#0a0a0d] overflow-hidden bg-[#0e1016] ${
                activePanel.isTwist
                  ? 'shadow-[10px_10px_0px_#f59e0b] ring-4 ring-[#facc15]'
                  : 'shadow-[10px_10px_0px_#e11d48] ring-4 ring-[#e11d48]'
              }`}
            >
              <div className="relative h-72 sm:h-[26rem] w-full overflow-hidden border-b-[4px] border-[#0a0a0d]">
                <AssetImage
                  src={activePanel.imageSrc}
                  alt={activePanel.imageAlt}
                  className={`w-full h-full object-cover ${
                    activePanel.isNani
                      ? 'object-center scale-110 contrast-125'
                      : 'object-[50%_18%] scale-105 contrast-120'
                  }`}
                />

                <svg
                  viewBox="0 0 1200 500"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
                >
                  <line x1="0" y1="0" x2="480" y2="230" stroke={activePanel.isTwist ? '#facc15' : '#e11d48'} strokeWidth="4" />
                  <line x1="0" y1="140" x2="450" y2="250" stroke="#ffffff" strokeWidth="2" />
                  <line x1="0" y1="480" x2="470" y2="280" stroke={activePanel.isTwist ? '#f59e0b' : '#e11d48'} strokeWidth="5" />
                  <line x1="1200" y1="0" x2="720" y2="230" stroke={activePanel.isTwist ? '#facc15' : '#e11d48'} strokeWidth="4" />
                  <line x1="1200" y1="180" x2="740" y2="250" stroke="#ffffff" strokeWidth="2" />
                  <line x1="1200" y1="500" x2="720" y2="290" stroke={activePanel.isTwist ? '#f59e0b' : '#e11d48'} strokeWidth="5" />
                </svg>

                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 ${
                    activePanel.isNani
                      ? 'bg-gradient-to-tr from-[#e11d48]/50 via-transparent to-[#9333ea]/40'
                      : 'bg-gradient-to-tr from-[#f59e0b]/30 via-transparent to-[#e11d48]/25'
                  }`}
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 left-4 bg-[#0a0a0d]/90 text-[#facc15] border-2 border-[#facc15] px-3 py-1.5 -rotate-3 shadow-[4px_4px_0px_#0a0a0d]"
                >
                  <span className="font-display text-2xl sm:text-3xl font-black tracking-widest">
                    {activePanel.isTwist ? 'ゴゴゴゴ!!' : 'ガビーン!!'}
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 right-4 px-4 py-2 bg-[#ffffff]/95 border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] -rotate-6 scale-105"
                >
                  <div
                    className="font-display text-4xl sm:text-5xl font-black tracking-widest leading-none"
                    style={{ color: activePanel.sfxColor }}
                  >
                    {activePanel.sfxKana}
                  </div>
                  <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#0a0a0d] text-center mt-0.5">
                    {activePanel.sfxMeaning}
                  </div>
                </div>

                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-4 left-4 border-[3px] border-[#0a0a0d] px-4 py-1.5 shadow-[4px_4px_0px_#0a0a0d] -rotate-2 font-display text-xl sm:text-2xl font-black uppercase tracking-wider ${
                    activePanel.isTwist
                      ? 'bg-[#e11d48] text-[#ffffff]'
                      : 'bg-[#facc15] text-[#0a0a0d]'
                  }`}
                >
                  {activePanel.isTwist
                    ? 'AGE 20 COUNTER-REVEAL!!'
                    : 'TOTAL MEDICAL DISBELIEF!!'}
                </div>
              </div>

              <div
                className={`p-4 sm:p-5 ${
                  activePanel.isTwist ? 'bg-[#fef3c7]' : 'bg-[#ffe4e6]'
                }`}
              >
                <div className="bg-[#ffffff] border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider mb-1">
                      <span className="bg-[#0a0a0d] text-[#f8f6f0] px-2 py-0.5 font-bold">
                        {activePanel.speaker}
                      </span>
                      <span className="font-bold text-[#b45309]">
                        {activePanel.narration}
                      </span>
                    </div>
                    <p
                      className={`font-display font-black uppercase tracking-wide leading-none ${
                        activePanel.isNani
                          ? 'text-4xl sm:text-5xl text-[#e11d48]'
                          : 'text-3xl sm:text-5xl text-[#0a0a0d]'
                      }`}
                    >
                      {activePanel.speechText}
                    </p>
                  </div>

                  {activePanel.isTwist && (
                    <div className="shrink-0 bg-[#0a0a0d] text-[#facc15] border-2 border-[#facc15] px-4 py-2 font-display text-3xl sm:text-4xl font-black tracking-wider shadow-[4px_4px_0px_#e11d48] -rotate-2 self-start sm:self-center">
                      LVL 20!
                    </div>
                  )}
                </div>
              </div>
            </article>
          )}

          <div className="mt-4 pt-3 border-t-[3px] border-[#0a0a0d] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono font-bold text-[#334155]">
              Enter / Space to advance
            </span>
            <button
              type="button"
              onClick={handleAdvanceTwist}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] cursor-pointer"
            >
              <Gavel className="w-5 h-5" />
              <span>
                {isFinalTwist
                  ? 'Enter Cross-Examination!'
                  : twistStep === 2
                    ? 'DROP THE TRUTH!!'
                    : 'Next Panel'}
              </span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </section>
      </main>
    );
  }

  // =========================================================================
  // SUB-PHASE 3: ACE ATTORNEY × JOJO CROSS-EXAMINATION
  // =========================================================================
  if (subPhase === 'ace_trial') {
    const currentTestimony = testimonies[testimonyIdx];

    return (
      <main className="relative min-h-screen w-full overflow-hidden bg-[#0e1016] text-[#f8f6f0] pt-16 pb-6 px-3 sm:px-6 flex flex-col justify-center">
        <svg
          viewBox="0 0 1200 700"
          className="pointer-events-none fixed inset-0 w-full h-full opacity-20"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points="0,0 440,0 240,700 0,700" fill="#1d4ed8" />
          <polygon points="900,0 1200,0 1200,700 720,700" fill="#e11d48" />
        </svg>

        {calloutBanner && (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
            <div
              className={`px-8 py-4 border-4 border-[#0a0a0d] shadow-[10px_10px_0px_#0a0a0d] font-display text-5xl sm:text-7xl font-black uppercase tracking-wider -rotate-6 animate-cut-in ${
                calloutBanner === 'PENALTY!'
                  ? 'bg-[#dc2626] text-[#ffffff]'
                  : calloutBanner === 'WAIVER...'
                    ? 'bg-[#cbd5e1] text-[#0a0a0d]'
                    : 'bg-[#facc15] text-[#0a0a0d]'
              }`}
            >
              {calloutBanner}
            </div>
          </div>
        )}

        <div className="relative z-10 max-w-5xl w-full mx-auto flex flex-col gap-4">
          <div className="bg-[#141720] border-2 border-[#f59e0b] px-4 py-2.5 shadow-[4px_4px_0px_#e11d48] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-[#1d4ed8] border border-[#f8f6f0] flex items-center justify-center shrink-0">
                <Gavel className="w-5 h-5 text-[#f8f6f0]" />
              </div>
              <div>
                <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wider text-[#f8f6f0]">
                  Cross-Examination · {currentTestimony.title}
                </h1>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#facc15] flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {musicPlaying
                      ? proofs.hasSteelBall
                        ? '♪ DANCE WITH STEEL BALL RUN PLAYING — GOLDEN SPIN ACTIVE!'
                        : "♪ IL VENTO D'ORO PLAYING — EPIC COUNTER-ATTACK ACTIVE!"
                      : proofs.hasSteelBall
                        ? 'Present Hospital Proofs for Dance With Steel Ball Run, or take the boring waiver route!'
                        : 'Present Hospital Proofs for Il Vento d’Oro, or take the boring waiver route!'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5" aria-label={`Credibility: ${badges} of 5`}>
                <span className="font-mono text-[11px] uppercase text-[#94a3b8] mr-1">
                  Defense
                </span>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-3.5 h-3.5 border border-[#f8f6f0] rotate-45 ${
                      i < badges ? 'bg-[#4ade80]' : 'bg-[#1e2433] opacity-40'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleSkipAll}
                className="px-2.5 py-1 bg-[#1e2433] hover:bg-[#334155] border border-[#475569] text-xs font-mono uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
              >
                Skip
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] gap-4 items-stretch">
            <aside className="bg-[#141720] border-2 border-[#f8f6f0] p-3 shadow-[5px_5px_0px_#1d4ed8] flex flex-col justify-between">
              <div>
                <div className="aspect-[4/4] overflow-hidden border border-[#334155] mb-2.5 relative">
                  <AssetImage
                    src={
                      activeRebuttal?.kind === 'proof'
                        ? GAME_ASSETS.foremanNani
                        : currentTestimony.foremanImage
                    }
                    alt="Dr. Eric Foreman on the witness stand"
                    className={`w-full h-full object-cover object-top transition-transform ${
                      activeRebuttal?.kind === 'proof' ? 'scale-105 contrast-125' : ''
                    }`}
                  />
                  {activeRebuttal?.kind === 'proof' && (
                    <span className="absolute top-2 right-2 bg-[#e11d48] text-[#ffffff] font-display text-lg font-black px-2 py-0.5 border border-[#0a0a0d]">
                      何?!
                    </span>
                  )}
                </div>
                <div className="font-display text-lg font-bold uppercase tracking-wider text-[#f8f6f0]">
                  Dr. Eric Foreman
                </div>
                <div className="font-mono text-[11px] uppercase text-[#60a5fa]">
                  Medical Prosecutor
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-[#334155] font-mono text-[11px] space-y-1 text-[#cbd5e1]">
                <div>
                  Stand: <span className="text-[#facc15] font-bold">{standDef.name}</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  <span
                    className={`px-1.5 py-0.5 border text-[10px] ${
                      proofs.hasTetanusReport
                        ? 'border-[#38bdf8] text-[#7dd3fc]'
                        : 'border-[#334155] text-[#64748b]'
                    }`}
                  >
                    Lab
                  </span>
                  <span
                    className={`px-1.5 py-0.5 border text-[10px] ${
                      proofs.hasStandScan
                        ? 'border-[#38bdf8] text-[#7dd3fc]'
                        : 'border-[#334155] text-[#64748b]'
                    }`}
                  >
                    EEG
                  </span>
                  <span
                    className={`px-1.5 py-0.5 border text-[10px] ${
                      proofs.hasNeverLupusNote
                        ? 'border-[#38bdf8] text-[#7dd3fc]'
                        : 'border-[#334155] text-[#64748b]'
                    }`}
                  >
                    Lupus Note
                  </span>
                  {proofs.hasSteelBall && (
                    <span className="px-1.5 py-0.5 border border-[#22c55e] text-[#4ade80] text-[10px]">
                      Steel Ball
                    </span>
                  )}
                </div>
              </div>
            </aside>

            <section className="bg-[#f8f6f0] text-[#11131a] border-2 border-[#11131a] shadow-[8px_8px_0px_#e11d48] p-5 flex flex-col justify-between">
              {badges <= 0 ? (
                <div className="py-8 text-center flex flex-col items-center gap-4">
                  <AlertTriangle className="w-12 h-12 text-[#e11d48]" />
                  <h2 className="font-display text-3xl font-bold uppercase text-[#11131a]">
                    Case Overruled!
                  </h2>
                  <p className="text-sm text-[#475569] max-w-md">
                    Foreman convinced the board to put you back in bed! Rewind the
                    testimony and hit him with Hospital Proofs or a calm waiver.
                  </p>
                  <button
                    type="button"
                    onClick={handleRetryTrial}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-xl font-bold uppercase border-2 border-[#11131a] shadow-[4px_4px_0px_#11131a] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Rewind Testimony
                  </button>
                </div>
              ) : activeRebuttal ? (
                <div className="flex flex-col justify-between gap-4 h-full">
                  <div>
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1 font-display text-lg font-bold uppercase tracking-wider mb-3 ${
                        activeRebuttal.kind === 'proof'
                          ? 'bg-[#141720] text-[#facc15]'
                          : activeRebuttal.kind === 'boring'
                            ? 'bg-[#475569] text-[#f8fafc]'
                            : 'bg-[#dc2626] text-[#ffffff]'
                      }`}
                    >
                      <FileCheck2 className="w-4 h-4" />
                      <span>{activeRebuttal.rebuttalCallout}</span>
                    </div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#e11d48] font-bold mb-1">
                      {activeRebuttal.rebuttalSpeaker}
                    </div>
                    <p className="text-base sm:text-lg font-bold text-[#11131a] leading-relaxed">
                      {activeRebuttal.rebuttalText}
                    </p>
                  </div>

                  <div className="bg-[#141720] text-[#f8f6f0] border-2 border-[#11131a] p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#60a5fa] mb-1">
                      Foreman’s Reaction
                    </div>
                    <p className="text-sm font-medium italic">
                      “{activeRebuttal.foremanReaction}”
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleContinueAfterRebuttal}
                      className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#11131a] shadow-[4px_4px_0px_#11131a] cursor-pointer"
                    >
                      <span>
                        {activeRebuttal.kind !== 'wrong'
                          ? testimonyIdx >= testimonies.length - 1
                            ? proofHits >= 3
                              ? 'UNLEASH FINAL BREAKDOWN!'
                              : 'Sign Discharge Waiver...'
                            : 'Next Testimony'
                          : 'Try Another Argument'}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="bg-[#ffffff] border-2 border-[#11131a] p-4 shadow-[3px_3px_0px_#1d4ed8]">
                    <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-[#1d4ed8] mb-1.5">
                      <ShieldAlert className="w-4 h-4" />
                      <span>Prosecution Testimony</span>
                    </div>
                    <p className="text-base sm:text-lg font-bold text-[#11131a] leading-snug">
                      {currentTestimony.statement}
                    </p>
                  </div>

                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#475569] font-bold mb-2">
                      Choose Julia’s Defense (Hospital Proofs = Epic JoJo Verdict):
                    </div>
                    <div className="grid grid-cols-1 gap-2.5">
                      {currentTestimony.options.map((opt) => {
                        const isLocked = Boolean(opt.lockedHint);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleSelectOption(opt)}
                            className={`w-full text-left px-4 py-3 border-2 transition-colors group ${
                              isLocked
                                ? 'bg-[#e2e8f0] text-[#64748b] border-[#94a3b8] cursor-not-allowed'
                                : opt.kind === 'proof'
                                  ? 'bg-[#141720] hover:bg-[#e11d48] text-[#f8f6f0] border-[#11131a] shadow-[3px_3px_0px_#f59e0b] cursor-pointer'
                                  : opt.kind === 'boring'
                                    ? 'bg-[#334155] hover:bg-[#475569] text-[#f8fafc] border-[#11131a] cursor-pointer'
                                    : 'bg-[#1e2433] hover:bg-[#b91c1c] text-[#f8f6f0] border-[#11131a] cursor-pointer'
                            }`}
                          >
                            <div
                              className={`font-mono text-[10px] uppercase tracking-wider mb-0.5 flex items-center gap-1.5 ${
                                isLocked
                                  ? 'text-[#64748b] font-bold'
                                  : opt.kind === 'proof'
                                    ? 'text-[#facc15] group-hover:text-[#ffffff] font-bold'
                                    : 'text-[#cbd5e1]'
                              }`}
                            >
                              {isLocked && <Lock className="w-3 h-3 shrink-0" />}
                              <span>{opt.evidenceTag}</span>
                            </div>
                            <div className="text-sm sm:text-base font-medium leading-snug">
                              {isLocked ? opt.lockedHint : opt.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // SUB-PHASE 4A: BORING NO-PROOF VICTORY ("SEM GRAÇA")
  // =========================================================================
  if (subPhase === 'boring_victory') {
    return (
      <main className="relative min-h-screen w-full bg-[#0e1016] text-[#f8f6f0] pt-16 pb-6 px-4 flex items-center justify-center">
        <section className="max-w-3xl w-full bg-[#f8f6f0] text-[#11131a] border-4 border-[#11131a] shadow-[8px_8px_0px_#475569] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#cbd5e1] pb-3 mb-4">
            <span className="bg-[#475569] text-[#f8fafc] font-display text-xl font-bold uppercase tracking-wider px-3 py-0.5">
              BORING VICTORY · AMA DISCHARGE SIGNED
            </span>
            <span className="font-mono text-xs text-[#64748b]">
              Proofs Used: {proofHits} / 4
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)] gap-5 items-center mb-5">
            <div className="border-2 border-[#11131a] bg-[#0e1016] overflow-hidden h-48">
              <AssetImage
                src={GAME_ASSETS.foremanCalm}
                alt="Dr. Eric Foreman unimpressed with the boring discharge paperwork"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-wider text-[#475569] font-bold">
                Dr. Eric Foreman (Unimpressed)
              </p>
              <p className="text-base sm:text-lg font-bold leading-relaxed">
                “Fine. Your waiver is stamped and you’re technically cleared to
                leave... Not a single dramatic JoJo music drop, no secret locker
                papers, no ‘何ィィィ!!’ breakdown. Still—one last physical
                clearance duel on the Hospital Helipad before you exit!”
              </p>
              <p className="text-xs font-mono text-[#b45309]">
                Tip: Next time, explore all 6 hospital rooms for the Zero-Tetanus
                Bio-Assay, Spectral Aura Scan, "It’s Never Lupus" Locker Paper &
                Steel Ball to trigger the epic JoJo music breakdown!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[#cbd5e1]">
            <span className="font-mono text-xs font-bold text-[#475569]">
              MODEST REWARD: +1 Charm
            </span>
            <button
              type="button"
              onClick={handleFinishBoring}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#141720] hover:bg-[#e11d48] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#11131a] cursor-pointer"
            >
              <span>Step Onto the Helipad!</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </section>
      </main>
    );
  }

  // =========================================================================
  // SUB-PHASE 4B: EXTENDED 5-BEAT JOJO "NANIIII!!!!!" BREAKDOWN (IL VENTO D'ORO!)
  // =========================================================================
  const activeBreakdown = breakdownBeats[breakdownStep];
  const isLastBreakdown = breakdownStep >= breakdownBeats.length - 1;

  return (
    <main className="relative min-h-screen w-full bg-[#11131a] text-[#0a0a0d] pt-16 pb-6 px-3 sm:px-6 flex items-center justify-center overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(#facc15 1.25px, transparent 1.25px)',
          backgroundSize: '12px 12px',
        }}
      />

      {twistFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-[#e11d48]/55 transition-opacity"
        />
      )}

      <section
        key={activeBreakdown.id}
        aria-live="polite"
        className={`relative z-10 max-w-5xl w-full bg-[#f4efe6] border-[4px] border-[#0a0a0d] shadow-[12px_12px_0px_#e11d48] p-4 sm:p-6 ${
          activeBreakdown.mode === 'nani' || activeBreakdown.mode === 'shock'
            ? 'animate-hit-shake'
            : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0a0a0d] pb-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#e11d48] text-[#ffffff] font-display text-xl sm:text-2xl font-black uppercase tracking-wider px-3 py-0.5 border-2 border-[#0a0a0d]">
              {activeBreakdown.badge}
            </span>
            <span className="font-mono text-xs font-bold uppercase text-[#334155]">
              Climax {breakdownStep + 1} / {breakdownBeats.length}
            </span>
          </div>

          <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#b45309] flex items-center gap-1.5 bg-[#fef3c7] px-2.5 py-1 border-2 border-[#0a0a0d]">
            <Music className="w-4 h-4 animate-pulse text-[#e11d48]" />
            <span>
              {proofs.hasSteelBall
                ? '♪ Dance With Steel Ball Run · Golden Spin Active'
                : '♪ Il Vento d’Oro · Golden Wind Active'}
            </span>
          </span>
        </div>

        {/* Dynamic Climax Visual Stage per Beat */}
        {activeBreakdown.mode === 'evidence' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div className="bg-[#e0f2fe] border-[3px] border-[#0a0a0d] p-4 shadow-[4px_4px_0px_#0369a1]">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#0369a1] uppercase mb-1">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a]" />
                <span>Exhibit A · Bio Lab</span>
              </div>
              <div className="font-display text-2xl font-black uppercase text-[#0a0a0d]">
                0% TETANUS TOXIN
              </div>
              <p className="text-xs text-[#334155] mt-1">
                Zero Clostridium tetani spores on the arrow or in Julia’s bloodwork.
              </p>
            </div>

            <div className="bg-[#f3e8ff] border-[3px] border-[#0a0a0d] p-4 shadow-[4px_4px_0px_#9333ea]">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#7e22ce] uppercase mb-1">
                <Sparkles className="w-4 h-4 text-[#9333ea]" />
                <span>Exhibit B · Radiology</span>
              </div>
              <div className="font-display text-2xl font-black uppercase text-[#0a0a0d]">
                {standDef.name}
              </div>
              <p className="text-xs text-[#334155] mt-1">
                Spectral EEG confirms a towering Stand invisible to non-Stand normies!
              </p>
            </div>

            <div className="bg-[#fef3c7] border-[3px] border-[#0a0a0d] p-4 shadow-[4px_4px_0px_#e11d48]">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#b45309] uppercase mb-1">
                <CheckCircle2 className="w-4 h-4 text-[#e11d48]" />
                <span>Exhibit C · Locker #7</span>
              </div>
              <div className="font-display text-2xl font-black uppercase text-[#e11d48]">
                “IT’S NEVER LUPUS”
              </div>
              <p className="text-xs text-[#334155] mt-1">
                House’s sacred crumpled locker paper overrides every Lupus chart!
              </p>
            </div>
          </div>
        )}

        {activeBreakdown.mode === 'house' && (
          <div className="relative h-72 sm:h-80 border-[4px] border-[#0a0a0d] bg-[#0e1016] overflow-hidden mb-4 shadow-[6px_6px_0px_#f59e0b]">
            <AssetImage
              src={getHouseAsset('houseSmugTwist', proofs.hasSteelBall)}
              alt="Dr. Gregory House smirking triumphantly"
              className="w-full h-full object-cover object-[50%_18%] scale-105"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#f59e0b]/25 via-transparent to-[#e11d48]/20"
            />
            <div className="pointer-events-none absolute top-3 right-3 bg-[#ffffff] border-[3px] border-[#0a0a0d] px-3 py-1 -rotate-3 shadow-[4px_4px_0px_#0a0a0d]">
              <div className="font-display text-3xl font-black text-[#d97706] leading-none">
                {activeBreakdown.sfxKana}
              </div>
              <div className="font-mono text-[10px] font-bold uppercase text-[#0a0a0d] text-center">
                {activeBreakdown.sfxMeaning}
              </div>
            </div>
          </div>
        )}

        {activeBreakdown.mode === 'shock' && (
          <div className="relative h-72 sm:h-80 border-[4px] border-[#0a0a0d] bg-[#0e1016] overflow-hidden mb-4">
            <AssetImage
              src={GAME_ASSETS.foremanNani}
              alt="Foreman hearing Il Vento d'Oro drop in shock"
              className="w-full h-full object-cover object-center scale-110 contrast-135"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#9333ea]/45 via-transparent to-[#facc15]/30"
            />
            <div className="pointer-events-none absolute top-3 left-3 bg-[#0a0a0d] text-[#facc15] border-2 border-[#facc15] px-4 py-1.5 -rotate-3">
              <div className="font-display text-3xl sm:text-4xl font-black leading-none">
                {activeBreakdown.sfxKana}
              </div>
              <div className="font-mono text-[10px] font-bold uppercase text-[#ffffff] text-center">
                {activeBreakdown.sfxMeaning}
              </div>
            </div>
          </div>
        )}

        {(activeBreakdown.mode === 'nani' || activeBreakdown.mode === 'dismissed') && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="relative h-64 sm:h-72 border-[4px] border-[#0a0a0d] bg-[#0e1016] overflow-hidden">
              <AssetImage
                src={GAME_ASSETS.foremanNani}
                alt="Foreman screaming NANI in extreme JoJo shock"
                className="w-full h-full object-cover object-center scale-110 contrast-150 saturate-150"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#e11d48]/50 via-transparent to-[#facc15]/30"
              />
              <div className="pointer-events-none absolute top-3 left-3 bg-[#ffffff] border-[3px] border-[#0a0a0d] px-3 py-1 -rotate-6 shadow-[4px_4px_0px_#0a0a0d]">
                <div className="font-display text-4xl sm:text-5xl font-black text-[#e11d48] leading-none">
                  何ィィィ!!
                </div>
                <div className="font-mono text-[10px] font-bold uppercase text-[#0a0a0d] text-center">
                  NANIIII!!!!!
                </div>
              </div>
            </div>

            <div className="relative h-64 sm:h-72 border-[4px] border-[#0a0a0d] bg-[#0e1016] overflow-hidden">
              <AssetImage
                src={GAME_ASSETS.foremanBreak}
                alt="Foreman devastated and crying after losing the diagnosis debate"
                className="w-full h-full object-cover object-center contrast-150"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1e1b4b]/65 via-transparent to-[#e11d48]/25"
              />
              <div className="pointer-events-none absolute bottom-3 right-3 bg-[#ffffff] border-[3px] border-[#0a0a0d] px-3 py-1 rotate-3 shadow-[4px_4px_0px_#0a0a0d]">
                <div className="font-display text-3xl font-black text-[#9333ea] leading-none">
                  ガーン!!
                </div>
                <div className="font-mono text-[10px] font-bold uppercase text-[#0a0a0d] text-center">
                  DIFFERENTIAL SHATTERED
                </div>
              </div>
            </div>
          </div>
        )}

        {activeBreakdown.mode === 'helipad_challenge' && (
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-center mb-4">
            <div className="relative h-60 sm:h-68 border-[4px] border-[#0a0a0d] bg-[#0e1016] overflow-hidden shadow-[5px_5px_0px_#f59e0b]">
              <AssetImage
                src={GAME_ASSETS.mangaJuliaStand}
                alt="Julia summoning her Stand for the Helipad Street Fighter duel"
                className="w-full h-full object-cover object-top contrast-125"
              />
              <div className="pointer-events-none absolute bottom-2 left-2 bg-[#facc15] text-[#0a0a0d] border-2 border-[#0a0a0d] px-2.5 py-0.5 font-display text-lg font-black uppercase">
                JULIA · {standDef.name}
              </div>
            </div>

            <div className="mx-auto px-4 py-2 bg-[#e11d48] text-[#ffffff] border-[3px] border-[#0a0a0d] font-display text-4xl font-black -rotate-6 shadow-[4px_4px_0px_#0a0a0d]">
              VS
            </div>

            <div className="relative h-60 sm:h-68 border-[4px] border-[#0a0a0d] bg-[#0e1016] overflow-hidden shadow-[5px_5px_0px_#9333ea]">
              <AssetImage
                src={GAME_ASSETS.foremanNani}
                alt="Dr. Eric Foreman challenging Julia to a physical duel"
                className="w-full h-full object-cover object-center contrast-150 saturate-150"
              />
              <div className="pointer-events-none absolute bottom-2 right-2 bg-[#0a0a0d] text-[#facc15] border-2 border-[#facc15] px-2.5 py-0.5 font-display text-lg font-black uppercase">
                {activeBreakdown.sfxKana} · HELIPAD BOSS
              </div>
            </div>
          </div>
        )}

        {/* Climax Speech Card */}
        <div className="bg-[#ffffff] border-[3px] border-[#0a0a0d] p-4 shadow-[5px_5px_0px_#0a0a0d] mb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <span className="font-mono text-xs font-bold uppercase text-[#e11d48]">
              {activeBreakdown.speaker}
            </span>
            <span className="font-mono text-[11px] font-bold uppercase text-[#b45309]">
              {activeBreakdown.title}
            </span>
          </div>
          <p className="text-base sm:text-lg font-bold text-[#0a0a0d] leading-snug">
            “{activeBreakdown.quote}”
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-[3px] border-[#0a0a0d]">
          <span className="font-mono text-xs font-bold text-[#15803d]">
            {isLastBreakdown
              ? 'EPIC VICTORY REWARD: +3 Charm · +3 Knowledge · +2 Guts'
              : proofs.hasSteelBall
                ? 'Enter / Space to keep Dance With Steel Ball Run rolling!'
                : 'Enter / Space to keep Il Vento d’Oro rolling!'}
          </span>
          <button
            type="button"
            onClick={handleAdvanceBreakdown}
            className="inline-flex items-center gap-2 px-7 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-2xl font-black uppercase tracking-wider border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] cursor-pointer"
          >
            <span>
              {isLastBreakdown
                ? 'Face Foreman on the Helipad!'
                : 'Next Climax Beat!'}
            </span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>
    </main>
  );
}
