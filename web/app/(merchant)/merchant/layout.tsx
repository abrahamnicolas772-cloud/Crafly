import { MerchantShell } from "@/components/merchant/MerchantShell";
import { requireSession } from "@/lib/require-session";

export default function MerchantLayout({ children }: { children: React.ReactNode }) {
  const session = requireSession("merchant");
  return <MerchantShell user={session}>{children}</MerchantShell>;
}
