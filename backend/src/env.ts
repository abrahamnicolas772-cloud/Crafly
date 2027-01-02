import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

dotenv.config();

const EnvSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  UPLOAD_DIR: z.string().default("./uploads"),
  PUBLIC_BASE_URL: z.string().default("http://localhost:4000"),
  PUBLIC_URL: z.string().default("http://localhost:4000"),
  APP_URL: z.string().default("http://localhost:3000"),
  SHOPIFY_API_VERSION: z.string().regex(/^\d{4}-\d{2}$/).default("2026-10"),
  SHOPIFY_API_KEY: z.string().default(""),
  SHOPIFY_API_SECRET: z.string().default(""),
  SHOPIFY_SCOPES: z.string().default("read_orders,write_merchant_managed_fulfillment_orders"),
  TIKTOK_SHOP_APP_KEY: z.string().default(""),
  TIKTOK_SHOP_APP_SECRET: z.string().default(""),
  TIKTOK_SHOP_AUTH_URL: z.string().default(""),
  WALMART_CLIENT_ID: z.string().default(""),
  WALMART_CLIENT_SECRET: z.string().default(""),
  WALMART_REDIRECT_URI: z.string().default(""),
  WALMART_AUTH_URL: z.string().default("https://login.account.wal-mart.com/authorize"),
  WALMART_MARKET: z.literal("us").default("us"),
  WALMART_CONSUMER_CHANNEL_TYPE: z.string().default(""),
  ETSY_API_KEY: z.string().default(""),
  ETSY_SHARED_SECRET: z.string().default(""),
  ETSY_REDIRECT_URI: z.string().default(""),
  STORAGE_DRIVER: z.enum(["local", "cloudinary"]).default("local"),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().default(465),
  SMTP_USER: z.string().default(""),
  SMTP_APP_PASSWORD: z.string().default(""),
  EMAIL_FROM: z.string().default(""),
  STRIPE_SECRET_KEY: z.string().default(""),
  PAYPAL_MODE: z.enum(["sandbox", "live"]).default("sandbox"),
  PAYPAL_CLIENT_ID: z.string().default(""),
  PAYPAL_CLIENT_SECRET: z.string().default(""),
  PAYPAL_WEBHOOK_ID: z.string().default(""),
  PAYPAL_PLAN_STARTER_MONTHLY: z.string().default(""),
  PAYPAL_PLAN_PRO_MONTHLY: z.string().default(""),
  PAYPAL_PLAN_SCALE_MONTHLY: z.string().default(""),
  PAYPAL_PLAN_STARTER_ANNUAL: z.string().default(""),
  PAYPAL_PLAN_PRO_ANNUAL: z.string().default(""),
  PAYPAL_PLAN_SCALE_ANNUAL: z.string().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().default(""),
  STRIPE_PRICE_STARTER_MONTHLY: z.string().default(""),
  STRIPE_PRICE_PRO_MONTHLY: z.string().default(""),
  STRIPE_PRICE_SCALE_MONTHLY: z.string().default(""),
  STRIPE_PRICE_STARTER_ANNUAL: z.string().default(""),
  STRIPE_PRICE_PRO_ANNUAL: z.string().default(""),
  STRIPE_PRICE_SCALE_ANNUAL: z.string().default(""),
  CREDENTIALS_ENCRYPTION_KEY: z.string().default(""),
  // Comma-separated addresses of the two platform administrators.
  ADMIN_EMAILS: z.string().default(""),
  // Temporary one-time secret used only to initialize/reset an allowlisted admin account.
  ADMIN_BOOTSTRAP_TOKEN: z.string().default(""),
  TURNSTILE_SECRET_KEY: z.string().default(""),
  TURNSTILE_HOSTNAMES: z.string().default("www.customifypro.com,customifypro.com"),
});

export const env = EnvSchema.parse(process.env);

if (env.NODE_ENV === "production") {
  const invalid: string[] = [];
  const adminEmails = env.ADMIN_EMAILS.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  if (adminEmails.length !== 2 || new Set(adminEmails).size !== 2 || adminEmails.some((email) => !z.string().email().safeParse(email).success)) {
    invalid.push("ADMIN_EMAILS must contain exactly two different valid email addresses");
  }
  if (env.JWT_SECRET.length < 32) invalid.push("JWT_SECRET must be at least 32 characters in production");
  if (env.DATABASE_URL.startsWith("pglite:")) invalid.push("DATABASE_URL must point to a persistent PostgreSQL database in production");
  if (env.STORAGE_DRIVER === "local" && !path.isAbsolute(env.UPLOAD_DIR)) invalid.push("UPLOAD_DIR must be an absolute persistent volume path when using local storage in production");
  if (env.STORAGE_DRIVER === "cloudinary" && (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET)) invalid.push("Cloudinary credentials are required for persistent production uploads");
  const allowedOrigins = env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean);
  if (!allowedOrigins.length || allowedOrigins.some((origin) => {
    try { return new URL(origin).protocol !== "https:"; } catch { return true; }
  })) invalid.push("CORS_ORIGINS must contain only valid HTTPS origins in production");
  if (env.CREDENTIALS_ENCRYPTION_KEY.length < 32) invalid.push("CREDENTIALS_ENCRYPTION_KEY must contain at least 32 characters in production");
  for (const [name, value] of [["APP_URL", env.APP_URL], ["PUBLIC_URL", env.PUBLIC_URL], ["PUBLIC_BASE_URL", env.PUBLIC_BASE_URL]] as const) {
    try {
      if (new URL(value).protocol !== "https:") invalid.push(`${name} must use HTTPS in production`);
    } catch {
      invalid.push(`${name} must be a valid HTTPS URL in production`);
    }
  }
  if (invalid.length) throw new Error(`Invalid production configuration: ${invalid.join("; ")}`);
}
