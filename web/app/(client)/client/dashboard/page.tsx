import { ClientDashboardView } from "@/components/client/ClientDashboardView";
import { requireSession } from "@/lib/require-session";

export default function ClientDashboardPage() {
  const session = requireSession("client");
  return <ClientDashboardView studioPaid={Boolean(session.studioPaid)} name={session.name} />;
}
