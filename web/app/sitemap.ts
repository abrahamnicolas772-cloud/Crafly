import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const updated = new Date();
  return [
    { path: "/", priority: 1, changeFrequency: "weekly" as const },
    { path: "/fr", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/pricing", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/data-deletion", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/security", priority: 0.4, changeFrequency: "monthly" as const },
  ].map(({ path, priority, changeFrequency }) => ({
    url: `https://www.customifypro.com${path}`,
    lastModified: updated,
    changeFrequency,
    priority,
  }));
}
