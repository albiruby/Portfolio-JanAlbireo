import Image from "next/image";
import Link from "next/link";

const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];

/** The way into /village: one view of it in four seasons, taken from the live page by `pnpm stills`. */
export function VillageBand() {
  return (
    <section aria-labelledby="village" className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
      <h2 id="village" className="font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-none">
        One village, four seasons
      </h2>
      <p className="mt-5 max-w-[58ch] text-lg leading-relaxed text-muted">
        This Blender village runs live in the browser. Turn the year around its fountain, bring on the night, or walk its streets.
      </p>
      <Link href="/village" className="mt-7 inline-block rounded bg-gold px-5 py-2.5 text-sm font-medium text-bg active:scale-[0.98]">
        Enter the village
      </Link>
      <div className="village-band relative mt-10 pb-10">
        <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-line md:aspect-[2/1]">
          {SEASONS.map((s, i) => (
            <Image
              key={s}
              src={`/stills/village-${s.toLowerCase()}.webp`}
              alt=""
              fill
              sizes="(max-width: 1400px) 92vw, 1320px"
              className="village-slice object-cover"
              style={{ "--i": i } as React.CSSProperties}
            />
          ))}
        </div>
        <ul className="absolute inset-0 grid grid-cols-4">
          {SEASONS.map((s) => (
            <li key={s}>
              <Link href={`/village#${s.toLowerCase()}`} aria-label={`${s} in the village`} className="flex h-full items-end rounded-md text-muted transition-colors hover:text-fg">
                {s}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
