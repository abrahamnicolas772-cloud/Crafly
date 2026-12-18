import { LegalPage } from "@/components/legal/LegalPage";
import { legalFrame } from "@/lib/security-content";

export const metadata = { title: "Privacy Policy | CustomifyPro", description: "How CustomifyPro handles account and store information." };

const sections = [
  { title: "Service operator", body: "CustomifyPro is operated by SOLID ART PHOTOGRAPHY LLC. Use the website Contact form for privacy requests concerning the service." },
  { title: "Information processed", body: "Depending on how a store uses CustomifyPro, the service may process account and shop details; marketplace connection tokens; order identifiers and order contents; customer contact details included in imported orders; product custom text and images; and support messages. Do not send sensitive personal information that is not needed to fulfill an order." },
  { title: "Purposes", body: "We use this information to authenticate users, connect authorized sales channels, display and manage orders, prepare personalization and production files, provide support, secure the service, and meet legal obligations. Marketplace data is accessed only after a merchant authorizes the relevant integration." },
  { title: "Service providers and sharing", body: "Information may be processed by infrastructure, database, email, file-storage, and marketplace providers needed to operate features a merchant enables. Connected marketplaces receive requests needed for the integration. Provider names, regions, and current configuration should be confirmed in the production deployment and vendor accounts before relying on this disclosure." },
  { title: "Security and retention", body: "The application enforces HTTPS production URLs and encrypts marketplace connection credentials in the application database. Other database-at-rest encryption, backup retention, and deletion windows depend on provider configuration and are not asserted here. Data is retained while needed to provide the service and address legal or operational obligations; a precise schedule is still to be set by the operator." },
  { title: "Your choices and requests", body: "A merchant can disconnect a channel from its integrations settings. To request access, correction, or deletion, use the website Contact form. Requests require identity and authority verification. Deletion may not remove records that must be retained by law, or data held by a marketplace under its own policy." },
  { title: "Cookies and changes", body: "The application uses cookies for signed-in sessions and language preferences. This policy may be updated as the product and its providers change; the effective date and operator contact details must be completed before formal publication." },
];

export default function PrivacyPage() {
  return <LegalPage eyebrow="Legal" title="Privacy Policy" intro="This policy explains the information CustomifyPro processes when merchants use the product-personalization platform." sections={sections} notice={legalFrame} />;
}
