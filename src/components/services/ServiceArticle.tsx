import Light from "@/components/Light";
import PageHero from "@/components/PageHero";
import Approach from "@/components/sections/Approach";
import Contact from "@/components/sections/Contact";
import { servicePath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { pageSectionContent } from "@/lib/page-builder";
import { caseStudiesFor, serviceNumber } from "@/lib/service-pages";
import { listPublishedCaseStudies } from "@/services/case-studies";
import { getPageDocument } from "@/services/page-builder";
import { listPublishedServices } from "@/services/service-catalog";
import type { SlugArticleProps } from "@/types/site";
import { ServiceLinks } from "./ServiceLinks";
import { ServiceScope } from "./ServiceScope";
import { ServiceWork } from "./ServiceWork";

/**
 * One service: the hero, what's included, the case studies tagged with it, the process, related services and the contact band.
 * The process and contact copy come from the Services page in the page editor, so they stay the same across services.
 */
export async function ServiceArticle({ params }: SlugArticleProps) {
  const { slug } = await params;
  const [services, cases, servicesPage] = await Promise.all([listPublishedServices(), listPublishedCaseStudies(), getPageDocument("services")]);
  const service = services.find((s) => s.slug === slug);
  if (!service) return redirectOrNotFound(servicePath(slug));

  return (
    <>
      <PageHero
        n="00"
        index={serviceNumber(services, service.slug)}
        parent={{ href: "/services", label: "Services" }}
        content={{
          crumb: service.title,
          label: service.isSpeciality ? "Our speciality" : "Department",
          art: "services",
          title: service.headline || service.title,
          lead: service.intro || service.shortDescription,
          primaryLabel: "Start a project",
          primaryHref: "/contact",
          secondaryLabel: "What’s included",
          secondaryHref: "#whats-included",
        }}
      />
      <Light>
        <ServiceScope n="01" service={service} />
      </Light>
      <ServiceWork n="02" service={service} cases={caseStudiesFor(cases, service)} />
      <Light>
        <Approach n="03" content={pageSectionContent(servicesPage, "services", "approach")} />
      </Light>
      <ServiceLinks n="04" service={service} services={services} />
      <Contact n="05" content={pageSectionContent(servicesPage, "services", "contact")} />
    </>
  );
}
