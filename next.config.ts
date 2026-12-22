import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Each Vercel deployment's own id: a page left open across a deploy notices the new version and reloads, instead of
  // calling Server Actions the new build no longer has. Unset locally, where there is only ever one version.
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID,
  images: {
    // Supabase Storage serves every uploaded image from <project>.supabase.co.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  // Addresses of screens taken out of the admin and the portal (their code stays, see retiredModules). Temporary
  // redirects, so a screen can come back without browsers having cached the move.
  async redirects() {
    return [
      { source: "/admin/proposals/:path*", destination: "/admin/clients", permanent: false },
      { source: "/admin/invoices/:path*", destination: "/admin/clients", permanent: false },
      // Only the older conversations without a project still have a list of their own.
      {
        source: "/admin/messages",
        missing: [{ type: "query", key: "show", value: "unassigned" }],
        destination: "/admin/projects?attention=reply",
        permanent: false,
      },
      { source: "/admin/tasks", destination: "/admin/projects", permanent: false },
      { source: "/admin/deliverables", destination: "/admin/projects?attention=approval", permanent: false },
      { source: "/portal/proposals/:path*", destination: "/portal", permanent: false },
      { source: "/portal/invoices/:path*", destination: "/portal", permanent: false },
    ];
  },
  experimental: {
    serverActions: {
      // Rich-text JSON and CV uploads (max 5 MB) go through Server Actions.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
