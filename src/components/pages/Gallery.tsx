import Image from "next/image";
import type { Shot } from "@/data/shots";
import { ShotStack } from "./ShotStack";

// Columns per kind of picture. Wide ones get the stack instead.
const GRID = {
  phone: { list: "grid-cols-2 gap-5 md:grid-cols-3 md:gap-10", frame: "overflow-hidden rounded-[22px] border border-line", sizes: "(max-width: 768px) 45vw, 340px" },
  watch: { list: "grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4", frame: "", sizes: "(max-width: 1024px) 42vw, 260px" },
  square: { list: "gap-6 md:grid-cols-2", frame: "overflow-hidden rounded-md border border-line", sizes: "(max-width: 768px) 92vw, 560px" },
  tall: { list: "grid-cols-2 gap-5 lg:grid-cols-4", frame: "overflow-hidden rounded-md border border-line", sizes: "(max-width: 1024px) 45vw, 270px" },
} as const;

/** Every other picture of a project, grouped by shape: pages stack, phones and watches stand in rows. */
export function Gallery({ shots, title }: { shots: Shot[]; title: string }) {
  if (!shots.length) return null;
  const wide = shots.filter((s) => s.kind === "wide");
  return (
    <section aria-labelledby="gallery" className="mt-24 md:mt-32">
      <h2 id="gallery" className="font-display text-[clamp(1.6rem,3vw,2.4rem)]">
        {title}
      </h2>
      {wide.length > 0 && <ShotStack shots={wide} />}
      {(Object.keys(GRID) as (keyof typeof GRID)[]).map((kind) => {
        const list = shots.filter((s) => s.kind === kind);
        if (!list.length) return null;
        const g = GRID[kind];
        return (
          <ul key={kind} className={`mt-12 grid items-start ${g.list}`}>
            {list.map((s) => (
              <li key={s.src}>
                <div className={g.frame}>
                  <Image src={s.src} alt={s.alt} width={s.w} height={s.h} sizes={g.sizes} className="h-auto w-full" />
                </div>
                <p aria-hidden className="mt-3 text-sm text-muted">
                  {s.alt}
                </p>
              </li>
            ))}
          </ul>
        );
      })}
    </section>
  );
}
