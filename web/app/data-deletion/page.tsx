import { LegalPage } from "@/components/legal/LegalPage";
import { legalFrame } from "@/lib/security-content";

export const metadata = { title: "Data Access, Correction & Deletion | CustomifyPro", description: "How to request access, correction, or deletion of data." };

const sections = [
  { title: "Responsible operator", body: "SOLID ART PHOTOGRAPHY LLC operates CustomifyPro and receives privacy requests through the website Contact form." },
  { title: "Submitting a request", body: "Use the website Contact form and state whether you are requesting access, correction, or deletion. Include the shop domain, the account email, and the relevant order reference when applicable. Do not include passwords, API secrets, payment card numbers, or unnecessary customer data." },
  { title: "Verification and response", body: "We will verify the requester has authority over the account or customer record before disclosing or changing personal information. The team should record the request, scope, verification, actions taken, and completion date. If we cannot verify the request or must retain some records, we should explain that to the requester." },
  { title: "What deletion covers", body: "A confirmed request should remove or de-identify the applicable data in CustomifyPro systems and schedule deletion from backups under the configured backup lifecycle. A merchant should also disconnect the relevant marketplace integration. Marketplace-held data must be requested from that marketplace directly. Legal retention obligations may limit deletion." },
  { title: "Request handling", body: "The Contact form forwards requests to the configured support address. Requests are reviewed manually after verification. The application does not automatically delete records or provide a self-service deletion portal." },
];

export default function DataDeletionPage() {
  return <LegalPage eyebrow="Privacy requests" title="Access, correction & deletion" intro="How individuals and authorized merchants can request action on data handled by CustomifyPro." sections={sections} notice={legalFrame} />;
}
