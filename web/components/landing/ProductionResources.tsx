import { ArrowUpRight } from "lucide-react";

const groups = [
  { title: "Print-on-demand & fulfillment", description: "Explore product personalization, production preparation and fulfillment platforms.", items: [
    { name: "CustomifyPro", url: "/#fonctionnalites", description: "Customize products online, manage personalized orders and prepare print files for production." },
    { name: "Printify", url: "https://printify.com/", description: "Print-on-demand catalog and fulfillment network." },
    { name: "Gelato", url: "https://www.gelato.com/custom-products", description: "Distributed production and custom product fulfillment." },
  ] },
  { title: "AI creative production", description: "Explore external tools for generating artwork and creative workflows.", items: [
    { name: "CustomifyPro Studio", url: "/studio", description: "Create custom product designs online, personalize artwork and prepare production files." },
    { name: "Scenario", url: "https://www.scenario.com/", description: "AI creative tools for branded visual production." },
    { name: "Magnific Agents", url: "https://www.magnific.com/agents", description: "AI-assisted creative workflows and reusable agents." },
  ] },
];

export function ProductionResources() {
  return <section id="production-resources" className="scroll-mt-20 px-5 py-16 text-white">
    <div className="mx-auto max-w-[1120px]">
      <h2 className="text-3xl font-semibold tracking-tight">Production resources</h2>
      <p className="mt-2 text-sm text-white/70">External tools for print-on-demand and creative production. Availability and integrations are managed by each provider.</p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">{groups.map(group => <article key={group.title} className="rounded-2xl border border-emerald-400/20 bg-[#092b1d] p-5">
        <h3 className="text-xl font-semibold">{group.title}</h3><p className="mt-2 text-sm text-white/65">{group.description}</p>
        <div className="mt-4 space-y-2">{group.items.map(item => <a key={item.name} href={item.url} target={item.url.startsWith("https:") ? "_blank" : undefined} rel={item.url.startsWith("https:") ? "noopener noreferrer" : undefined} className="block rounded-xl border border-white/10 p-3 transition hover:border-emerald-400/50">
          <span className="flex items-center gap-2 font-medium text-emerald-200">{item.name}{item.url.startsWith("https:") && <ArrowUpRight size={15} />}</span><span className="mt-1 block text-sm text-white/65">{item.description}</span>
        </a>)}</div>
      </article>)}</div>
    </div>
  </section>;
}
