import Link from "next/link";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react/dist/ssr";

/** Numbered pagination. Colours come from the page theme. */
export function Pagination({
  current,
  total,
  hrefFor,
  label = "Pages",
  unit = "Page",
}: {
  current: number;
  total: number;
  hrefFor: (n: number) => string;
  label?: string;
  unit?: string;
}) {
  const pages = Array.from({ length: total }, (_, i) => i + 1);
  const edge = "grid size-11 place-items-center rounded-full border border-line transition-colors";
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-center gap-3 font-mono text-sm">
      {current > 1 ? (
        <Link href={hrefFor(current - 1)} aria-label={`Previous ${unit.toLowerCase()}`} className={`${edge} hover:border-fg/50`}>
          <ArrowLeft size={16} />
        </Link>
      ) : (
        <span aria-hidden className={`${edge} opacity-30`}>
          <ArrowLeft size={16} />
        </span>
      )}
      <span className="px-2 text-xs text-muted">{unit}</span>
      <ol className="flex items-center gap-2">
        {pages.map((n) => (
          <li key={n}>
            <Link
              href={hrefFor(n)}
              aria-current={n === current ? "page" : undefined}
              aria-label={`${unit} ${n}`}
              className={`grid size-11 place-items-center rounded-full tabular-nums transition-colors ${
                n === current ? "bg-gold text-bg" : "text-muted hover:text-fg"
              }`}
            >
              {String(n).padStart(2, "0")}
            </Link>
          </li>
        ))}
      </ol>
      {current < total ? (
        <Link href={hrefFor(current + 1)} aria-label={`Next ${unit.toLowerCase()}`} className={`${edge} hover:border-fg/50`}>
          <ArrowRight size={16} />
        </Link>
      ) : (
        <span aria-hidden className={`${edge} opacity-30`}>
          <ArrowRight size={16} />
        </span>
      )}
    </nav>
  );
}
