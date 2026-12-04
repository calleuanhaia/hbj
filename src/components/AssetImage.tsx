import { useState } from 'react';

export const GAME_ASSETS = {
  titleBg: '/src/assets/images/title_bg_1796331159283.jpg',
  julia: '/src/assets/images/hero_julia_1796331159475.jpg',
  house: '/assets/aistudio/image_9737f634.png',
  houseArrow: '/src/assets/images/house_stand_arrow_1796402480865.jpg',
  lupus: '/src/assets/images/boss_lupus_1796331159972.jpg',
  sephiroth: '/src/assets/images/boss_sephiroth_1796331161247.jpg',
  finaleCake: '/src/assets/images/finale_cake_1796331160738.jpg',
  mangaExitDoors: '/src/assets/images/manga_exit_doors_1796407306906.jpg',
  mangaHousePose: '/src/assets/images/manga_house_pose_1796407305154.jpg',
  mangaJuliaStand: '/src/assets/images/manga_julia_stand_1796407307471.jpg',
  mangaMountainWalk: '/src/assets/images/manga_mountain_walk_1796407306948.jpg',
  toBeContinued: '/assets/aistudio/image_b49c2024.png',
} as const;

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
