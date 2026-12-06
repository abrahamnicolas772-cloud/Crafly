import { cn } from "@/lib/cn";
import Image from "next/image";

const SRC = "/brand/crafly-script.png";

export function BrandLogo({
  className,
  heightClass = "h-7",
}: {
  className?: string;
  heightClass?: string;
}) {
  return (
    <Image src={SRC} alt="Crafly" width={1171} height={544} priority className={cn(heightClass, "w-auto max-w-[200px] object-contain object-left", className)} />
  );
}
