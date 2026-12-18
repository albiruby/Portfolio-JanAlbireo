import { Loader } from "@/components/Loader";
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
      <main data-theme="night">
        <Hero />
        <Manifesto />
        <Work />
        <Selected />
        <DitherEdge flip />
        <BarStory />
        <DitherEdge />
        <About />
        <Craft />
        <DitherEdge flip />
        <Contact />
      </main>
    </>
  );
}
