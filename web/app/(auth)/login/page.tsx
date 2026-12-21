import { LoginContent } from "@/components/LoginContent";

export default function LoginPage() {
  return <LoginContent turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""} />;
}
