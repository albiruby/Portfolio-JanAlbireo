import type { ReactNode } from "react";

/** One height for every demo, so the page does not jump when the craft changes. */
const ROW = "min-h-40 border-t border-line @xs:min-h-[7.25rem] @lg:min-h-[4.5rem]";

/** Holds the place of a demo that has not been opened yet. */
export const EmptyDemo = () => (
  <>
    <div className="aspect-square" />
    <div className={ROW} />
  </>
);

/** The strip under a demo: what it is on the left, its controls on the right. */
export function Bar({ children, controls }: { children: ReactNode; controls?: ReactNode }) {
  return (
    <div className={`${ROW} flex flex-wrap content-center items-center justify-between gap-x-5 gap-y-3 px-4 py-3 font-mono text-xs leading-relaxed text-muted @lg:flex-nowrap`}>
      <p className="min-w-0 max-w-[34ch]">{children}</p>
      {controls && <div className="flex flex-wrap gap-1.5 @sm:gap-2 @lg:shrink-0">{controls}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded border border-line p-0.5 text-[11px]">
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`rounded-sm px-2 py-2 @sm:px-2.5 transition-colors ${value === id ? "bg-gold text-bg" : "text-muted hover:text-fg"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
