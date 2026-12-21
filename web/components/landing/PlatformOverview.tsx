import { PRODUCT_MOCKUPS } from "@/lib/mock-merchant";

export function PlatformOverview() {
  const stats = [
    [String(PRODUCT_MOCKUPS.length), "Product mockup types"],
    ["3", "Marketplace channels"],
    ["1", "Personalization workspace"],
  ];
  return <section id="platform-overview" className="px-5 py-20">
    <div className="mx-auto max-w-[1120px]">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">CustomifyPro at a glance</h2>
        <p className="mt-3 text-sm text-emerald-100/70">A workspace for personalized products and online marketplace workflows.</p>
      </div>
      <div className="grid gap-5 rounded-3xl border border-emerald-300/20 bg-[#08291c] p-5 sm:p-8 md:grid-cols-[220px_1fr]">
        <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-1">{stats.map(([value, label]) => <div key={label} className="border-t border-emerald-300/25 pt-3">
          <p className="text-4xl font-semibold text-emerald-300">{value}</p><p className="mt-1 text-sm text-white/70">{label}</p>
        </div>)}</div>
        <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_center,#176b44,#052216_75%)]">
          <svg viewBox="0 0 480 260" className="w-full max-w-[560px]" role="img" aria-label="Illustration of a connected global marketplace">
            <g fill="#459a66" stroke="#70bd8b" strokeWidth="1" strokeLinejoin="round">
              <path d="M25 70l20-15 34-5 19-14 32 4 20 13 22 2 8 14-15 12-18 3-9 16-16 8-9 20-15-5-12-18-20-7-14-14z M112 128l20 3 19 14 13 23-6 25-15 26-9 23-10-5-4-25-8-21-5-25-12-20z M151 30l21-15 28 3 5 13-19 15-20 1z"/>
              <path d="M202 76l10-15 13-3 12-17 12 8-3 15 19 4 11-11 23-7 35 4 22-9 37 8 34 5 24 16-6 12-25-1-16 12-21-1-17 14-17-5-13 14-17-3-12-15-22 1-10-13-17 3-9-8-13 6-14-4z M223 102l23-6 23 10 15 22-6 20-12 24-15 27-12-2-8-24-13-18-8-22z M318 118l12 7 8 17 16 9 4 10-15-4-14-13z M382 181l20-13 27 5 19 15-6 16-25 4-19-8-18 2z"/>
            </g>
            <g fill="none" stroke="#a7f3c1" strokeWidth="1.2" strokeDasharray="4 5" opacity=".8">
              <path d="M75 83 Q145 22 225 73 M225 73 Q305 30 379 92 M75 83 Q113 115 139 165 M225 73 Q248 99 248 138 M379 92 Q402 134 414 185" />
            </g>
            {[[75,83],[225,73],[379,92],[139,165],[248,138],[414,185]].map(([x,y]) => <g key={x}><circle cx={x} cy={y} r="8" fill="#4ade80" opacity=".25"/><circle cx={x} cy={y} r="3.5" fill="#a7f3c1"/></g>)}
          </svg>
        </div>
      </div>
    </div>
  </section>;
}
