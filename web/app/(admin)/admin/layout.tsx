import { AdminShell } from "@/components/admin/AdminShell";
import { requireSession } from "@/lib/require-session";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = requireSession("admin");
  return <AdminShell user={session}>{children}</AdminShell>;
}
