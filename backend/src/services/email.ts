import nodemailer from "nodemailer";
import { env } from "../env.js";

function mailer() {
  if (!env.SMTP_USER || !env.SMTP_APP_PASSWORD || !env.EMAIL_FROM) {
    throw new Error("Gmail SMTP is not configured");
  }
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_APP_PASSWORD },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

async function send(to: string, subject: string, text: string, html?: string, replyTo?: string) {
  const transport = mailer();
  try {
    await transport.sendMail({ from: env.EMAIL_FROM, to, subject, text, ...(html ? { html } : {}), ...(replyTo ? { replyTo } : {}) });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "SMTP_ERROR";
    throw new Error(`Gmail SMTP send failed (${code})`);
  } finally {
    transport.close();
  }
}

export async function sendAccountEmail(email: string, kind: "verify" | "welcome", token?: string) {
  const link = new URL(kind === "verify" ? "/verify-email" : "/login", env.APP_URL);
  if (token) link.searchParams.set("token", token);
  const text = kind === "verify"
    ? `Verify your email to activate your account: ${link}. This link expires in 24 hours.`
    : `Welcome to CustomifyPro! Your email is verified. Sign in at ${link}.`;
  await send(email, kind === "verify" ? "Verify your CustomifyPro email" : "Welcome to CustomifyPro", text);
}

export async function sendContactEmail(input: { shop: string; email: string; channel: string; message: string }, recipient: string) {
  await send(recipient, "CustomifyPro contact request", `Shop: ${input.shop}\nEmail: ${input.email}\nChannel: ${input.channel}\n\n${input.message}`, undefined, input.email);
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = new URL("/reset", env.APP_URL);
  resetUrl.searchParams.set("token", token);
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#14251b"><h1>Réinitialiser votre mot de passe</h1><p>Utilisez le bouton ci-dessous pour choisir un nouveau mot de passe. Ce lien expire dans 15 minutes et ne peut être utilisé qu’une fois.</p><p><a href="${resetUrl.toString()}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#4ade80;color:#07130b;text-decoration:none;font-weight:700">Choisir un nouveau mot de passe</a></p><p>Si vous n’avez pas demandé cette modification, ignorez cet e-mail.</p></div>`;
  await send(email, "Réinitialisez votre mot de passe CustomifyPro", `Réinitialisez votre mot de passe: ${resetUrl}`, html);
}
