import { ClientSettings } from "@/components/client/ClientSettings";
import { requireSession } from "@/lib/require-session";

export default function ClientSettingsPage() {
  const session = requireSession("client");
  return <ClientSettings user={session} />;
}
