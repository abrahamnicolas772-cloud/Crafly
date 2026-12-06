"use client";

export function ProductMotion() {
  return (
    <div className="relative w-full h-full bg-[#1A0204] flex items-center justify-center overflow-hidden">
      {/* Background Pattern (Ti griy) */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:20px_20px]" />

      {/* T-shirt (Imaj SVG senp) */}
      <div className="relative z-10 w-32 h-32 md:w-40 md:h-40 animate-float">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full text-white/90 drop-shadow-2xl">
          <path d="M20.38 3.46L16 2C16 2 14.5 3.5 12 3.5C9.5 3.5 8 2 8 2L3.62 3.46C2.66 3.76 2 4.66 2 5.66V10C2 11.1 2.9 12 4 12H6V21C6 21.55 6.45 22 7 22H17C17.55 22 18 21.55 18 21V12H20C21.1 12 22 11.1 22 10V5.66C22 4.66 21.34 3.76 20.38 3.46Z" fill="currentColor"/>
        </svg>
        {/* Ti Logo a ki parèt epi disparèt sou mayo a */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-craftly-neon rounded-full flex items-center justify-center animate-pulse-slow">
          <span className="text-black font-black text-xs">C</span>
        </div>
      </div>

      {/* Wotè "Live Preview" ak ti pwen wouj k ap bat */}
      <div className="absolute bottom-4 left-4 flex items-center gap-2 z-20">
        <div className="w-2 h-2 rounded-full bg-craftly-red animate-ping" />
        <span className="text-[10px] text-white/60 uppercase tracking-widest font-mono">Live Preview</span>
      </div>

    </div>
  );
}
