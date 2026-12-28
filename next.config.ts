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
      // Hiring moved under one section. Permanent, as these addresses won't come back; links already sent in
      // notifications and emails (e.g. /admin/applications?open=…) keep working, as the query string is carried over.
      { source: "/admin/careers/:path*", destination: "/admin/hiring/jobs/:path*", permanent: true },
      { source: "/admin/applications/:path*", destination: "/admin/hiring/applicants/:path*", permanent: true },
      // Shortlisted has a page of its own; people look for it under Applicants.
      { source: "/admin/hiring/applicants/shortlisted", destination: "/admin/hiring/shortlisted", permanent: false },
      { source: "/admin/hiring-pipeline", destination: "/admin/hiring/pipeline", permanent: true },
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
