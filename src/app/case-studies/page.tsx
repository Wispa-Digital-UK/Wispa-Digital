import MotionKit from '@/components/MotionKit';
import type { Metadata } from 'next';
import Link from 'next/link';
import PageHero from '@/components/PageHero';
import Partners from '@/components/sections/Partners';
import CaseChapters from '@/components/pages/CaseChapters';
import Contact from '@/components/sections/Contact';
import Roll from '@/components/Roll';
import { Arrow } from '@/components/Icons';

export const metadata: Metadata = {
  title: 'Case studies',
  description: 'Selected Wispa Digital engagements across commerce, brand, websites and applied AI.',
};

export default function CaseStudiesPage() {
  return (
    <main id="main">
      <PageHero crumb="Case studies" index="00" label="Selected work" art="work"
        title={<>Work that <em>shows the work.</em></>}
        lead="Selected engagements across commerce, brand, websites and applied AI. Each one is a connected system, not a one-off deliverable.">
        <Link className="btn" href="/contact" data-magnetic><Roll text="Start a project" /><span className="arrow"><Arrow /></span></Link>
      </PageHero>
      <Partners />
      <CaseChapters />
      <Contact n="05" />
      <MotionKit />
    </main>
  );
}
