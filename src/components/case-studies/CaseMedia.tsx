import CaseArt from "@/components/CaseArt";
import { CmsImage } from "@/components/ui/CmsImage";
import { ISF_POSTER } from "@/lib/case-pages";
import type { CaseMediaProps } from "@/types/site";
import { CaseFilm } from "./CaseFilm";

const fill = "absolute inset-0 size-full object-cover transition-transform duration-[1100ms] ease-out-expo group-hover:scale-[1.04]";

/**
 * A case study's visual. The drawn artworks animate only while `active`; Interior Shop Fitters shows its
 * before/after film (or a still of it on cards); anything else uses the cover image, or a plain gradient without one.
 */
export function CaseMedia({ item, active, film = false }: CaseMediaProps) {
  if (item.art === "isf") {
    if (film) return <CaseFilm />;
    // eslint-disable-next-line @next/next/no-img-element -- a static poster in /public, already sized for cards
    return <img className={fill} src={ISF_POSTER} alt="" loading="lazy" decoding="async" />;
  }
  if (item.art) return <CaseArt kind={item.art} active={active} />;
  if (item.cover) return <CmsImage image={item.cover} fill alt="" sizes="(min-width: 700px) 50vw, 100vw" className={fill} />;
  return (
    <div
      className="absolute inset-0 bg-[radial-gradient(90%_80%_at_80%_0%,rgb(47_201_207/0.28),transparent_60%),linear-gradient(160deg,#0b3540,#04121b_78%)]"
      aria-hidden="true"
    />
  );
}
