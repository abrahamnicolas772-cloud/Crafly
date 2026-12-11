import { AuthPanel } from "@/components/auth-panel";
import { SetupAdminForm } from "@/components/setup-admin-form";

export const dynamic = "force-dynamic";

export default function SetupAdminPage() {
  return (
    <AuthPanel
      variant="login"
      kicker="SECURE ACCOUNT SETUP"
      title="Set up your administrator login"
      asideLead="Create a private password for the authorized CustomifyPro administrator account."
      heading="Administrator setup"
      lead="Choose a new password to access your dashboard. This setup link can be used only once."
    >
      <SetupAdminForm />
    </AuthPanel>
  );
}
