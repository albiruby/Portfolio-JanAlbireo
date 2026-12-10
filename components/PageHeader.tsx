import type { ReactNode } from "react";
import { AsciiRule } from "./ascii/AsciiRule";
import { ScrambleText } from "./ascii/ScrambleText";
import { BitmapIcon, type BitmapIconName } from "./ascii/BitmapIcon";

type PageHeaderProps = {
  index: string;
  title: ReactNode;
  description?: string;
  aside?: string;
  icon?: BitmapIconName;
};

export function PageHeader({ index, title, description, aside, icon = "web" }: PageHeaderProps) {
  return (
    <header className="dot-field border-b border-ink">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-12 pb-10 sm:px-8 md:pt-16 md:pb-12 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="meta flex items-center gap-2 text-ink">
            <BitmapIcon name={icon} className="h-3.5 w-3.5 text-accent" />
            <ScrambleText text={index} onMount />
          </p>
          {aside && <p className="meta text-muted">[ {aside} ]</p>}
        </div>
        <AsciiRule className="mt-4 text-muted/60" />
        <h1 className="display mt-6 text-[clamp(3.5rem,11vw,9rem)]">{title}</h1>
        {description && (
          <p className="mt-6 max-w-[60ch] text-[15px] leading-relaxed text-muted sm:text-base">
            {description}
          </p>
        )}
      </div>
    </header>
  );
}
