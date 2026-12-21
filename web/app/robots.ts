import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/", "/merchant/", "/dashboard/", "/studio", "/login", "/signup", "/checkout", "/console/"] },
    sitemap: "https://www.customifypro.com/sitemap.xml",
    host: "https://www.customifypro.com",
  };
}
