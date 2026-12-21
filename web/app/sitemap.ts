import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/pricing", "/privacy", "/terms", "/data-deletion", "/security"].map(path => ({
    url: `https://www.customifypro.com${path}`,
  }));
}
