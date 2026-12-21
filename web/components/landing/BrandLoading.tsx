import { BrandLogo } from "@/components/brand/BrandLogo";

export function BrandLoading() {
  return <div role="status" aria-live="polite" className="brand-loading flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 text-center">
    <div className="brand-loading-grid" aria-hidden />
    <div className="relative z-10 flex flex-col items-center">
      <BrandLogo heightClass="h-10 sm:h-12" />
      <div className="brand-loading-products" aria-hidden>
        {["mug-photo.png", "tumbler-photo.png", "hoodie-photo.png"].map((file, i) => <div className="brand-loading-product" key={file} style={{ animationDelay: `${i * -2.4}s` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/products/${file}`} alt="" />
        </div>)}
      </div>
      <p className="text-sm font-medium tracking-wide text-emerald-100">Loading CustomifyPro</p>
      <div className="brand-loading-track" aria-hidden><span /></div>
    </div>
  </div>;
}
