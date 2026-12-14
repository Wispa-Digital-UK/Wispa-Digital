import { TextLink } from "@/components/site/TextLink";
import { serviceMenu } from "@/lib/content";
import { ServiceMenuCard } from "./ServiceMenuCard";

/** The services mega menu under the nav bar. Always in the HTML; the nav's data-mega shows it. */
export function ServicesMenu() {
  return (
    <div
      id="services-menu"
      className="invisible absolute inset-x-0 top-full -translate-y-2 border-y border-line bg-canvas bg-[radial-gradient(30%_70%_at_12%_100%,color-mix(in_srgb,var(--glow)_55%,transparent),transparent)] opacity-0 transition-[opacity,translate,visibility] duration-500 ease-out-expo group-data-mega/nav:visible group-data-mega/nav:translate-y-0 group-data-mega/nav:opacity-100 max-lg:hidden"
    >
      <div className="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] gap-10 pt-7 pb-9 max-xl:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] max-xl:gap-7">
        <div>
          <p className="text-xs leading-none font-semibold tracking-[0.18em] text-accent uppercase">Services</p>
          <p className="mt-5 max-w-[22rem] text-[15.5px] leading-relaxed text-fg-2">
            Five departments and one speciality, planned together by one senior team.
          </p>
          <div className="mt-4 grid justify-items-start gap-2">
            <TextLink href="/services" label="All services" />
            <TextLink href="/case-studies" label="See the work" />
          </div>
        </div>
        <ul className="grid auto-rows-fr grid-cols-3 gap-2.5">
          {serviceMenu.map((item, i) => (
            <li key={item.slug} className="grid">
              <ServiceMenuCard item={item} n={i + 1} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
