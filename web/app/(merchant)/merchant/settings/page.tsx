import { MerchantSettings } from "@/components/merchant/MerchantSettings";
import { requireSession } from "@/lib/require-session";

export default function MerchantSettingsPage() {
  const session = requireSession("merchant");
  return <MerchantSettings tenantId={session.tenantId ?? ""} />;
}
