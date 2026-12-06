import dotenv from "dotenv";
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
  SHOPIFY_API_SECRET: z.string().default("dev-shopify-secret"),
  SHOPIFY_SCOPES: z.string().default("read_orders"),
  TIKTOK_SHOP_APP_KEY: z.string().default(""),
  TIKTOK_SHOP_APP_SECRET: z.string().default(""),
  TIKTOK_SHOP_AUTH_URL: z.string().default(""),
  WALMART_CLIENT_ID: z.string().default(""),
  WALMART_CLIENT_SECRET: z.string().default(""),
  WALMART_REDIRECT_URI: z.string().default(""),
  WALMART_AUTH_URL: z.string().default("https://login.account.wal-mart.com/authorize"),
  WALMART_MARKET: z.literal("us").default("us"),
  WALMART_CONSUMER_CHANNEL_TYPE: z.string().default(""),
  STORAGE_DRIVER: z.enum(["local", "cloudinary"]).default("local"),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
});

export const env = EnvSchema.parse(process.env);
