import { cn } from "@/lib/cn";

const SRC = "/brand/crafly-logo.png";

export function BrandLogo({
  className,
  heightClass = "h-7",
}: {
  className?: string;
  heightClass?: string;
}) {
  return (
    <img src={SRC} alt="Crafly" className={cn(heightClass, "w-auto max-w-[180px] object-contain object-left", className)} />
  );
}
