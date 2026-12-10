export function IntroShowtimeOverlay() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Left Sweeping Curtain */}
      <div className="absolute -inset-y-10 -left-16 w-[62%] bg-[#0e1016] border-r-[8px] border-[#e11d48] shadow-[16px_0_40px_rgba(225,29,72,0.45)] animate-intro-curtain-left">
        <div className="absolute inset-y-0 right-2 w-1.5 bg-[#f59e0b]" />
      </div>

      {/* Right Sweeping Curtain */}
      <div className="absolute -inset-y-10 -right-16 w-[62%] bg-[#0e1016] border-l-[8px] border-[#e11d48] shadow-[-16px_0_40px_rgba(225,29,72,0.45)] animate-intro-curtain-right">
        <div className="absolute inset-y-0 left-2 w-1.5 bg-[#f59e0b]" />
      </div>

      {/* Center Starburst & Geometric Birthday Confetti */}
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          viewBox="0 0 180 180"
          className="w-56 h-56 sm:w-72 sm:h-72 drop-shadow-[0_0_28px_rgba(250,204,21,0.75)] animate-intro-star-burst"
        >
          <path
            d="M90 10 L108 66 L166 90 L108 114 L90 170 L72 114 L14 90 L72 66 Z"
            fill="#f59e0b"
            stroke="#f8f6f0"
            strokeWidth="4"
          />
          <path
            d="M90 36 L100 76 L140 90 L100 104 L90 144 L80 104 L40 90 L80 76 Z"
            fill="#e11d48"
          />
          <circle cx="90" cy="90" r="10" fill="#f8f6f0" />
        </svg>

        {/* Radiating Confetti Diamonds */}
        <span className="absolute w-4 h-4 rotate-45 bg-[#fde047] border border-[#0e1016] animate-intro-confetti confetti-ray-1" />
        <span className="absolute w-3.5 h-3.5 rotate-45 bg-[#e11d48] border border-[#f8f6f0] animate-intro-confetti confetti-ray-2" />
        <span className="absolute w-4 h-4 rotate-45 bg-[#38bdf8] border border-[#0e1016] animate-intro-confetti confetti-ray-3" />
        <span className="absolute w-3.5 h-3.5 rotate-45 bg-[#fde047] border border-[#0e1016] animate-intro-confetti confetti-ray-4" />
        <span className="absolute w-4 h-4 rotate-45 bg-[#fda4af] border border-[#0e1016] animate-intro-confetti confetti-ray-5" />
        <span className="absolute w-3.5 h-3.5 rotate-45 bg-[#f59e0b] border border-[#f8f6f0] animate-intro-confetti confetti-ray-6" />
        <span className="absolute w-4 h-4 rotate-45 bg-[#4ade80] border border-[#0e1016] animate-intro-confetti confetti-ray-7" />
        <span className="absolute w-3.5 h-3.5 rotate-45 bg-[#e11d48] border border-[#f8f6f0] animate-intro-confetti confetti-ray-8" />
      </div>

      {/* Slanted Persona Cut-In Ribbon */}
      <div className="absolute inset-0 flex items-center justify-center px-4">
        <div className="animate-intro-slash-banner max-w-2xl w-full bg-[#e11d48] border-4 border-[#f8f6f0] shadow-[10px_10px_0px_#0e1016] px-6 py-4 sm:px-10 sm:py-5 text-center">
          <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-[0.28em] text-[#fde047]">
            Act I · Princeton-Plainsboro ER
          </p>
          <p className="font-display text-3xl sm:text-5xl font-extrabold italic uppercase tracking-wider text-[#f8f6f0] drop-shadow-[3px_3px_0px_#0e1016] mt-0.5">
            Curtain Up · Showtime!
          </p>
          <p className="inline-block mt-2 px-3 py-0.5 bg-[#0e1016] border border-[#f59e0b] font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#f8f6f0]">
            The Phantom Birthday Diagnosis
          </p>
        </div>
      </div>
    </div>
  );
}
