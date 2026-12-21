import { PRODUCT_MOCKUPS } from "@/lib/mock-merchant";

export function PlatformOverview() {
  const stats = [
    [String(PRODUCT_MOCKUPS.length), "Product mockup types"],
    ["3", "Marketplace channels"],
    ["1", "Personalization workspace"],
  ];
  const nodes = [[137,134],[224,91],[270,124],[190,194],[327,151],[297,216]];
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
        <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-2xl border border-emerald-300/20 bg-[#041c14]">
          <div aria-hidden="true" className="absolute inset-0 opacity-40" style={{backgroundImage:"linear-gradient(#35b87b33 1px, transparent 1px), linear-gradient(90deg,#35b87b33 1px, transparent 1px)", backgroundSize:"28px 28px", maskImage:"radial-gradient(ellipse, black, transparent 85%)"}} />
          <span className="absolute left-4 top-4 text-[10px] font-medium uppercase tracking-[.22em] text-emerald-200/70">Global overview</span>
          <svg viewBox="0 0 460 310" className="relative w-full max-w-[530px]" role="img" aria-label="Illustrative connected globe">
            <defs>
              <radialGradient id="overviewGlow"><stop stopColor="#19b878" stopOpacity=".42"/><stop offset="1" stopColor="#19b878" stopOpacity="0"/></radialGradient>
              <radialGradient id="overviewSphere" cx="32%" cy="24%"><stop stopColor="#168358"/><stop offset=".65" stopColor="#075136"/><stop offset="1" stopColor="#03271c"/></radialGradient>
              <clipPath id="overviewClip"><circle cx="230" cy="158" r="112"/></clipPath>
              <filter id="overviewBloom" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
            </defs>
            <ellipse cx="230" cy="160" rx="205" ry="150" fill="url(#overviewGlow)"/>
            <g fill="none" stroke="#53e6a2">
              <ellipse cx="230" cy="158" rx="151" ry="127" opacity=".2" strokeDasharray="2 5"/>
              <ellipse cx="230" cy="158" rx="139" ry="120" opacity=".25" transform="rotate(-22 230 158)"/>
            </g>
            <circle cx="230" cy="158" r="112" fill="url(#overviewSphere)" stroke="#5ee9a6" strokeOpacity=".7"/>
            <g clipPath="url(#overviewClip)">
              <g fill="#42bc83" opacity=".8">
                <path d="M119 105l20-19 34-13 19-14 32 4 20 13 17 2 5 14-17 12-18 3-9 16-17 8-9 19-15-5-12-18-20-7z M181 164l20 3 20 14 15 22-6 25-15 26-9 19-10-5-4-25-8-21-5-25-12-20z"/>
                <path d="M225 102l10-15 13-3 12-17 12 8-3 15 19 4 11-11 23-7 35 4 22-9 37 8 34 5 24 16-6 12-25-1-16 12-21-1-17 14-17-5-13 14-17-3-12-15-22 1-10-13-17 3-9-8-13 6z M244 132l23-6 23 10 15 22-6 20-12 24-15 27-12-2-8-24-13-18-8-22z M353 202l20-13 27 5 19 15-6 16-25 4-19-8-18 2z"/>
              </g>
              <g fill="none" stroke="#a7f3c1" strokeWidth=".7" opacity=".26">
                {[24,49,75,96].map(r => <ellipse key={r} cx="230" cy="158" rx={r} ry="112"/>)}
                {[-80,-53,-27,0,27,53,80].map(y => <ellipse key={y} cx="230" cy={158+y} rx={Math.sqrt(112*112-y*y)} ry="9"/>)}
              </g>
            </g>
            <g fill="none" stroke="#9afbc4" strokeWidth="1.5" strokeDasharray="4 4">
              <path d="M137 134 Q172 65 224 91 Q256 77 270 124 M137 134 Q149 179 190 194 M270 124 Q309 109 327 151 Q328 195 297 216 M190 194 Q243 224 297 216"/>
            </g>
            {nodes.map(([x,y]) => <g key={x}>
              <circle cx={x} cy={y} r="8" fill="#65ffad" filter="url(#overviewBloom)"/>
              <circle cx={x} cy={y} r="6" fill="none" stroke="#79ffba" opacity=".7"/>
              <circle cx={x} cy={y} r="2.8" fill="#d1ffe4"/>
            </g>)}
            <ellipse cx="230" cy="284" rx="79" ry="6" fill="#39e991" opacity=".18" filter="url(#overviewBloom)"/>
          </svg>
        </div>
      </div>
    </div>
  </section>;
}
