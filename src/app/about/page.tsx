import MotionKit from '@/components/MotionKit';
import type { Metadata } from 'next';
import Link from 'next/link';
import PageHero from '@/components/PageHero';
import Thesis from '@/components/sections/Thesis';
import Principles from '@/components/pages/Principles';
import { DeptStrip, Clients } from '@/components/pages/AboutBits';
import Studio from '@/components/sections/Studio';
import Contact from '@/components/sections/Contact';
import Light from '@/components/Light';
import Roll from '@/components/Roll';
import { Arrow } from '@/components/Icons';

export const metadata: Metadata = {
  title: 'About us',
  description: 'Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team.',
};

export default function AboutPage() {
  return (
    <main id="main">
      <PageHero crumb="About us" index="00" label="About Wispa" art="about"
        title={<>One senior team. <em>One signal.</em></>}
        lead="Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team, working from Islamabad with clients in the UK and beyond.">
        <Link className="btn" href="/contact" data-magnetic><Roll text="Work with us" /><span className="arrow"><Arrow /></span></Link>
        <Link className="link" href="/careers"><Roll text="Join the team" /> <Arrow /></Link>
      </PageHero>
      <Light><Thesis n="01" /></Light>
      <Principles n="02" title={<>Four principles <em>behind every project.</em></>} />
      <Light><DeptStrip n="03" /></Light>
      <Studio n="04" />
      <Light><Clients n="05" /></Light>
      <Contact n="06" />
      <MotionKit />
    </main>
  );
}
