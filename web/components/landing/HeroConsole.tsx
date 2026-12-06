export function HeroConsole() {
  return (
    <div className="relative w-full aspect-[4/5] rounded-none overflow-hidden group">
      {/* Background imaj (imite foto moun nan imaj la ak gradyan) */}
      <div className="absolute inset-0 bg-[#1A0204]">
        <div className="absolute inset-0 bg-gradient-to-tr from-craftly-red/80 via-transparent to-craftly-maroon mix-blend-overlay" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
      </div>

      {/* Ti bwat "Selected Work" anba gòch la */}
      <div className="absolute bottom-6 left-6 z-20 glass-panel p-3 rounded-md border border-white/20 flex items-center gap-3">
        <div className="w-10 h-10 bg-craftly-red rounded-sm"></div>
        <div>
          <p className="text-[10px] text-white/50 uppercase tracking-widest">Selected Work</p>
          <p className="text-xs font-bold text-white uppercase">Brand Identities</p>
        </div>
      </div>

      {/* Yon ti etwal jòn (dekorasyon) */}
      <div className="absolute top-1/2 left-6 text-craftly-neon text-4xl">✱</div>
    </div>
  );
}
