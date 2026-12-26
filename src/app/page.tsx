import { Loader } from "@/components/Loader";
import { World } from "@/components/World";
import { Hero } from "@/components/Hero";
import { Manifesto } from "@/components/Manifesto";
import { Work } from "@/components/Work";
import { Selected } from "@/components/Selected";
import { About } from "@/components/About";
import { Craft } from "@/components/Craft";
import { Contact } from "@/components/Contact";
import { BarStory } from "@/components/BarStory";
import { DitherEdge } from "@/components/fx/DitherEdge";

export default function Home() {
  return (
    <>
      <Loader />
      <main data-theme="night" className="relative">
        <World />
        <Hero />
        <Manifesto />
        <Work />
        {/* These sections cover the world. The trip goes on under them. */}
        <div className="relative bg-bg">
          <Selected />
          <DitherEdge flip />
          <BarStory />
          <DitherEdge />
          <About />
          <Craft />
        </div>
        <Contact />
      </main>
    </>
  );
}
