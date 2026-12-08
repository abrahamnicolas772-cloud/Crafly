import { cn } from "@/lib/cn";

export function BrandLogo({
  className,
  heightClass = "h-7",
  compact = false,
}: {
  className?: string;
  heightClass?: string;
  compact?: boolean;
}) {
  return (
    <span role="img" aria-label="CustomifyPro" className={cn("inline-flex w-auto items-center gap-2.5 whitespace-nowrap", heightClass, className)}>
      <span className={cn("grid shrink-0 place-items-center rounded-[9px] bg-[#22c55e] font-black leading-none tracking-[-0.08em] text-[#07120a] shadow-[0_0_22px_rgba(34,197,94,.22)]", compact ? "h-6 w-6 text-[13px]" : "h-7 w-7 text-[15px]")}>C</span>
      {!compact ? <span className="text-[17px] font-semibold tracking-[-0.055em] text-white">Customify<span className="text-[#4ade80]">Pro</span></span> : null}
    </span>
  );
}
