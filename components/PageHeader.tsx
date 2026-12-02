type PageHeaderProps = {
  index: string;
  title: string;
  description?: string;
  aside?: string;
};

export function PageHeader({ index, title, description, aside }: PageHeaderProps) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-12 pb-8 sm:px-8 md:pt-16 md:pb-10 lg:px-12">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="meta text-muted">{index}</p>
          {aside && <p className="meta text-muted">{aside}</p>}
        </div>
        <h1 className="display mt-4 text-5xl sm:text-6xl md:text-7xl">{title}</h1>
        {description && (
          <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-muted sm:text-base">
            {description}
          </p>
        )}
      </div>
    </header>
  );
}
