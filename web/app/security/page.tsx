import { LegalPage } from "@/components/legal/LegalPage";
import { legalFrame, securitySections } from "@/lib/security-content";

export const metadata = { title: "Security | CustomifyPro", description: "CustomifyPro security controls and reporting." };

export default function SecurityPage() {
  return <LegalPage eyebrow="Trust & safety" title="Security at CustomifyPro" intro="CustomifyPro is operated by SOLID ART PHOTOGRAPHY LLC. This page describes account and connected-store protections and how to report a concern." sections={securitySections} notice={legalFrame} />;
}
