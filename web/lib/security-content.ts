export const securitySections = [
  {
    title: "Information security policy",
    body: "CustomifyPro maintains written security rules for account access, customer data, integrations, incident handling, and secure software changes. The operational policy and current control gaps are documented in the Security Review Report linked below.",
  },
  {
    title: "Access and account security",
    body: "Use a unique password of at least 12 characters with uppercase and lowercase letters, a number, and a symbol. Do not reuse passwords. Multi-factor authentication is not yet available in the application; administrators must use MFA on their email, hosting, source-control, and database-provider accounts until application MFA is delivered.",
  },
  {
    title: "Data protection",
    body: "Production configuration requires HTTPS endpoints. Marketplace connection credentials are encrypted by the API using AES-256-GCM, and API keys are stored as SHA-256 hashes. The database provider's at-rest encryption and backups must be confirmed from its console; this code does not prove those provider controls.",
  },
  {
    title: "Security incidents",
    body: "The team should preserve relevant logs, restrict affected access, rotate exposed credentials, assess affected data and jurisdictions, document decisions, and notify affected parties and authorities when applicable law requires it. No fixed notification deadline is promised here; it depends on the applicable law and facts. The website contact form does not currently deliver reports; a monitored security reporting channel must be configured before this public page is used as an incident contact.",
  },
  {
    title: "Vulnerability and patch management",
    body: "Dependency update proposals are configured through GitHub Dependabot. Each update still requires review and deployment. Production vulnerability scans, endpoint antivirus, workstation controls, and network firewall settings require separate provider or device evidence and are not verified by this application repository.",
  },
];

export const legalFrame = "This page describes the current application and its intended handling of information. It is a product disclosure, not legal advice. Final legal review requires the operator's registered legal name, address, governing jurisdiction, retention schedule, and support contact to be confirmed.";
