import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../game/assetUrl';

export const GAME_ASSETS = {
  titleBg: resolveAssetUrl('src/assets/images/title_bg_1796331159283.jpg'),
  julia: resolveAssetUrl('src/assets/images/hero_julia_1796331159475.jpg'),
  house: resolveAssetUrl('assets/aistudio/image_9737f634.png'),
  houseArrow: resolveAssetUrl('src/assets/images/house_stand_arrow_1796402480865.jpg'),
  lupus: resolveAssetUrl('src/assets/images/boss_lupus_1796331159972.jpg'),
  sephiroth: resolveAssetUrl('src/assets/images/boss_sephiroth_1796331161247.jpg'),
  finaleCake: resolveAssetUrl('src/assets/images/finale_cake_1796331160738.jpg'),
  mangaExitDoors: resolveAssetUrl('src/assets/images/manga_exit_doors_1796407306906.jpg'),
  mangaHousePose: resolveAssetUrl('src/assets/images/manga_house_pose_1796407305154.jpg'),
  mangaJuliaStand: resolveAssetUrl('src/assets/images/manga_julia_stand_1796407307471.jpg'),
  mangaMountainWalk: resolveAssetUrl('src/assets/images/manga_mountain_walk_1796407306948.jpg'),
  toBeContinued: resolveAssetUrl('assets/aistudio/image_b49c2024.png'),
  foremanCalm: resolveAssetUrl('src/assets/images/foreman_calm_1796412617561.jpg'),
  foremanSweat: resolveAssetUrl('src/assets/images/foreman_sweat_1796412617227.jpg'),
  foremanNani: resolveAssetUrl('src/assets/images/foreman_nani_1796412620115.jpg'),
  foremanBreak: resolveAssetUrl('src/assets/images/foreman_break_1796412618834.jpg'),
  houseSmugTwist: resolveAssetUrl('src/assets/images/house_smug_twist_1796413024770.jpg'),
  houseSmugArrow: resolveAssetUrl('src/assets/images/house_smug_arrow_1796413024412.jpg'),
  // Johnny Joestar Steel Ball Run Skins for Dr. House
  houseJohnny: resolveAssetUrl('assets/aistudio/image_f3f372fb.png'),
  houseJohnnyArrow: resolveAssetUrl('src/assets/images/johnny_house_arrow_draw_1796414396673.jpg'),
  houseJohnnySmugArrow: resolveAssetUrl('src/assets/images/johnny_house_smug_arrow_1796414395345.jpg'),
  houseJohnnySmugTwist: resolveAssetUrl('src/assets/images/johnny_house_smug_twist_1796414396202.jpg'),
  mangaHouseJohnnyPose: resolveAssetUrl('src/assets/images/johnny_house_manga_pose_1796414395111.jpg'),
  mangaExitDoorsJohnny: resolveAssetUrl('src/assets/images/johnny_house_exit_doors_1796414400350.jpg'),
  mangaMountainWalkJohnny: resolveAssetUrl('src/assets/images/johnny_house_mountain_walk_1796414398053.jpg'),
  // Retro Console Characters & Clinic Annex Patrol Enemy
  retroMario: resolveAssetUrl('src/assets/images/retro_mario_nes_1796667106492.jpg'),
  retroYoshi: resolveAssetUrl('src/assets/images/retro_yoshi_snes_1796667105353.jpg'),
  retroSonic: resolveAssetUrl('src/assets/images/retro_sonic_md_1796667106471.jpg'),
  retroMakoto: resolveAssetUrl('src/assets/images/retro_makoto_ps2_1796667106737.jpg'),
  retroCj: resolveAssetUrl('src/assets/images/retro_cj_ps2_1796667106076.jpg'),
  retroAnnexEnemy: resolveAssetUrl('src/assets/images/retro_annex_enemy_1796667106653.jpg'),
  // Dr. Bowser Medical Boss & Scribbled Hospital Title Clipboard
  drBowserDoc: resolveAssetUrl('src/assets/images/dr_bowser_doc_1796668444341.jpg'),
  drBowserScribble: resolveAssetUrl('src/assets/images/dr_bowser_scribble_1796668444390.jpg'),
  cheatActivatedBanner: resolveAssetUrl('assets/cheat_activated_banner.png'),
  shouTucker: resolveAssetUrl('assets/aistudio/image_e421a36e.png'),
} as const;

export type HouseSkinSlot =
  | 'house'
  | 'houseArrow'
  | 'houseSmugArrow'
  | 'houseSmugTwist'
  | 'mangaHousePose'
  | 'mangaExitDoors'
  | 'mangaMountainWalk';

export function getHouseAsset(
  slot: HouseSkinSlot,
  hasSteelBall: boolean
): string {
  if (!hasSteelBall) {
    return GAME_ASSETS[slot];
  }
  switch (slot) {
    case 'house':
      return GAME_ASSETS.houseJohnny;
    case 'houseArrow':
      return GAME_ASSETS.houseJohnnyArrow;
    case 'houseSmugArrow':
      return GAME_ASSETS.houseJohnnySmugArrow;
    case 'houseSmugTwist':
      return GAME_ASSETS.houseJohnnySmugTwist;
    case 'mangaHousePose':
      return GAME_ASSETS.mangaHouseJohnnyPose;
    case 'mangaExitDoors':
      return GAME_ASSETS.mangaExitDoorsJohnny;
    case 'mangaMountainWalk':
      return GAME_ASSETS.mangaMountainWalkJohnny;
  }
}

interface AssetImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function AssetImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'Arcana Visual',
}: AssetImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1d2230] via-[#131620] to-[#28121b] text-[#f8f6f0] p-4 ${className}`}
      >
        <svg
          viewBox="0 0 48 48"
          className="w-10 h-10 text-[#f59e0b] mb-2"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M24 4L29 19L44 24L29 29L24 44L19 29L4 24L19 19L24 4Z"
            stroke="currentColor"
            strokeWidth="2.5"
            fill="rgba(225,29,72,0.2)"
          />
        </svg>
        <span className="font-display text-sm tracking-wider uppercase text-[#cbd5e1]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
