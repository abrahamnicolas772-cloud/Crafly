import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Explore CustomifyPro plans for personalized product design, print exports and merchant order management.",
  alternates: { canonical: "/pricing" },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
