import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native / heavy server-only packages stay out of the bundle.
  serverExternalPackages: ["better-sqlite3", "mysql2", "mongodb", "sharp", "@react-pdf/renderer", "jszip", "fontkit"],
  async rewrites() {
    // The marketing homepage is the static site in /public.
    return { beforeFiles: [{ source: "/", destination: "/index.html" }] };
  },
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
