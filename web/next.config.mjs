/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep the dev server's webpack chunks separate from production builds.
  // Sharing `.next` can leave the dev runtime pointing at chunks overwritten by `next build`.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    }];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
};

export default nextConfig;
