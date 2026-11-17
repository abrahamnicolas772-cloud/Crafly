import { z } from "zod";

export const CONTACT_CHANNELS = ["shopify", "tiktok", "walmart", "autre"] as const;

export const contactSchema = z.object({
  shop: z.string().trim().min(2, "Indiquez le nom de la boutique.").max(80),
  email: z.string().trim().email("Indiquez un email valide."),
  channel: z.enum(CONTACT_CHANNELS),
  message: z.string().trim().min(10, "Le message doit contenir au moins 10 caractères.").max(2000),
});
