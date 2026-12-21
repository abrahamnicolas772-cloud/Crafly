import { PRODUCT_MOCKUPS } from "@/lib/mock-merchant";

export function PlatformOverview() {
  const stats = [
    [String(PRODUCT_MOCKUPS.length), "Product mockup types"],
    ["3", "Marketplace channels"],
    ["1", "Personalization workspace"],
  ];
  // Illustrative marketplace routes on the Natural Earth geographic basemap.
  const nodes = [[210,109],[347,71],[378,95],[526,115],[272,180],[612,218]];
  return <section id="platform-overview" className="px-5 py-20">
    <div className="mx-auto max-w-[1120px]">
      <div className="mb-9 text-center">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">CustomifyPro at a glance</h2>
        <p className="mt-3 text-sm text-emerald-100/70">A workspace for personalized products and online marketplace workflows.</p>
      </div>
      <div className="grid gap-5 overflow-hidden rounded-[28px] border border-emerald-300/25 bg-[#062419] p-5 shadow-[0_16px_60px_-25px_#10b98166] sm:p-8 md:grid-cols-[220px_1fr]">
        <div className="grid content-center gap-5 sm:grid-cols-3 md:grid-cols-1">{stats.map(([value, label]) => <div key={label} className="border-t border-emerald-300/25 pt-3">
          <p className="text-4xl font-semibold text-emerald-300">{value}</p><p className="mt-1 text-sm text-white/70">{label}</p>
        </div>)}</div>
        <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-emerald-300/20 bg-[radial-gradient(ellipse_at_center,#115437,#041c14_80%)]">
          <div aria-hidden="true" className="absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(#35b87b33 1px, transparent 1px), linear-gradient(90deg,#35b87b33 1px, transparent 1px)", backgroundSize:"28px 28px"}} />
          <span className="absolute left-4 top-4 text-[10px] font-medium uppercase tracking-[.22em] text-emerald-200/70">Global overview</span>
          <svg viewBox="0 0 720 310" className="relative w-full" role="img" aria-label="Flat world map based on Natural Earth geography with illustrative connection routes">
            <image href="/world-natural-earth.svg" width="720" height="310"/>
            <g fill="none" stroke="#a7f3c1" strokeWidth="1.5" strokeDasharray="4 5" opacity=".85">
              <path d="M210 109 Q270 30 347 71 Q370 65 378 95 M378 95 Q460 56 526 115 M210 109 Q235 130 272 180 M526 115 Q590 138 612 218"/>
            </g>
            {nodes.map(([x,y]) => <g key={x}><circle cx={x} cy={y} r="7" fill="#4ade80" opacity=".3"/><circle cx={x} cy={y} r="3" fill="#d1ffe4"/></g>)}
          </svg>
          <a href="https://www.naturalearthdata.com/" className="absolute bottom-2 right-3 text-[9px] text-emerald-100/60">Map: Natural Earth</a>
        </div>
      </div>
    </div>
  </section>;
}
