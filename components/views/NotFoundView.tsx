"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { AsciiRule } from "@/components/ascii/AsciiRule";
import { OPEN_PALETTE_EVENT } from "@/components/CommandPalette";

// "404" set in a 5x7 bitmap face, one string per row.
const GLYPH_404 = [
  "#...#  .###.  #...#",
  "#...#  #...#  #...#",
  "#...#  #..##  #...#",
  "#####  #.#.#  #####",
  "....#  ##..#  ....#",
  "....#  #...#  ....#",
  "....#  .###.  ....#",
];

export function NotFoundView() {
  const { lang } = useAppContext();
  const pathname = usePathname();
  const en = lang === "en";

  return (
    <PageFrame>
      <section className="dot-field border-b border-ink">
        <div className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
          <p className="meta text-ink">ERR / {en ? "MISPRINT" : "SALAH CETAK"}</p>
          <AsciiRule className="mt-4 text-muted/60" />

          <div className="mt-10 grid items-end gap-10 lg:grid-cols-[auto_1fr]">
            <div
              aria-hidden="true"
              className="grid w-[min(82vw,26rem)] gap-[3px]"
              style={{ gridTemplateColumns: `repeat(${GLYPH_404[0].length}, minmax(0, 1fr))` }}
            >
              {GLYPH_404.flatMap((row, r) =>
                row.split("").map((ch, c) => (
                  <span
                    key={`${r}-${c}`}
                    className={`aspect-square ${
                      ch === "#" ? "bg-accent" : ch === "." ? "m-auto h-1 w-1 bg-line" : ""
                    }`}
                  />
                ))
              )}
            </div>

            <div>
              <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">
                {en ? (
                  <>
                    Never <em className="text-accent">printed.</em>
                  </>
                ) : (
                  <>
                    Tidak pernah <em className="text-accent">dicetak.</em>
                  </>
                )}
              </h1>
              <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-muted">
                {en ? "There is no page at " : "Tidak ada halaman di "}
                <code className="font-mono text-ink">{pathname}</code>
                {en
                  ? ". The link may be old, or the address has a typo."
                  : ". Tautannya mungkin lama, atau alamatnya salah ketik."}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/" className="btn btn-solid">
                  {en ? "Back to the front page" : "Kembali ke beranda"}
                </Link>
                <Link href="/projects" className="btn btn-outline">
                  {en ? "See all projects" : "Lihat semua proyek"}
                </Link>
                <button
                  onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
                  className="btn btn-outline"
                >
                  {en ? "Search the index" : "Cari di indeks"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
