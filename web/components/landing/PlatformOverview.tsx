import { PRODUCT_MOCKUPS } from "@/lib/mock-merchant";

export function PlatformOverview() {
  const stats = [
    ["200+", "Orders"],
    ["100+", "People served"],
    ["5", "Countries served"],
    [String(PRODUCT_MOCKUPS.length), "Product mockup types"],
  ];
  // Illustrative regional markers; exact service locations have not been supplied.
  const connectionPoints = [[120, 86], [160, 98], [183, 110], [195, 134], [207, 148]];
  return <section id="platform-overview" className="px-5 py-20">
    <div className="mx-auto max-w-[1120px]">
      <div className="mb-9 text-center">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">CustomifyPro at a glance</h2>
        <p className="mt-3 text-sm text-emerald-100/70">Serving personalized product creators across North and Central America.</p>
      </div>
      <div className="grid gap-5 overflow-hidden rounded-[28px] border border-emerald-300/25 bg-[#062419] p-5 shadow-[0_16px_60px_-25px_#10b98166] sm:p-8 md:grid-cols-[220px_1fr]">
        <div className="grid content-center gap-5 sm:grid-cols-3 md:grid-cols-1">{stats.map(([value, label]) => <div key={label} className="border-t border-emerald-300/25 pt-3">
          <p className="text-4xl font-semibold text-emerald-300">{value}</p><p className="mt-1 text-sm text-white/70">{label}</p>
        </div>)}</div>
        <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-emerald-300/20 bg-[radial-gradient(ellipse_at_center,#115437,#041c14_80%)]">
          <div aria-hidden="true" className="absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(#35b87b33 1px, transparent 1px), linear-gradient(90deg,#35b87b33 1px, transparent 1px)", backgroundSize:"28px 28px"}} />
          <span className="absolute left-4 top-4 text-[10px] font-medium uppercase tracking-[.22em] text-emerald-200/70">Global overview</span>
          <svg viewBox="0 0 720 310" className="relative w-full" role="img" aria-label="World map based on Natural Earth geography">
            <image href="/world-natural-earth.svg" width="720" height="310"/>
            <defs>
              <radialGradient id="connection-halo"><stop stopColor="#b0ffd0" stopOpacity=".8"/><stop offset="1" stopColor="#48ff9c" stopOpacity="0"/></radialGradient>
            </defs>
            <g fill="none" stroke="#b3ffd0" strokeWidth="1.5" strokeDasharray="4 4" opacity=".9">
              <path d="M120 86 Q143 61 160 98 Q177 87 183 110 Q202 111 195 134 Q206 137 207 148"/>
            </g>
            {connectionPoints.map(([x, y]) => <g key={x}>
              <circle cx={x} cy={y} r="15" fill="url(#connection-halo)"/>
              <circle cx={x} cy={y} r="6" fill="none" stroke="#8affb8" strokeWidth="1" opacity=".8"/>
              <circle cx={x} cy={y} r="3" fill="#e2ffeb"/>
            </g>)}
          </svg>
          <a href="https://www.naturalearthdata.com/" className="absolute bottom-2 right-3 text-[9px] text-emerald-100/60">Map: Natural Earth</a>
        </div>
      </div>
    </div>
  </section>;
}
