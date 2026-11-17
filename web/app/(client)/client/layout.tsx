import { ClientShell } from "@/components/client/ClientShell";
import { requireSession } from "@/lib/require-session";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const session = requireSession("client");
  return <ClientShell user={session}>{children}</ClientShell>;
}
