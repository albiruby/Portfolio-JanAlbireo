import Image from "next/image";
import Link from "next/link";

/** The way into /canal-town: one view at two hours, taken from the live page by `pnpm stills`. Night comes in as the picture scrolls past. */
export function CanalBand() {
  return (
    <section aria-labelledby="canal" className="mx-auto mt-24 max-w-[1400px] px-5 md:px-10">
      <Link href="/canal-town" aria-label="Enter the canal town" className="canal-band relative block aspect-[4/3] overflow-hidden rounded-md border border-line md:aspect-[2/1]">
        <Image src="/stills/canal-golden.webp" alt="The canal town at golden hour" fill sizes="(max-width: 1400px) 92vw, 1320px" className="object-cover" />
        <Image src="/stills/canal-night.webp" alt="The same view at night, with lit windows and glowing water" fill sizes="(max-width: 1400px) 92vw, 1320px" className="canal-night object-cover" />
      </Link>
      <h2 id="canal" className="mt-8 font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-none">
        Stay in town until dark
      </h2>
      <p className="mt-5 max-w-[58ch] text-lg leading-relaxed text-muted">My newest Blender world is a canal town you can row through. It builds itself in front of you, then the lamps come on.</p>
      <Link href="/canal-town" className="mt-7 inline-block rounded bg-gold px-5 py-2.5 text-sm font-medium text-bg active:scale-[0.98]">
        Enter the town
      </Link>
    </section>
  );
}
