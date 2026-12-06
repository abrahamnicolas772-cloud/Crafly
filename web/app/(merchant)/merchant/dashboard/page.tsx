import { MerchantDashboardView } from "@/components/merchant/MerchantDashboardView";
import { requireSession } from "@/lib/require-session";

export default function MerchantDashboardPage() {
  const session = requireSession("merchant");
  return <MerchantDashboardView merchantName={session.name} />;
}
