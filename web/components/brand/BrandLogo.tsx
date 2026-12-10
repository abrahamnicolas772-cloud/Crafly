import Image from "next/image";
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
      <Image
        src="/brand/customifypro-wordmark.png"
        alt=""
        aria-hidden="true"
        width={543}
        height={181}
        draggable={false}
        className="h-full w-auto max-w-full object-contain object-left"
      />
    </span>
  );
}
