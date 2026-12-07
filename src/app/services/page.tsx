import MotionKit from '@/components/MotionKit';
import type { Metadata } from 'next';
import Link from 'next/link';
import PageHero from '@/components/PageHero';
import Departments from '@/components/pages/Departments';
import Shopify from '@/components/sections/Shopify';
import Approach from '@/components/sections/Approach';
import Faq from '@/components/sections/Faq';
import Contact from '@/components/sections/Contact';
import Light from '@/components/Light';
import Roll from '@/components/Roll';
import { Arrow } from '@/components/Icons';

export const metadata: Metadata = {
  title: 'Services',
  description: 'Design, development, content, SEO and AI from one senior team, with custom Shopify themes and apps as our speciality.',
};

export default function ServicesPage() {
  return (
    <main id="main">
      <PageHero crumb="Services" index="00" label="Services" art="services"
        title={<>Five departments. <em>One senior team.</em></>}
        lead="Design, development, content, SEO and AI under one roof, planned together so every piece of work pulls in the same direction.">
        <Link className="btn" href="/contact" data-magnetic><Roll text="Start a project" /><span className="arrow"><Arrow /></span></Link>
        <Link className="link" href="/case-studies"><Roll text="See the work" /> <Arrow /></Link>
      </PageHero>
      <Light><Departments /></Light>
      <Shopify n="02" />
      <Light><Approach n="03" /><Faq n="04" /></Light>
      <Contact n="05" />
      <MotionKit />
    </main>
  );
}
