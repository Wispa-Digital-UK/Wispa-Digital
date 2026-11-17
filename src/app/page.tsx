import Loader from '@/components/Loader';
import Nav from '@/components/Nav';
import Hero from '@/components/sections/Hero';
import Partners from '@/components/sections/Partners';
import Thesis from '@/components/sections/Thesis';
import Services from '@/components/sections/Services';
import AI from '@/components/sections/AI';
import Work from '@/components/sections/Work';
import Deliverables from '@/components/sections/Deliverables';
import Approach from '@/components/sections/Approach';
import Studio from '@/components/sections/Studio';
import Engagements from '@/components/sections/Engagements';
import Faq from '@/components/sections/Faq';
import Contact from '@/components/sections/Contact';
import Footer from '@/components/sections/Footer';
import MotionKit from '@/components/MotionKit';

export default function Home() {
  return (
    <>
      <Loader />
      <Nav />
      <main id="main">
        <Hero />
        <Partners />
        <Thesis />
        <Services />
        <AI />
        <Work />
        <Deliverables />
        <Approach />
        <Studio />
        <Engagements />
        <Faq />
        <Contact />
      </main>
      <Footer />
      <MotionKit />
    </>
  );
}
