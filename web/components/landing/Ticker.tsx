"use client";

export function Ticker() {
  return (
    <div className="w-full overflow-hidden border-t border-b border-white/10 bg-black/50 py-3">
      <div className="flex whitespace-nowrap animate-marquee">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-6 px-4 text-xs font-bold uppercase tracking-widest text-white/50">
            <span>Strategy</span> <span className="text-craftly-red">✦</span>
            <span>Identity</span> <span className="text-craftly-red">✦</span>
            <span>Digital</span> <span className="text-craftly-red">✦</span>
            <span>Experience</span> <span className="text-craftly-red">✦</span>
            <span>Shopify</span> <span className="text-craftly-red">✦</span>
            <span>TikTok</span> <span className="text-craftly-red">✦</span>
            <span>Walmart</span> <span className="text-craftly-red">✦</span>
          </div>
        ))}
      </div>
    </div>
  );
}
