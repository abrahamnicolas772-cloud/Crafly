import { Montserrat, Montserrat_Alternates, Montserrat_Subrayada } from "next/font/google";

export const montserrat = Montserrat({
  weight: "variable",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
});

export const montserratAlternates = Montserrat_Alternates({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat-alternates",
});

export const montserratSubrayada = Montserrat_Subrayada({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat-subrayada",
});
