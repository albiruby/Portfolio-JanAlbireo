import Link from "next/link";

type PaginationProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  perPage: number;
  lang: "en" | "id";
  basePath?: string;
};

export function Pagination({
  page,
  totalPages,
  totalItems,
  perPage,
  lang,
  basePath = "/projects",
}: PaginationProps) {
  const en = lang === "en";
  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, totalItems);
  const pad = (value: number) => String(value).padStart(2, "0");
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const navLink = (target: number) => (target === 1 ? basePath : `${basePath}?page=${target}`);

  return (
    <nav
      aria-label={en ? "Project pagination" : "Navigasi halaman proyek"}
      className="mt-12 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="meta text-muted">
        {en ? "SHOWING" : "MENAMPILKAN"} {pad(start)}-{pad(end)} / {pad(totalItems)}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {page > 1 ? (
          <Link
            href={navLink(page - 1)}
            rel="prev"
            className="label border border-line px-3 py-2 transition-colors hover:border-ink"
          >
            &larr; {en ? "PREV" : "SEBELUM"}
          </Link>
        ) : (
          <span className="label cursor-not-allowed border border-line px-3 py-2 text-muted/50" aria-disabled="true">
            &larr; {en ? "PREV" : "SEBELUM"}
          </span>
        )}

        {pages.map((target) => (
          <Link
            key={target}
            href={navLink(target)}
            aria-current={target === page ? "page" : undefined}
            className={`meta border px-3 py-2 transition-colors ${
              target === page
                ? "border-ink bg-ink text-paper"
                : "border-line text-muted hover:border-ink hover:text-ink"
            }`}
          >
            {pad(target)}
          </Link>
        ))}

        {page < totalPages ? (
          <Link
            href={navLink(page + 1)}
            rel="next"
            className="label border border-line px-3 py-2 transition-colors hover:border-ink"
          >
            {en ? "NEXT" : "BERIKUT"} &rarr;
          </Link>
        ) : (
          <span className="label cursor-not-allowed border border-line px-3 py-2 text-muted/50" aria-disabled="true">
            {en ? "NEXT" : "BERIKUT"} &rarr;
          </span>
        )}
      </div>
    </nav>
  );
}
