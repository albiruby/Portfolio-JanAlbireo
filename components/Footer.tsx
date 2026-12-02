"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useAppContext } from "./Providers";
import { content } from "@/lib/i18n";

const CV_URL =
  "https://drive.google.com/file/d/1sBHN8_QaZRGmizCfE9HebSMYU1p-yPzo/view?usp=drive_link";

const PAGES = [
  { label: "HOME", href: "/" },
  { label: "WORK", href: "/projects" },
  { label: "ABOUT", href: "/about" },
  { label: "SKILLS", href: "/skills" },
  { label: "EDUCATION", href: "/education" },
  { label: "CONTACT", href: "/contact" },
] as const;

export function Footer() {
  const { lang } = useAppContext();
  const t = content[lang];

  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-6 py-12 md:flex-row md:items-end md:justify-between md:py-16">
          <div>
            <p className="meta mb-3 text-muted">PRESENTED BY</p>
            <p className="display text-[clamp(2.6rem,9vw,6.5rem)]">JAN ALBIREO</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/contact" className="btn btn-solid">
              CONTACT
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <a href={CV_URL} target="_blank" rel="noreferrer" className="btn btn-outline">
              {t.nav.downloadCV}
            </a>
          </div>
        </div>

        <div className="grid gap-8 border-t border-line py-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="meta mb-3 text-muted">CONTACT</p>
            <a
              href="mailto:janalbireo123@gmail.com"
              className="text-sm underline-offset-4 transition-colors hover:underline"
            >
              janalbireo123@gmail.com
            </a>
            <p className="meta mt-2 text-muted">BOGOR · DEPOK · JAKARTA</p>
            <p className="meta mt-2 text-muted">POLITEKNIK NEGERI JAKARTA</p>
          </div>

          <div>
            <p className="meta mb-3 text-muted">PAGES</p>
            <div className="flex flex-col gap-1.5">
              {PAGES.map((page) => (
                <Link
                  key={page.href}
                  href={page.href}
                  className="label text-[11px] text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                >
                  {page.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="meta mb-3 text-muted">SOCIAL</p>
            <div className="flex flex-col gap-1.5">
              <a
                href="https://linkedin.com/in/janalbireogd"
                target="_blank"
                rel="noreferrer"
                className="label text-[11px] text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
              >
                LINKEDIN
              </a>
              <a
                href="https://github.com/albiruby"
                target="_blank"
                rel="noreferrer"
                className="label text-[11px] text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
              >
                GITHUB
              </a>
            </div>
          </div>

          <div>
            <p className="meta mb-3 text-muted">STATUS</p>
            <p className="meta inline-flex items-center gap-2 text-ink">
              <span className="h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
              OPEN TO PROFESSIONAL COLLABORATION
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-line py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="meta text-[10px] text-muted">{t.footer.copyright} · ALL RIGHTS RESERVED</p>
          <p className="meta text-[10px] text-muted">DESIGNED &amp; BUILT BY JAN ALBIREO</p>
        </div>
      </div>
    </footer>
  );
}
