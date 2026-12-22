import { redirect } from "next/navigation";
import { API_URL } from "@/lib/constants";
import { cookies } from "next/headers";

async function verify(form: FormData) {
  "use server";
  let success = false;
  try {
    const res = await fetch(`${API_URL}/v1/auth/verify-email`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: String(form.get("token") || "") }), cache: "no-store",
    });
    success = res.ok;
  } catch {}
  const saved = cookies().get("studio_return")?.value;
  const destination = saved && /^\/checkout\?plan=(starter|pro|scale)(&billing=annual)?$/.test(saved) ? saved : "/studio";
  if (success) cookies().delete("studio_return");
  redirect(success ? `/login?verified=1&from=${encodeURIComponent(destination)}` : "/verify-email?error=1");
}

async function resend(form: FormData) {
  "use server";
  try {
    await fetch(`${API_URL}/v1/auth/resend-verification`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: String(form.get("email") || "") }), cache: "no-store",
    });
  } catch {}
  redirect("/verify-email?sent=1");
}

export default function VerifyEmail({ searchParams }: { searchParams: { token?: string; sent?: string; error?: string } }) {
  return <main className="mx-auto my-16 max-w-md rounded-2xl border bg-white p-8 text-slate-900">
    <h1 className="text-2xl font-semibold">Verify your email</h1>
    <p className="my-4 text-sm">{searchParams.error ? "This link is invalid or expired. Request another link." : "Confirm your email to activate your CustomifyPro account."}</p>
    {searchParams.token && <form action={verify}>
      <input type="hidden" name="token" value={searchParams.token} />
      <button className="rounded-full bg-emerald-700 px-5 py-2 text-white">Confirm email</button>
    </form>}
    <form action={resend} className="mt-6 grid gap-3">
      <label htmlFor="email">Request a new link</label>
      <input id="email" name="email" type="email" required className="rounded-lg border p-3" placeholder="you@example.com" />
      <button className="rounded-full border px-5 py-2">Resend verification</button>
    </form>
    {searchParams.sent && <p role="status" className="mt-4 text-sm">If the account is eligible, check your inbox for a verification link.</p>}
  </main>;
}
