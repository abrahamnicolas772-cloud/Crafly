import { z } from "zod";
import { STUDIO_PLAN_IDS } from "./studio-plans";

export const checkoutSchema = z.object({
  plan: z.enum(STUDIO_PLAN_IDS),
  cardName: z.string().trim().min(2, "Indiquez le nom sur la carte.").max(80),
  cardNumber: z
    .string()
    .transform((value) => value.replace(/\s+/g, ""))
    .pipe(z.string().regex(/^\d{16}$/, "Le numéro de carte doit contenir 16 chiffres.")),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Date d’expiration au format MM/AA."),
  cvc: z.string().regex(/^\d{3,4}$/, "Le CVC doit contenir 3 ou 4 chiffres."),
});
