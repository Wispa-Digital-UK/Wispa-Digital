import MotionKit from '@/components/MotionKit';
import type { Metadata } from 'next';
import PageHero from '@/components/PageHero';
import Principles from '@/components/pages/Principles';
import { Disciplines, Hiring, Apply } from '@/components/pages/CareersBits';
import Light from '@/components/Light';
import Roll from '@/components/Roll';
import { Arrow } from '@/components/Icons';

export const metadata: Metadata = {
  title: 'Careers',
  description: 'Join a senior, multidisciplinary team across design, development, content, SEO and AI.',
};

export default function CareersPage() {
  return (
    <main id="main">
      <PageHero crumb="Careers" index="00" label="Careers" art="careers"
        title={<>Build what’s next, <em>with us.</em></>}
        lead="We’re a senior, multidisciplinary team across design, development, content, SEO and AI. If you care about craft and like working close to the people you build for, we’d like to meet you.">
        <a className="btn" href="mailto:hello@wispadigital.com?subject=Careers%20at%20Wispa" data-magnetic><Roll text="Send your work" /><span className="arrow"><Arrow /></span></a>
      </PageHero>
      <Light><Principles n="01" label="How we work" title={<>The way we work, <em>day to day.</em></>} /></Light>
      <Disciplines n="02" />
      <Light><Hiring n="03" /></Light>
      <Apply />
      <MotionKit />
    </main>
  );
}
