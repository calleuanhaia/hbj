import { getStandDefinition } from '../game/combatEngine';
import { StandId } from '../game/types';

interface StandArtworkProps {
  standId: StandId;
  className?: string;
  overdrive?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function getStandRushWord(standId: StandId): string {
  switch (standId) {
    case 'star_platinum':
      return 'ORA!';
    case 'magicians_red':
      return 'BURN!';
    case 'crazy_diamond':
      return 'DORA!';
    case 'gold_experience':
    case 'gold_experience_requiem':
      return 'MUDA!';
    case 'sticky_fingers':
      return 'ARI!';
    case 'silver_chariot':
      return 'HORA!';
    case 'tusk':
      return 'CHUMIMIN!';
    case 'tusk_act_4':
      return 'ORA! CHUMIMIN!';
    case 'ball_breaker':
      return 'NYO-HO!';
    case 'd4c':
      return 'DOJYAAN!';
    case 'd4c_love_train':
      return 'DOJYAAN~!!';
    case 'scary_monsters':
      return 'USHAA!';
    case 'mandom':
      return 'BANG!';
    case 'the_world_sbr':
      return 'MUDA!';
  }
}

export function StandArtwork({
  standId,
  className = '',
  overdrive = false,
  size = 'md',
}: StandArtworkProps) {
  const stand = getStandDefinition(standId);
  const isEvolved =
    standId === 'gold_experience_requiem' ||
    standId === 'tusk_act_4' ||
    standId === 'd4c_love_train';
  const showAura = overdrive || isEvolved;

  return (
    <div
      data-stand-artwork={standId}
      className={`relative select-none flex items-center justify-center overflow-hidden ${className}`}
    >
      {/* Ambient Radial Aura */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: showAura
            ? `radial-gradient(circle at 50% 45%, ${stand.accentColor}55 0%, ${stand.accentColor}1c 48%, transparent 76%)`
            : `radial-gradient(circle at 50% 48%, ${stand.accentColor}38 0%, transparent 72%)`,
        }}
      />

      {/* JoJo Menacing Kanji Watermark */}
      {size !== 'sm' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 right-2 font-display text-sm font-black tracking-widest opacity-80"
          style={{ color: stand.accentColor }}
        >
          ゴゴゴ
        </span>
      )}

      <svg
        viewBox="0 0 180 180"
        className={`relative z-10 w-full h-full ${
          showAura ? 'animate-persona-float' : ''
        }`}
        aria-label={`${stand.name} Stand illustration`}
      >
        {/* Outer Destiny / Spin Ring */}
        {isEvolved && (
          <circle
            cx="90"
            cy="90"
            r="76"
            fill="none"
            stroke={
              standId === 'tusk_act_4' || standId === 'd4c_love_train'
                ? '#facc15'
                : '#fbbf24'
            }
            strokeWidth="2.5"
            strokeDasharray="10 6"
            opacity="0.85"
          />
        )}
        {overdrive && !isEvolved && (
          <circle
            cx="90"
            cy="90"
            r="72"
            fill="none"
            stroke={stand.accentColor}
            strokeWidth="2"
            strokeDasharray="6 6"
            opacity="0.65"
          />
        )}

        {/* STAR PLATINUM */}
        {standId === 'star_platinum' && (
          <g>
            {/* Flowing dark violet hair & scarf */}
            <path
              d="M50 75 L34 38 L58 46 L68 24 L82 40 L96 20 L108 42 L128 32 L120 62 L138 78 L120 88 Z"
              fill="#312e81"
              stroke="#38bdf8"
              strokeWidth="2.5"
            />
            {/* Shoulders & Scarf */}
            <path
              d="M28 164 L44 106 L68 96 L112 96 L136 106 L152 164 Z"
              fill="#4338ca"
              stroke="#38bdf8"
              strokeWidth="2.5"
            />
            <path
              d="M52 102 L90 120 L128 102 L120 122 L90 132 L60 122 Z"
              fill="#f59e0b"
              stroke="#0e1016"
              strokeWidth="2"
            />
            {/* Head & Visor */}
            <path
              d="M66 56 L114 56 L110 98 L90 106 L70 98 Z"
              fill="#818cf8"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            <polygon points="72,72 86,76 74,80" fill="#fde047" />
            <polygon points="108,72 94,76 106,80" fill="#fde047" />
            {/* Forehead Star */}
            <polygon
              points="90,46 94,55 103,55 96,60 99,69 90,64 81,69 84,60 77,55 86,55"
              fill="#facc15"
              stroke="#0e1016"
              strokeWidth="1.5"
            />
            {/* Lightning Punch Aura */}
            <polygon points="22,126 42,118 35,134 52,132 28,150" fill="#38bdf8" />
            <polygon points="158,126 138,118 145,134 128,132 152,150" fill="#38bdf8" />
          </g>
        )}

        {/* MAGICIAN'S RED */}
        {standId === 'magicians_red' && (
          <g>
            {/* Blazing Wing Flames */}
            <path
              d="M90 20 C60 40 30 70 24 126 C48 112 62 120 66 154 L114 154 C118 120 132 112 156 126 C150 70 120 40 90 20 Z"
              fill="#e11d48"
              stroke="#facc15"
              strokeWidth="2.5"
            />
            {/* Muscular Torso */}
            <path
              d="M46 164 L58 106 L122 106 L134 164 Z"
              fill="#9f1239"
              stroke="#fb7185"
              strokeWidth="2.5"
            />
            {/* Phoenix Crest & Beak */}
            <path
              d="M62 56 L78 24 L92 44 L106 20 L118 58 L112 96 L90 108 L68 96 Z"
              fill="#fb7185"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            <polygon points="82,76 98,76 90,94" fill="#facc15" stroke="#0e1016" strokeWidth="2" />
            <circle cx="77" cy="68" r="4" fill="#fde047" />
            <circle cx="103" cy="68" r="4" fill="#fde047" />
            {/* Ankh Emblem */}
            <circle cx="90" cy="126" r="8" fill="none" stroke="#facc15" strokeWidth="3" />
            <line x1="90" y1="134" x2="90" y2="152" stroke="#facc15" strokeWidth="3" />
            <line x1="80" y1="142" x2="100" y2="142" stroke="#facc15" strokeWidth="3" />
          </g>
        )}

        {/* CRAZY DIAMOND */}
        {standId === 'crazy_diamond' && (
          <g>
            {/* Armored Shoulders */}
            <path
              d="M32 164 L48 106 L132 106 L148 164 Z"
              fill="#38bdf8"
              stroke="#f472b6"
              strokeWidth="2.5"
            />
            {/* Chest Heart Armor */}
            <path
              d="M90 144 L70 124 C64 116 74 106 90 118 C106 106 116 116 110 124 Z"
              fill="#f472b6"
              stroke="#0e1016"
              strokeWidth="2"
            />
            {/* Sleek Helmet */}
            <path
              d="M66 44 L78 30 L102 30 L114 44 L112 96 L90 104 L68 96 Z"
              fill="#f9a8d4"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            {/* Forehead Heart Crest */}
            <path
              d="M90 62 L78 48 C74 42 82 36 90 44 C98 36 106 42 102 48 Z"
              fill="#34d399"
              stroke="#0e1016"
              strokeWidth="2"
            />
            <polygon points="73,72 86,74 75,79" fill="#34d399" />
            <polygon points="107,72 94,74 105,79" fill="#34d399" />
            {/* Restoration Sparkles */}
            <polygon points="34,70 38,60 42,70 52,74 42,78 38,88 34,78 24,74" fill="#34d399" />
            <polygon points="142,58 145,50 148,58 156,61 148,64 145,72 142,64 134,61" fill="#f472b6" />
          </g>
        )}

        {/* GOLD EXPERIENCE */}
        {standId === 'gold_experience' && (
          <g>
            {/* Golden Torso & Winged Collar */}
            <path
              d="M36 164 L50 104 L74 96 L106 96 L130 104 L144 164 Z"
              fill="#f59e0b"
              stroke="#fef08a"
              strokeWidth="2.5"
            />
            <polygon points="48,104 68,88 74,116" fill="#fde047" stroke="#0e1016" strokeWidth="2" />
            <polygon points="132,104 112,88 106,116" fill="#fde047" stroke="#0e1016" strokeWidth="2" />
            {/* Crowned Head */}
            <path
              d="M68 50 L80 34 L100 34 L112 50 L108 96 L90 104 L72 96 Z"
              fill="#fbbf24"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            {/* Ladybug Emblem */}
            <circle cx="90" cy="126" r="10" fill="#e11d48" stroke="#0e1016" strokeWidth="2" />
            <line x1="90" y1="116" x2="90" y2="136" stroke="#0e1016" strokeWidth="2" />
            <circle cx="86" cy="124" r="2" fill="#0e1016" />
            <circle cx="94" cy="128" r="2" fill="#0e1016" />
            {/* Eyes */}
            <polygon points="74,70 86,74 76,78" fill="#10b981" />
            <polygon points="106,70 94,74 104,78" fill="#10b981" />
          </g>
        )}

        {/* GOLD EXPERIENCE REQUIEM */}
        {standId === 'gold_experience_requiem' && (
          <g>
            {/* Radiant Golden Rays */}
            <polygon points="90,14 98,42 82,42" fill="#facc15" />
            <polygon points="24,52 50,64 40,76" fill="#facc15" />
            <polygon points="156,52 130,64 140,76" fill="#facc15" />
            {/* Evolved Winged Shoulders */}
            <path
              d="M28 164 L44 100 L90 92 L136 100 L152 164 Z"
              fill="#facc15"
              stroke="#e11d48"
              strokeWidth="2.5"
            />
            {/* Arrow Crown Helm */}
            <path
              d="M64 52 L74 26 L90 18 L106 26 L116 52 L110 98 L90 108 L70 98 Z"
              fill="#fef08a"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            {/* Third Eye Requiem Crest */}
            <circle cx="90" cy="54" r="9" fill="#e11d48" stroke="#0e1016" strokeWidth="2" />
            <circle cx="90" cy="54" r="4" fill="#f8fafc" />
            <polygon points="73,74 86,78 75,82" fill="#e11d48" />
            <polygon points="107,74 94,78 105,82" fill="#e11d48" />
            {/* Scorpion / Beetle Chest Emblem */}
            <polygon
              points="90,112 104,128 90,148 76,128"
              fill="#e11d48"
              stroke="#0e1016"
              strokeWidth="2"
            />
          </g>
        )}

        {/* STICKY FINGERS */}
        {standId === 'sticky_fingers' && (
          <g>
            <path
              d="M34 164 L48 104 L132 104 L146 164 Z"
              fill="#2563eb"
              stroke="#f8fafc"
              strokeWidth="2.5"
            />
            <path
              d="M66 44 L90 30 L114 44 L110 96 L90 106 L70 96 Z"
              fill="#f8fafc"
              stroke="#1d4ed8"
              strokeWidth="2.5"
            />
            {/* Vertical Center Zipper */}
            <line x1="90" y1="30" x2="90" y2="160" stroke="#facc15" strokeWidth="5" strokeDasharray="5 4" />
            <polygon points="84,96 96,96 93,112 87,112" fill="#facc15" stroke="#0e1016" strokeWidth="2" />
            {/* Visor */}
            <rect x="70" y="64" width="40" height="10" rx="3" fill="#1e3a8a" stroke="#facc15" strokeWidth="1.5" />
          </g>
        )}

        {/* SILVER CHARIOT */}
        {standId === 'silver_chariot' && (
          <g>
            {/* Crossed Rapiers Behind */}
            <line x1="24" y1="34" x2="156" y2="150" stroke="#e2e8f0" strokeWidth="5" />
            <line x1="156" y1="34" x2="24" y2="150" stroke="#e2e8f0" strokeWidth="5" />
            {/* Armored Torso */}
            <path
              d="M40 164 L54 106 L126 106 L140 164 Z"
              fill="#94a3b8"
              stroke="#f8fafc"
              strokeWidth="2.5"
            />
            {/* Knight Visor Helmet */}
            <path
              d="M74 20 L90 14 L106 20 L110 56 L104 98 L90 108 L76 98 L70 56 Z"
              fill="#cbd5e1"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            <polygon points="72,66 108,66 104,76 76,76" fill="#0f172a" />
            <circle cx="82" cy="71" r="2.5" fill="#facc15" />
            <circle cx="98" cy="71" r="2.5" fill="#facc15" />
          </g>
        )}

        {/* TUSK (ACT 1-3) */}
        {standId === 'tusk' && (
          <g>
            {/* Pink Starry Silhouette */}
            <path
              d="M52 140 C40 104 54 58 90 52 C126 58 140 104 128 140 C114 156 66 156 52 140 Z"
              fill="#f472b6"
              stroke="#facc15"
              strokeWidth="3"
            />
            {/* Cute Ears / Horns */}
            <polygon points="62,62 46,32 76,52" fill="#f472b6" stroke="#0e1016" strokeWidth="2.5" />
            <polygon points="118,62 134,32 104,52" fill="#f472b6" stroke="#0e1016" strokeWidth="2.5" />
            {/* Visor & Golden Star */}
            <rect x="64" y="72" width="52" height="18" rx="8" fill="#0e1016" stroke="#facc15" strokeWidth="2" />
            <circle cx="78" cy="81" r="4" fill="#38bdf8" />
            <circle cx="102" cy="81" r="4" fill="#38bdf8" />
            {/* Spinning Golden Spiral Emblem */}
            <polygon
              points="90,100 95,112 108,112 97,120 101,132 90,124 79,132 83,120 72,112 85,112"
              fill="#facc15"
              stroke="#0e1016"
              strokeWidth="2"
            />
            {/* Nail Bullet Sparks */}
            <polygon points="24,96 44,90 40,104" fill="#38bdf8" />
            <polygon points="156,96 136,90 140,104" fill="#38bdf8" />
          </g>
        )}

        {/* TUSK ACT 4 (EVOLVED INFINITE ROTATION!) */}
        {standId === 'tusk_act_4' && (
          <g>
            {/* Infinite Golden Spin Orbiting Stars */}
            <polygon
              points="30,36 34,44 42,44 36,49 38,57 30,52 22,57 24,49 18,44 26,44"
              fill="#facc15"
            />
            <polygon
              points="150,36 154,44 162,44 156,49 158,57 150,52 142,57 144,49 138,44 146,44"
              fill="#facc15"
            />
            {/* Broad Curtain-Fringed Shoulders & Body */}
            <path
              d="M22 166 L36 92 L144 92 L158 166 Z"
              fill="#ec4899"
              stroke="#facc15"
              strokeWidth="3"
            />
            {/* Vertical Golden Curtain Fringes */}
            <line x1="48" y1="104" x2="42" y2="164" stroke="#facc15" strokeWidth="3.5" />
            <line x1="68" y1="104" x2="64" y2="164" stroke="#facc15" strokeWidth="3.5" />
            <line x1="112" y1="104" x2="116" y2="164" stroke="#facc15" strokeWidth="3.5" />
            <line x1="132" y1="104" x2="138" y2="164" stroke="#facc15" strokeWidth="3.5" />
            {/* Massive Horned Helm & Horseshoe Crest */}
            <path
              d="M54 54 L44 24 L76 42 L104 42 L136 24 L126 54 L120 96 L90 106 L60 96 Z"
              fill="#f472b6"
              stroke="#0e1016"
              strokeWidth="3"
            />
            <path
              d="M76 34 C72 54 108 54 104 34"
              fill="none"
              stroke="#facc15"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Glowing Act 4 Eyes */}
            <rect x="64" y="64" width="52" height="14" rx="4" fill="#0e1016" />
            <circle cx="77" cy="71" r="4.5" fill="#facc15" />
            <circle cx="103" cy="71" r="4.5" fill="#facc15" />
            {/* Chest Infinite Star */}
            <polygon
              points="90,104 97,120 114,120 100,130 105,146 90,136 75,146 80,130 66,120 83,120"
              fill="#facc15"
              stroke="#0e1016"
              strokeWidth="2"
            />
          </g>
        )}

        {/* BALL BREAKER */}
        {standId === 'ball_breaker' && (
          <g>
            {/* Golden Ratio Grid Sphere Backdrop */}
            <circle cx="90" cy="90" r="64" fill="none" stroke="#22c55e" strokeWidth="2.5" opacity="0.55" />
            <ellipse cx="90" cy="90" rx="64" ry="26" fill="none" stroke="#fde047" strokeWidth="2" opacity="0.6" />
            <path
              d="M36 164 L52 104 L128 104 L144 164 Z"
              fill="#15803d"
              stroke="#4ade80"
              strokeWidth="2.5"
            />
            {/* Executioner Crown & Eyes */}
            <path
              d="M66 50 L90 28 L114 50 L110 96 L90 104 L70 96 Z"
              fill="#22c55e"
              stroke="#052e16"
              strokeWidth="2.5"
            />
            <circle cx="79" cy="70" r="5" fill="#fde047" />
            <circle cx="101" cy="70" r="5" fill="#fde047" />
            {/* Orbiting Steel Balls */}
            <circle cx="34" cy="116" r="14" fill="#16a34a" stroke="#fde047" strokeWidth="2.5" />
            <circle cx="146" cy="116" r="14" fill="#16a34a" stroke="#fde047" strokeWidth="2.5" />
          </g>
        )}

        {/* D4C */}
        {standId === 'd4c' && (
          <g>
            {/* Parallel Dimension Flag Split Panels */}
            <rect x="24" y="28" width="42" height="128" fill="#1e293b" stroke="#f472b6" strokeWidth="2" opacity="0.7" />
            <rect x="114" y="28" width="42" height="128" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" opacity="0.7" />
            {/* Bunny Ears */}
            <path d="M68 62 L58 14 L78 24 L82 60 Z" fill="#38bdf8" stroke="#0e1016" strokeWidth="2.5" />
            <path d="M112 62 L122 14 L102 24 L98 60 Z" fill="#f472b6" stroke="#0e1016" strokeWidth="2.5" />
            {/* Head & Torso */}
            <path
              d="M42 164 L54 104 L126 104 L138 164 Z"
              fill="#38bdf8"
              stroke="#f472b6"
              strokeWidth="2.5"
            />
            <path
              d="M68 54 L112 54 L108 98 L90 106 L72 98 Z"
              fill="#7dd3fc"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            <polygon points="75,72 86,74 76,80" fill="#facc15" />
            <polygon points="105,72 94,74 104,80" fill="#facc15" />
          </g>
        )}

        {/* D4C: LOVE TRAIN (SAINT'S CORPSE EVOLUTION) */}
        {standId === 'd4c_love_train' && (
          <g>
            {/* Golden Fortune Light Curtain Beams */}
            <line x1="34" y1="16" x2="34" y2="164" stroke="#facc15" strokeWidth="4" opacity="0.85" />
            <line x1="48" y1="22" x2="48" y2="158" stroke="#fef08a" strokeWidth="2" opacity="0.7" />
            <line x1="146" y1="16" x2="146" y2="164" stroke="#facc15" strokeWidth="4" opacity="0.85" />
            <line x1="132" y1="22" x2="132" y2="158" stroke="#fef08a" strokeWidth="2" opacity="0.7" />
            <rect x="52" y="20" width="76" height="140" fill="#facc15" fillOpacity="0.14" />
            {/* Radiant Crowned Bunny Ears */}
            <path d="M68 62 L56 12 L78 22 L82 60 Z" fill="#7dd3fc" stroke="#facc15" strokeWidth="2.5" />
            <path d="M112 62 L124 12 L102 22 L98 60 Z" fill="#f9a8d4" stroke="#facc15" strokeWidth="2.5" />
            {/* Armored Light-Gap Shoulders & Torso */}
            <path
              d="M34 164 L48 102 L132 102 L146 164 Z"
              fill="#38bdf8"
              stroke="#facc15"
              strokeWidth="3"
            />
            <polygon
              points="90,110 102,126 90,146 78,126"
              fill="#facc15"
              stroke="#0e1016"
              strokeWidth="2"
            />
            {/* Head */}
            <path
              d="M66 52 L114 52 L110 98 L90 108 L70 98 Z"
              fill="#bae6fd"
              stroke="#facc15"
              strokeWidth="2.5"
            />
            <polygon points="75,72 87,74 76,81" fill="#facc15" />
            <polygon points="105,72 93,74 104,81" fill="#facc15" />
            {/* Sacred Corpse Halo */}
            <circle cx="90" cy="40" r="7" fill="#facc15" stroke="#0e1016" strokeWidth="2" />
          </g>
        )}

        {/* SCARY MONSTERS */}
        {standId === 'scary_monsters' && (
          <g>
            {/* Raptor Tail & Spine */}
            <path
              d="M28 142 C40 120 56 122 72 134 L126 164 L42 164 Z"
              fill="#4d7c0f"
              stroke="#a3e635"
              strokeWidth="2.5"
            />
            {/* Snarling Raptor Head */}
            <path
              d="M60 54 L138 44 L148 64 L106 76 L138 86 L128 100 L72 96 L56 80 Z"
              fill="#84cc16"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            <circle cx="88" cy="58" r="5" fill="#e11d48" />
            {/* Sharp Teeth */}
            <polygon points="106,74 112,84 118,73" fill="#ffffff" />
            <polygon points="120,71 126,82 132,69" fill="#ffffff" />
            {/* Slashing Claws */}
            <line x1="128" y1="112" x2="160" y2="132" stroke="#facc15" strokeWidth="4" />
            <line x1="122" y1="122" x2="154" y2="144" stroke="#facc15" strokeWidth="4" />
          </g>
        )}

        {/* MANDOM */}
        {standId === 'mandom' && (
          <g>
            {/* Pocket Watch Dial Aura */}
            <circle cx="90" cy="88" r="58" fill="#451a03" stroke="#f59e0b" strokeWidth="4" />
            <circle cx="90" cy="88" r="46" fill="#0e1016" stroke="#fde047" strokeWidth="2" strokeDasharray="4 8" />
            {/* Clock Hands (6 Seconds Rewind) */}
            <line x1="90" y1="88" x2="90" y2="52" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="90" y1="88" x2="116" y2="98" stroke="#fb7185" strokeWidth="3.5" strokeLinecap="round" />
            {/* Horned Spectral Silhouette */}
            <path
              d="M66 64 L44 36 L74 52 L106 52 L136 36 L114 64 L112 104 L90 114 L68 104 Z"
              fill="#f59e0b"
              fillOpacity="0.88"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            <circle cx="79" cy="76" r="4" fill="#38bdf8" />
            <circle cx="101" cy="76" r="4" fill="#38bdf8" />
          </g>
        )}

        {/* THE WORLD (HIGH VOLTAGE) */}
        {standId === 'the_world_sbr' && (
          <g>
            {/* Orbiting Throwing Knives */}
            <polygon points="24,48 44,58 28,64" fill="#e2e8f0" stroke="#0e1016" strokeWidth="1.5" />
            <polygon points="156,48 136,58 152,64" fill="#e2e8f0" stroke="#0e1016" strokeWidth="1.5" />
            <polygon points="22,108 44,104 34,118" fill="#e2e8f0" stroke="#0e1016" strokeWidth="1.5" />
            <polygon points="158,108 136,104 146,118" fill="#e2e8f0" stroke="#0e1016" strokeWidth="1.5" />
            {/* Golden Armored Shoulders */}
            <path
              d="M32 164 L46 102 L134 102 L148 164 Z"
              fill="#eab308"
              stroke="#fde047"
              strokeWidth="2.5"
            />
            {/* Iconic Triangular Scuba Crown */}
            <path
              d="M64 46 L74 20 L106 20 L116 46 L110 98 L90 108 L70 98 Z"
              fill="#facc15"
              stroke="#0e1016"
              strokeWidth="2.5"
            />
            <polygon points="74,64 88,68 76,74" fill="#e11d48" />
            <polygon points="106,64 92,68 104,74" fill="#e11d48" />
            {/* Chest Heart Belt */}
            <path
              d="M90 138 L78 126 C74 120 82 114 90 120 C98 114 106 120 102 126 Z"
              fill="#10b981"
              stroke="#0e1016"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
