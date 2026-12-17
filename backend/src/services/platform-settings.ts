import { z } from "zod";
import { pool } from "../db/pool.js";

export const platformSettingsSchema = z.object({
  plans: z.array(z.object({ id: z.enum(["starter", "pro", "scale"]), orderQuota: z.number().int().min(0).max(100000) })).length(3)
    .refine((plans) => new Set(plans.map((plan) => plan.id)).size === 3, "Chaque plan doit apparaître une seule fois.")
    .refine((plans) => plans.every((plan) => plan.id === "scale" || plan.orderQuota > 0), "Starter et Pro doivent avoir un quota positif."),
  supportEmail: z.string().email(),
  maintenanceMode: z.boolean(),
});

export type PlatformSettings = z.infer<typeof platformSettingsSchema>;

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  plans: [
    { id: "starter", orderQuota: 300 },
    { id: "pro", orderQuota: 1500 },
    { id: "scale", orderQuota: 0 },
  ],
  supportEmail: "support@customifypro.com",
  maintenanceMode: false,
};

let tableReady: Promise<void> | undefined;

async function ensureTable() {
  tableReady ??= pool.exec(`CREATE TABLE IF NOT EXISTS platform_settings (
    setting_key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await tableReady;
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  await ensureTable();
  const result = await pool.query(`SELECT value FROM platform_settings WHERE setting_key = 'core' LIMIT 1`);
  const parsed = platformSettingsSchema.safeParse(result.rows[0]?.value);
  if (!parsed.success) return DEFAULT_PLATFORM_SETTINGS;
  return parsed.data.supportEmail === "support@crafly.app"
    ? { ...parsed.data, supportEmail: DEFAULT_PLATFORM_SETTINGS.supportEmail }
    : parsed.data;
}

export async function savePlatformSettings(settings: PlatformSettings): Promise<PlatformSettings> {
  await ensureTable();
  const value = platformSettingsSchema.parse(settings);
  const result = await pool.query(
    `INSERT INTO platform_settings (setting_key, value, updated_at)
     VALUES ('core', $1::jsonb, now())
     ON CONFLICT (setting_key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
     RETURNING value`,
    [JSON.stringify(value)],
  );
  return platformSettingsSchema.parse(result.rows[0].value);
}
