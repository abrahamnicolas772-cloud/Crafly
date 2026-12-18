import { env } from "../env.js";

export async function sendAccountEmail(email: string, kind: "verify" | "welcome", token?: string) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("Account email is not configured");
  const link = new URL(kind === "verify" ? "/verify-email" : "/login", env.APP_URL);
  if (token) link.searchParams.set("token", token);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM, to: [email],
      subject: kind === "verify" ? "Verify your CustomifyPro email" : "Welcome to CustomifyPro",
      text: kind === "verify"
        ? `Verify your email to activate your account: ${link}. This link expires in 24 hours.`
        : `Welcome to CustomifyPro! Your email is verified. Sign in at ${link}.`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Account email delivery failed (${response.status})`);
}

export async function sendContactEmail(input: { shop: string; email: string; channel: string; message: string }, recipient: string) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("Contact email is not configured");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM, to: [recipient], reply_to: input.email,
      subject: "CustomifyPro contact request",
      text: `Shop: ${input.shop}\nEmail: ${input.email}\nChannel: ${input.channel}\n\n${input.message}`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Contact email delivery failed");
}

export async function sendPasswordResetEmail(email: string, token: string) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    throw new Error("Password reset email is not configured");
  }

  const resetUrl = new URL("/reset", env.APP_URL);
  resetUrl.searchParams.set("token", token);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [email],
      subject: "Réinitialisez votre mot de passe CustomifyPro",
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#14251b"><h1>Réinitialiser votre mot de passe</h1><p>Utilisez le bouton ci-dessous pour choisir un nouveau mot de passe. Ce lien expire dans 15 minutes et ne peut être utilisé qu’une fois.</p><p><a href="${resetUrl.toString()}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#4ade80;color:#07130b;text-decoration:none;font-weight:700">Choisir un nouveau mot de passe</a></p><p>Si vous n’avez pas demandé cette modification, ignorez cet e-mail.</p></div>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    // Do not include provider response bodies; they can contain recipient data.
    throw new Error(`Password reset email delivery failed (${response.status})`);
  }
}
