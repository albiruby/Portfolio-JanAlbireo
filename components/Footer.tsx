"use client";

import Link from "next/link";
import { useAppContext } from "./Providers";
import { content } from "@/lib/i18n";
import { CV_URL, EMAIL, GITHUB_URL, LINKEDIN_URL, NAV } from "@/lib/site";
import { AsciiRule } from "./ascii/AsciiRule";
import { BitmapIcon } from "./ascii/BitmapIcon";

export function Footer() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  const linkClass =
    "label inline-flex min-h-11 w-fit items-center text-[11px] underline-offset-4 transition-colors hover:underline lg:min-h-7";

  return (
    <footer className="press-black bg-ink text-paper">
      <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-8 pt-14 pb-10 md:flex-row md:items-end md:justify-between md:pt-20">
          <div>
            <p className="meta mb-4 flex items-center gap-2 text-paper/60">
              <BitmapIcon name="mail" className="h-3.5 w-3.5 text-accent" />
              {en ? "END OF TRANSMISSION" : "AKHIR TRANSMISI"}
            </p>
            <p className="display text-[clamp(3.5rem,12vw,10rem)]">
              Jan <em>Albireo</em>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`mailto:${EMAIL}`}
              className="btn border-paper bg-paper text-ink hover:border-accent hover:bg-accent hover:text-accent-ink"
            >
              {en ? "Write me an email" : "Kirim email"}
            </a>
            <a
              href={CV_URL}
              target="_blank"
              rel="noreferrer"
              className="btn border-paper/40 text-paper hover:border-paper"
            >
              {t.nav.downloadCV} ↗
            </a>
          </div>
        </div>

        <AsciiRule pattern="+-----" className="text-paper/25" />

        <div className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="meta mb-3 text-paper/50">{en ? "CONTACT" : "KONTAK"}</p>
            <a
              href={`mailto:${EMAIL}`}
              className="inline-flex min-h-11 items-center break-all text-sm underline-offset-4 hover:underline lg:min-h-0"
            >
              {EMAIL}
            </a>
            <p className="meta mt-2 text-paper/50">BOGOR · DEPOK · JAKARTA</p>
            <p className="meta mt-1 text-paper/50">POLITEKNIK NEGERI JAKARTA</p>
          </div>

          <div>
            <p className="meta mb-3 text-paper/50">{en ? "PAGES" : "HALAMAN"}</p>
            <div className="flex flex-col">
              {NAV.map((page) => (
                <Link key={page.href} href={page.href} className={`${linkClass} text-paper/70 hover:text-paper`}>
                  {t.nav[page.labelKey]}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="meta mb-3 text-paper/50">SOCIAL</p>
            <div className="flex flex-col">
              <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" className={`${linkClass} text-paper/70 hover:text-paper`}>
                LinkedIn ↗
              </a>
              <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={`${linkClass} text-paper/70 hover:text-paper`}>
                GitHub ↗
              </a>
            </div>
          </div>

          <div>
            <p className="meta mb-3 text-paper/50">STATUS</p>
            <p className="meta inline-flex items-start gap-2 text-paper">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
              {en ? "OPEN TO PROFESSIONAL COLLABORATION" : "TERBUKA UNTUK KOLABORASI PROFESIONAL"}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-paper/15 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="meta text-[10px] text-paper/50">{t.footer.copyright}</p>
          <p className="meta text-[10px] text-paper/50">
            {en ? "SET IN INSTRUMENT SERIF & IBM PLEX MONO" : "DISUSUN DENGAN INSTRUMENT SERIF & IBM PLEX MONO"}
          </p>
        </div>
      </div>
    </footer>
  );
}
