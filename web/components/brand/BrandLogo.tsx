import { cn } from "@/lib/cn";

export function BrandLogo({
  className,
  heightClass = "h-7",
}: {
  className?: string;
  heightClass?: string;
}) {
  return (
    <span role="img" aria-label="CustomifyPro" className={cn("inline-flex w-fit shrink-0 items-center", heightClass, className)}>
      <span
        aria-hidden="true"
        className="block h-full w-auto flex-none"
        style={{
          aspectRatio: "3 / 1",
          backgroundColor: "#4ade80",
          maskImage: "url('/brand/customifypro-wordmark.png')",
          WebkitMaskImage: "url('/brand/customifypro-wordmark.png')",
          maskPosition: "center",
          WebkitMaskPosition: "center",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskSize: "100% 100%",
          WebkitMaskSize: "100% 100%",
        }}
      />
    </span>
  );
}
