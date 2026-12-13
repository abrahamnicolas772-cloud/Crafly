import { LegalPage } from "@/components/legal/LegalPage";
import { legalFrame } from "@/lib/security-content";

export const metadata = { title: "Data Access, Correction & Deletion | CustomifyPro", description: "How to request access, correction, or deletion of data." };

const sections = [
  { title: "Information to include once a monitored channel is published", body: "State whether you are requesting access, correction, or deletion. Include the shop domain, the account email, and the relevant order reference when applicable. Do not include passwords, API secrets, payment card numbers, or unnecessary customer data." },
  { title: "Verification and response", body: "We will verify the requester has authority over the account or customer record before disclosing or changing personal information. The team should record the request, scope, verification, actions taken, and completion date. If we cannot verify the request or must retain some records, we should explain that to the requester." },
  { title: "What deletion covers", body: "A confirmed request should remove or de-identify the applicable data in CustomifyPro systems and schedule deletion from backups under the configured backup lifecycle. A merchant should also disconnect the relevant marketplace integration. Marketplace-held data must be requested from that marketplace directly. Legal retention obligations may limit deletion." },
  { title: "Current service limitation", body: "The application currently does not provide a self-service data-rights request portal or a verified deletion workflow. Requests submitted through the Contact form are not automatically recorded or processed by the application; the operator must establish and monitor a working support channel before directing customers here." },
];

export default function DataDeletionPage() {
  return <LegalPage eyebrow="Privacy requests" title="Access, correction & deletion" intro="How individuals and authorized merchants can request action on data handled by CustomifyPro." sections={sections} notice={legalFrame} />;
}
