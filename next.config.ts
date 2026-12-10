import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native / heavy server-only packages stay out of the bundle.
  serverExternalPackages: ["better-sqlite3", "mysql2", "mongodb", "sharp", "@react-pdf/renderer", "jszip", "fontkit"],
  async rewrites() {
    // The marketing homepage is the static site in /public.
    return {
      beforeFiles: [
        { source: "/", destination: "/index.html" },
        // Service detail pages are static HTML in /public/services.
        { source: "/academy", destination: "/academy.html" },
        { source: "/services/:slug(websites|reels|ads|branding|social|personal-branding|apps|ai-agents|cybersecurity)", destination: "/services/:slug.html" },
      ],
    };
  },
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
