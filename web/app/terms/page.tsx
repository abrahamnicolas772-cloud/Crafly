import { LegalPage } from "@/components/legal/LegalPage";
import { legalFrame } from "@/lib/security-content";

export const metadata = { title: "Terms of Service | CustomifyPro", description: "Terms for using CustomifyPro." };

const sections = [
  { title: "Service operator", body: "CustomifyPro is operated by SOLID ART PHOTOGRAPHY LLC." },
  { title: "Using the service", body: "CustomifyPro provides tools for product personalization, order handling, and connected commerce workflows. You must provide accurate account information, keep your credentials confidential, and use the service only where you have authority to connect the relevant store and process its data." },
  { title: "Store and customer data", body: "You remain responsible for the products, artwork, text, customer information, permissions, and legal notices you submit. You must have the rights and legal basis needed to use that information and must not upload unlawful, harmful, or infringing material." },
  { title: "Integrations and availability", body: "Marketplace integrations require separate authorization and remain subject to the marketplace's terms, scopes, limits, and availability. Features may change as those providers change their services. You can disconnect integrations from your account where the relevant controls are available." },
  { title: "Security and account actions", body: "You are responsible for protecting your sign-in credentials and promptly reporting suspected account compromise. We may suspend access when needed to protect users, investigate abuse, or comply with law." },
  { title: "Plans, payments, and refunds", body: "Subscriptions are billed monthly in US dollars: Starter is $14.99/month for up to 300 orders and access to the Shopify channel only; Pro is $39.99/month for up to 1,500 orders and one sales channel of your choice (Shopify, TikTok Shop, or Walmart); Scale is $119.99/month with unlimited orders and access to all available channels. Third-party marketplaces may apply their own API or usage limits. Once a payment has been processed, it is final and non-refundable, including for a partially used billing period, except where applicable law requires a refund. You may cancel a subscription to stop future renewals; cancellation does not reverse a payment already processed." },
  { title: "Termination and liability", body: "We may suspend or terminate access when needed to protect users, investigate abuse, enforce these terms, or comply with law. Warranties, liability limits, governing law, dispute procedures, and the operator's legal identity must be completed and reviewed for the jurisdictions in which the service is offered before these terms are treated as final." },
  { title: "Contact and updates", body: "For questions or requests, use the Contact section. We may update these terms as the service evolves and will publish the revised text here." },
];

export default function TermsPage() {
  return <LegalPage eyebrow="Legal" title="Terms of Service" intro="Terms for access to and use of the CustomifyPro platform." sections={sections} notice={legalFrame} />;
}
