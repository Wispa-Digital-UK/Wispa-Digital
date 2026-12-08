import MotionKit from "@/components/MotionKit";
import Loader from "@/components/Loader";
import Hero from "@/components/sections/Hero";
import Partners from "@/components/sections/Partners";
import Thesis from "@/components/sections/Thesis";
import Services from "@/components/sections/Services";
import AI from "@/components/sections/AI";
import Work from "@/components/sections/Work";
import Deliverables from "@/components/sections/Deliverables";
import Approach from "@/components/sections/Approach";
import Studio from "@/components/sections/Studio";
import Shopify from "@/components/sections/Shopify";
import Pricing from "@/components/sections/Pricing";
import Light from "@/components/Light";
import Faq from "@/components/sections/Faq";
import Contact from "@/components/sections/Contact";

export default function Home() {
  return (
    <>
      <Loader />
      <main id="main">
        <Hero />
        <Partners />
        <Shopify />
        <Light>
          <Thesis />
        </Light>
        <Services />
        <AI />
        <Work />
        <Light>
          <Deliverables />
          <Approach />
        </Light>
        <Studio />
        <Light>
          <Pricing />
          <Faq />
        </Light>
        <Contact />
        <MotionKit />
      </main>
    </>
  );
}
