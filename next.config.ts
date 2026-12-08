import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Supabase Storage serves every uploaded image from <project>.supabase.co.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  experimental: {
    serverActions: {
      // Rich-text JSON and CV uploads (max 5 MB) go through Server Actions.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
