import { HardLink } from "@/components/landing/HardLink";
import { SectionWash } from "@/components/landing/SectionWash";
import Link from "next/link";

const product = ["Fonctionnalités", "Tarifs", "Console marchand", "Essai gratuit"];
const channels = ["Shopify", "TikTok Shop", "Walmart"];
const resources = ["Documentation", "Démo widget", "Questions fréquentes", "Plans & limites"];
const company = ["Confidentialité", "Conditions", "Sécurité", "Contact"];

const socials = [
  {
    href: "https://nicolabs.space",
    label: "GitHub",
    path: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  },
  {
    href: "https://nicolabs.space",
    label: "LinkedIn",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  },
  {
    href: "https://nicolabs.space",
    label: "Instagram",
    path: "M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913a5.885 5.885 0 0 0 1.384 2.126A5.868 5.868 0 0 0 4.14 23.37c.766.296 1.636.499 2.913.558C8.333 23.986 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558a5.898 5.898 0 0 0 2.126-1.384 5.86 5.86 0 0 0 1.384-2.126c.296-.765.499-1.636.558-2.913.056-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913a5.89 5.89 0 0 0-1.384-2.126A5.847 5.847 0 0 0 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227a3.81 3.81 0 0 1-.899 1.382 3.744 3.744 0 0 1-1.38.896c-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421a3.716 3.716 0 0 1-1.379-.899 3.644 3.644 0 0 1-.9-1.38c-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 1 0 0-12.324zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 1 0 0-2.881z",
  },
  {
    href: "https://nicolabs.space",
    label: "X",
    path: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
  },
];

function Col({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="mb-4 text-[12px] font-medium uppercase tracking-[0.16em] text-white/55">{title}</p>
      <div className="space-y-2.5 text-[14px] text-white/40">
        {items.map((label) => (
          <HardLink key={label} href="/login" className="block transition hover:text-white">
            {label}
          </HardLink>
        ))}
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden pb-8 pt-16">
      <SectionWash intensity={0.14} at="50% 0%" />
      <div className="relative mx-auto max-w-[1120px] px-5">
        <div className="grid gap-12 lg:grid-cols-[1.45fr_repeat(4,minmax(0,1fr))] lg:gap-10">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-[15px] font-medium tracking-tight text-white">
              <span className="grid h-7 w-7 place-items-center rounded-md border border-[#E11D48]/40 bg-[#E11D48]/20 text-[11px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
                H
              </span>
              Crafly
            </Link>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-white/40">
              Middleware B2B pour automatiser la personnalisation. Chaque commande Shopify, TikTok Shop ou Walmart
              devient un fichier prêt pour l&apos;atelier.
            </p>
          </div>
          <Col title="Produit" items={product} />
          <Col title="Canaux" items={channels} />
          <Col title="Ressources" items={resources} />
          <Col title="Entreprise" items={company} />
        </div>

        <div className="mt-12 flex items-center justify-center gap-3">
          {socials.map(({ href, label, path }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-white/55 transition hover:border-[#E11D48]/40 hover:bg-[#E11D48]/15 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden>
                <path d={path} />
              </svg>
            </a>
          ))}
        </div>

        <div
          id="legal"
          className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-white/35 sm:flex-row sm:items-center"
        >
          <p>© 2026 Customization Hub. Tous droits réservés.</p>
          <a
            href="https://nicolabs.space"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 transition hover:text-white"
          >
            Développé par NicoLabs
            <span className="text-white/25">·</span>
            nicolabs.space
          </a>
        </div>
      </div>
    </footer>
  );
}
