import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SeoTabs } from "@/components/admin/seo/SeoTabs";

/** The SEO Hub: one header and its section tabs over every SEO page. */
export default function SeoLayout({ children }: LayoutProps<"/admin/seo">) {
  return (
    <>
      <AdminPageHeader
        title="SEO"
        description="How the site shows up in Google and when it's shared: health, search listings, structured data, redirects and crawling."
      />
      <SeoTabs />
      {children}
    </>
  );
}
