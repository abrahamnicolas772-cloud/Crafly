import { Router } from "express";
import { getPlatformSettings } from "../services/platform-settings.js";

export const platformSettingsRouter = Router();

platformSettingsRouter.get("/status", async (_req, res) => {
  const settings = await getPlatformSettings();
  res.json({ data: { maintenanceMode: settings.maintenanceMode, supportEmail: settings.supportEmail } });
});
