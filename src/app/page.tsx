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
import Shopify from '@/components/sections/Shopify';
import Pricing from '@/components/sections/Pricing';
import Faq from '@/components/sections/Faq';
import Contact from '@/components/sections/Contact';
import Footer from '@/components/sections/Footer';
import MotionKit from '@/components/MotionKit';

/** A white band between dark sections. Its background opens out to full width as it arrives (see MotionKit). */
function Light({ children }: { children: React.ReactNode }) {
  return (
    <div className="band light">
      <div className="band__bg" aria-hidden="true" />
      {children}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Loader />
      <Nav />
      <main id="main">
        <Hero />
        <Partners />
        <Shopify />
        <Light><Thesis /></Light>
        <Services />
        <AI />
        <Work />
        <Light><Deliverables /><Approach /></Light>
        <Studio />
        <Light><Pricing /><Faq /></Light>
        <Contact />
      </main>
      <Footer />
      <MotionKit />
    </>
  );
}
