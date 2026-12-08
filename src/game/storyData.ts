import { resolveAssetUrl } from './assetUrl';
import { DialogueLine, MangaPanelBeat, StandId } from './types';

export const HOSPITAL_ARRIVAL_LINES: DialogueLine[] = [
  {
    id: 'ha1',
    speaker: 'Princeton-Plainsboro ER',
    speakerRole: 'Hospital Lobby · Chapter 1',
    portrait: 'none',
    memeTag: 'CHECK-IN',
    text: 'You walked into the hospital expecting a quick checkup—only for the lobby lights to turn strangely crimson and retro 16-bit tiles to shimmer beneath your boots. Dr. Gregory House is waiting for you up north in Exam Room 2.',
  },
];

export function createHouseExamLines(hasSteelBall: boolean): DialogueLine[] {
  if (!hasSteelBall) {
    return HOUSE_EXAM_LINES;
  }

  return [
    {
      id: 'p2',
      speaker: 'Dr. Gregory House',
      speakerRole: 'Attending Diagnostician · Johnny Skin Active',
      portrait: 'house',
      memeTag: 'STEEL BALL RUN DETECTED',
      text: 'Hold on—you actually wandered into Radiology and snagged Gyro’s Steel Ball BEFORE my exam?! Look at this baby blue Johnny Joestar drip. Even the Stand Arrow is spinning in my pocket!',
    },
    {
      id: 'p3',
      speaker: 'Dr. Gregory House',
      speakerRole: 'Attending Diagnostician · SBR Stand Arrow',
      portrait: 'house_arrow',
      memeTag: 'STEEL BALL × STAND ARROW',
      text: 'Because you brought the Steel Ball first, the lottery completely shifted into the STEEL BALL RUN universe! SIX Part 7 Stands are in the pool—and if you pull Tusk or D4C and gather all 7 Saint’s Corpse parts in the Horse Race, they evolve into Tusk Act 4 or D4C: Love Train!',
      choices: [
        {
          id: 'p3_jojo',
          label: 'Spin the Golden Rectangle: "Nyo-ho! Roll my Steel Ball Run Stand!"',
          statReward: { charm: 2, guts: 1 },
          replySpeaker: 'Dr. Gregory House',
          replyPortrait: 'house_arrow',
          replyText:
            'Lesson 1 complete. Six Steel Ball Run Stands await—and only ONE is yours for the climb. Let’s prick that finger!',
        },
        {
          id: 'p3_tusk',
          label: '"Wait—the Saint’s Corpse Horse Race unlocks Tusk Act 4 & Love Train?!"',
          statReward: { knowledge: 2, charm: 1 },
          replySpeaker: 'Dr. Gregory House',
          replyPortrait: 'house_arrow',
          replyText:
            'Grab all 7 Saint’s Corpse fragments on horseback and either Tusk evolves to Act 4 or D4C unlocks Love Train! Step up and spin!',
        },
        {
          id: 'p3_lupus',
          label: '"Just promise D4C won’t pull a parallel-universe Lupus."',
          statReward: { guts: 2, knowledge: 1 },
          replySpeaker: 'Dr. Gregory House',
          replyPortrait: 'house_arrow',
          replyText:
            'Across infinite dimensions, it is STILL NEVER Lupus! Step up and spin your Steel Ball Run Stand!',
        },
      ],
    },
  ];
}

export const HOUSE_EXAM_LINES: DialogueLine[] = [
  {
    id: 'p2',
    speaker: 'Dr. Gregory House',
    speakerRole: 'Attending Diagnostician · Initial Diagnosis',
    portrait: 'house',
    memeTag: 'HOUSE M.D. EXAMINATION',
    text: 'Alright, Julia, hop on the exam table. Everybody lies—especially patients who claim "I feel totally fine, I don’t need anything for my birthday." Good news: your vitals look weirdly heroic. Bad news: standard bloodwork won’t fix this.',
  },
  {
    id: 'p3',
    speaker: 'Dr. Gregory House',
    speakerRole: 'Attending Diagnostician · Stand Arrow',
    portrait: 'house_arrow',
    memeTag: 'HOUSE + STAND ARROW',
    text: 'My initial diagnosis? I found this golden Stand Arrow in the hospital supply closet. One prick decides your fate—there are SIX possible Stands in the lottery, and you only get ONE. (Rumor says Gold Experience has a secret Requiem reaction.) Ready?',
    choices: [
      {
        id: 'p3_jojo',
        label: 'Strike a JoJo pose: "Yare yare daze, let’s roll my Stand!"',
        statReward: { charm: 2, guts: 1 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house_arrow',
        replyText:
          'Bold posture. Remember—just ONE Stand out of six, chosen purely by fate. Let’s prick that finger and see which Stand the Arrow draws!',
      },
      {
        id: 'p3_ff',
        label: '"Wait—is this a 6-way Stand gacha inside Final Fantasy?"',
        statReward: { knowledge: 2, charm: 1 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house_arrow',
        replyText:
          'Zero microtransactions, 100% medical malpractice. Step right up to the Stand Arrow Lottery!',
      },
      {
        id: 'p3_lupus',
        label: '"Just promise the Stand lottery won’t roll Lupus."',
        statReward: { guts: 2, knowledge: 1 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house_arrow',
        replyText:
          'It’s NEVER Lupus! Six legendary Stands are in the pool—and you only get ONE. Step up and spin!',
      },
    ],
  },
];

export const PROLOGUE_LINES: DialogueLine[] = [
  {
    id: 'p5',
    speaker: 'Shadow It’s-Never-Lupus',
    speakerRole: 'Ridge Guardian · Mt. Differential',
    portrait: 'lupus',
    memeTag: 'MENACING ゴゴゴ',
    text: 'AWOOOO! So you survived Dr. House’s Stand Arrow lottery! Nobody reaches the summit of Mt. Differential—unless you diagnose my weakness and unleash an All-Out Attack!',
  },
];

export const INTERMISSION_LINES: DialogueLine[] = [
  {
    id: 'i1',
    speaker: 'Dr. Gregory House',
    speakerRole: 'Summit Basecamp · Whiteboard Differential',
    portrait: 'house',
    memeTag: 'DIFFERENTIAL DIAGNOSIS',
    text: 'Not bad, kid. Before we push to the peak, pop quiz on my portable whiteboard: Patient arrives listening to One-Winged Angel, glowing faintly gold, and refusing birthday cake. Differential diagnosis—go!',
    choices: [
      {
        id: 'i1_quiz_good',
        label: '"Final Fantasy dramatic boss syndrome—prescribe Fire & Lightning!"',
        statReward: { knowledge: 2, charm: 1 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house',
        replyText:
          'Ding ding ding. Someone actually read ER Chart #404 instead of eating the green herbs raw. +2 Knowledge!',
      },
      {
        id: 'i1_quiz_lupus',
        label: '"Clearly it’s Lupus."',
        statReward: { guts: 2 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house',
        replyText:
          'Get off my mountain. It’s NEVER Lupus—wait, why did the summit storm clouds flicker purple for a second? Take +2 Guts anyway.',
      },
      {
        id: 'i1_quiz_jojo',
        label: '"Enemy Stand User aura—needs a Requiem Arrow check."',
        statReward: { charm: 2 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house',
        replyText:
          'Only works if you rolled Gold Experience, smartass—otherwise it’s just an overpriced toothpick with a feather. Still, solid instincts.',
      },
    ],
  },
  {
    id: 'i2',
    speaker: 'Julia',
    speakerRole: 'Destined Stand Bearer · Basecamp Piano',
    portrait: 'julia',
    text: 'Wait—why is there a grand piano sitting on a snowy mountain trail? And why is Giorno’s theme echoing across the valley?',
    choices: [
      {
        id: 'i2_piano',
        label: 'Play the Il Vento d’Oro piano riff together',
        statReward: { charm: 2, confidantRank: 9 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house_arrow',
        replyText:
          'You know I actually play piano. Grab the left keys—hit that iconic 3:45 JoJo drop with me and let’s charge your Stand into full Overdrive!',
        rankUpLabel: 'PIANO DROP READY! Sync With Dr. House',
      },
      {
        id: 'i2_mints',
        label: 'Share emergency Chocobo mints & RE Herbs',
        statReward: { guts: 2, confidantRank: 9 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house_arrow',
        replyText:
          'Better than hospital cafeteria coffee AND green herbs combined. Now step up to the grand piano—let’s trigger your Stand Overdrive on the 3:45 drop!',
        rankUpLabel: 'PIANO DROP READY! Sync With Dr. House',
      },
      {
        id: 'i2_roast',
        label: '"I still bet you cheated at FF7 Chocobo racing."',
        statReward: { knowledge: 2, confidantRank: 9 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house_arrow',
        replyText:
          'It’s not cheating if the gold Chocobo technically consented. Show me your finger speed on this piano before the summit boss descends!',
        rankUpLabel: 'PIANO DROP READY! Sync With Dr. House',
      },
    ],
  },
];

export function createIntermissionLines(
  hasSteelBall: boolean,
  _standId: StandId
): DialogueLine[] {
  if (!hasSteelBall) {
    return INTERMISSION_LINES;
  }

  const tip = ' Ride that 130 BPM brass drop and charge your Stand into Overdrive!';

  return [
    INTERMISSION_LINES[0],
    {
      id: 'i2',
      speaker: 'Julia',
      speakerRole: 'Destined Stand Bearer · Basecamp Piano',
      portrait: 'julia',
      text: 'Wait—why is there a grand piano sitting on a snowy mountain trail blasting Dance With Steel Ball Run at 130 BPM?!',
      choices: [
        {
          id: 'i2_piano',
          label: 'Jam Dance With Steel Ball Run together!',
          statReward: { charm: 2, confidantRank: 9 },
          replySpeaker: 'Dr. Gregory House',
          replyPortrait: 'house_arrow',
          replyText: `You know I actually play piano. Grab the fret keys—${tip}`,
          rankUpLabel: 'STEEL BALL DROP READY! Sync With Dr. House',
        },
        {
          id: 'i2_mints',
          label: 'Share emergency Chocobo mints & RE Herbs',
          statReward: { guts: 2, confidantRank: 9 },
          replySpeaker: 'Dr. Gregory House',
          replyPortrait: 'house_arrow',
          replyText: `Better than hospital cafeteria coffee AND green herbs combined.${tip}`,
          rankUpLabel: 'STEEL BALL DROP READY! Sync With Dr. House',
        },
        {
          id: 'i2_roast',
          label: '"I bet Johnny’s horse still runs faster than you on that cane."',
          statReward: { knowledge: 2, confidantRank: 9 },
          replySpeaker: 'Dr. Gregory House',
          replyPortrait: 'house_arrow',
          replyText: `Low blow, rookie. Show me your finger speed on the Guitar Hero track before Sephiroth drops!${tip}`,
          rankUpLabel: 'STEEL BALL DROP READY! Sync With Dr. House',
        },
      ],
    },
  ];
}

export const SEPHIROTH_INTRO_LINES: DialogueLine[] = [
  {
    id: 'i3',
    speaker: 'One-Winged Sephiroth',
    speakerRole: 'Summit Boss · Estuans Interius',
    portrait: 'sephiroth',
    memeTag: 'ONE-WINGED ANGEL × JOJO',
    text: 'You really played Giorno’s 3:45 piano drop at full volume on my mountain?! Behold one dramatic black wing and a katana longer than a hospital bill! Show me your Overdrive, Julia!',
  },
];

export function createHospitalExitMangaPanels(
  standName: string,
  hasSteelBall = false
): MangaPanelBeat[] {
  return [
    {
      id: 'm1',
      page: 1,
      imageSrc: hasSteelBall
        ? resolveAssetUrl('src/assets/images/johnny_house_exit_doors_1796414400350.jpg')
        : resolveAssetUrl('src/assets/images/manga_exit_doors_1796407306906.jpg'),
      imageAlt:
        'Manga panel of Julia and Dr. House bursting through Princeton-Plainsboro glass doors into the snowy night',
      speaker: 'Dr. Gregory House',
      speechText:
        'Hospital discharged! Walking out against medical advice is only malpractice if you don’t have a Stand.',
      narration: 'PRINCETON-PLAINSBORO · EMERGENCY EXIT',
      sfxKana: 'バァーン!!',
      sfxMeaning: 'CRASH OPEN',
      sfxColor: '#e11d48',
    },
    {
      id: 'm2',
      page: 1,
      imageSrc: hasSteelBall
        ? resolveAssetUrl('src/assets/images/johnny_house_manga_pose_1796414395111.jpg')
        : resolveAssetUrl('src/assets/images/manga_house_pose_1796407305154.jpg'),
      imageAlt:
        'Manga close-up of Dr. House pointing his cane dramatically toward the jagged mountain summit',
      speaker: 'Dr. Gregory House',
      speechText:
        'Look up there, rookie—Mt. Differential. Whatever is hiding your birthday diagnosis is waiting at the summit.',
      sfxKana: 'ゴゴゴゴ',
      sfxMeaning: 'MENACING',
      sfxColor: '#9333ea',
    },
    {
      id: 'm3',
      page: 2,
      imageSrc: resolveAssetUrl('src/assets/images/manga_julia_stand_1796407307471.jpg'),
      imageAlt:
        'Manga dramatic low-angle pose of Julia gripping her collar with Stand energy rising behind her',
      speaker: 'Julia',
      speechText: `Yare yare daze... ${standName} is already itching for a fight. Lead the way, Doctor!`,
      narration: `STAND AWAKENED: ${standName.toUpperCase()}`,
      sfxKana: 'ドドドド',
      sfxMeaning: 'RUMBLE',
      sfxColor: '#b91c1c',
    },
    {
      id: 'm4',
      page: 2,
      imageSrc: hasSteelBall
        ? resolveAssetUrl('src/assets/images/johnny_house_mountain_walk_1796414398053.jpg')
        : resolveAssetUrl('src/assets/images/manga_mountain_walk_1796407306948.jpg'),
      imageAlt:
        'Wide JoJo-style manga panel of Julia and Dr. House walking heroically toward Mt. Differential under a crescent moon',
      speaker: 'Narrator',
      speechText:
        'Neither blizzards, questionable Vicodin mints, nor One-Winged bosses could stop the strangest differential team alive.',
      narration: 'THE BIZARRE ASCENT BEGINS',
      sfxKana: 'ズズズズ',
      sfxMeaning: 'APPROACHING',
      sfxColor: '#d97706',
    },
  ];
}

export const FINALE_INTRO_LINES: DialogueLine[] = [
  {
    id: 'f1',
    speaker: 'One-Winged Sephiroth',
    speakerRole: 'Summit Shadow Vanquished',
    portrait: 'sephiroth',
    memeTag: 'LIMIT BREAK VICTORY',
    text: 'No... defeated at the mountain summit?! Tell Cloud... I’m canceling the meteor... Happy Birthday, Julia...',
  },
  {
    id: 'f2',
    speaker: 'Dr. Gregory House',
    speakerRole: 'Attending Diagnostician · Final Check',
    portrait: 'house',
    memeTag: 'FINAL DIAGNOSIS REVEALED',
    text: 'Alright, moment of truth before we open the party room. For the official hospital record: what WAS your final diagnosis on top of Mt. Differential?',
    choices: [
      {
        id: 'f2_awesome',
        label: '"Critical levels of being genuinely awesome (and great friends)."',
        statReward: { charm: 1 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house',
        replyText:
          'Textbook diagnosis. Warm room, cake, and your sealed birthday card are waiting just inside. Go open it, Julia.',
      },
      {
        id: 'f2_lupus',
        label: '"Wait... check the chart one more time. Was it actually Lupus?"',
        statReward: { guts: 1 },
        replySpeaker: 'Dr. Gregory House',
        replyPortrait: 'house',
        replyText:
          '...I hate you so much right now. Wait—why did the summit stamp turn purple?! Fine, you unlocked the cursed Lupus birthday card. Go open it.',
        rankUpLabel: 'SECRET ENDING IX UNLOCKED: IT WAS LUPUS?!',
      },
    ],
  },
];

export function createTuckerIntroLines(
  standName: string,
  hasSteelBall: boolean
): DialogueLine[] {
  return [
    {
      id: 't1',
      speaker: 'Shou Tucker',
      speakerRole: 'Sewing-Life Alchemist · Stalking From The Annex',
      portrait: 'shou_tucker',
      memeTag: 'MENACING ゴゴゴ',
      text: 'Excuse me... Dr. House. Julia. You didn’t think you left anyone behind in Princeton-Plainsboro, did you? I followed your trail all the way out of the clinic annex.',
    },
    {
      id: 't2',
      speaker: 'Dr. Gregory House',
      speakerRole: hasSteelBall
        ? 'Attending Diagnostician · Johnny Skin'
        : 'Attending Diagnostician',
      portrait: 'house',
      memeTag: 'DIFFERENTIAL ALERT',
      text: 'Hold on—glasses, creepy polite smile, and zero sense of medical ethics? Who let the Sewing-Life Alchemist onto Mt. Differential? Wait... how can you even see Julia’s Stand?',
    },
    {
      id: 't3',
      speaker: 'Shou Tucker',
      speakerRole: 'Stand User · THE WORLD',
      portrait: 'shou_tucker',
      memeTag: 'THE WORLD · TOKI WO TOMARE',
      text: `Because I awakened a Stand of my own—THE WORLD! My State Alchemist assessment is due, and ${standName} + a human Stand User would make the greatest speaking chimera ever... just like I did with my daughter!`,
      choices: [
        {
          id: 't3_disgust',
          label: '"You’re sick. We’re putting you down right here!"',
          statReward: { guts: 2 },
          replySpeaker: 'Dr. Gregory House',
          replyPortrait: 'house_arrow',
          replyText:
            'Finally, a patient I WANT to hit with my cane. Careful, Julia—his THE WORLD freezes time and throws knives like a discount vampire. Find the gap when time stops!',
        },
        {
          id: 't3_stand',
          label: `"${standName} vs. THE WORLD? You’re gonna have a bad time."`,
          statReward: { charm: 2 },
          replySpeaker: 'Shou Tucker',
          replyPortrait: 'shou_tucker',
          replyText:
            'Heh... bold words. Why don’t you hold still inside stopped time while I prepare the transmutation circle...?',
        },
        {
          id: 't3_medical',
          label: '"Diagnosis: terminal skill issue + unforgivable malpractice."',
          statReward: { knowledge: 2 },
          replySpeaker: 'Dr. Gregory House',
          replyPortrait: 'house',
          replyText:
            'Textbook differential. Dodge his knives, survive his stopped-time gaps, and beat his guard down until your Stand can finish him for good!',
        },
      ],
    },
  ];
}

