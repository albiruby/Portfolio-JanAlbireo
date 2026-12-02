"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Download, Menu, Moon, Sun, X } from "lucide-react";
import { useAppContext } from "./Providers";
import { content } from "@/lib/i18n";

const NAV = [
  { id: "home", labelKey: "home", href: "/" },
  { id: "work", labelKey: "work", href: "/projects" },
  { id: "about", labelKey: "about", href: "/about" },
  { id: "skills", labelKey: "skills", href: "/skills" },
  { id: "education", labelKey: "education", href: "/education" },
  { id: "contact", labelKey: "contact", href: "/contact" },
] as const;

const CV_URL =
  "https://drive.google.com/file/d/1sBHN8_QaZRGmizCfE9HebSMYU1p-yPzo/view?usp=drive_link";

export function Header() {
  const { lang, theme, toggleLang, toggleTheme } = useAppContext();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const t = content[lang];

  const isActive = (id: string) => {
    if (id === "home") return pathname === "/";
    if (id === "work") return pathname.startsWith("/projects");
    return pathname === `/${id}`;
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line bg-paper">
      <div className="border-b border-line">
        <div className="mx-auto flex h-8 w-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <p className="meta text-[9px] text-muted">JAN ALBIREO / PORTFOLIO 2026</p>
          <p className="meta hidden text-[9px] text-muted sm:block">BOGOR · DEPOK · JAKARTA</p>
          <p className="meta hidden items-center gap-2 text-[9px] text-ink sm:flex">
            <span className="h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
            OPEN TO PROFESSIONAL COLLABORATION
          </p>
        </div>
      </div>

      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8 md:h-[76px] lg:px-12">
        <Link href="/" className="group flex items-center gap-3" title="Jan Albireo Portfolio">
          <span className="display text-[1.8rem] leading-none">
            JA<span className="text-muted transition-colors group-hover:text-ink">.</span>
          </span>
          <span className="hidden h-8 w-px bg-line sm:block" aria-hidden="true" />
          <span className="hidden flex-col sm:flex">
            <span className="label text-[10px] leading-tight">JAN ALBIREO</span>
            <span className="meta text-[9px] leading-tight text-muted">INTERACTIVE MEDIA</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive(item.id) ? "page" : undefined}
              className={`label text-[11px] underline-offset-4 transition-colors hover:text-ink hover:underline ${
                isActive(item.id) ? "text-ink underline" : "text-muted"
              }`}
            >
              {t.nav[item.labelKey]}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center border border-line">
            <button
              onClick={() => toggleLang("en")}
              aria-label="Switch to English"
              aria-pressed={lang === "en"}
              className={`label px-2.5 py-1.5 text-[10px] transition-colors ${
                lang === "en" ? "bg-ink text-paper" : "text-muted hover:text-ink"
              }`}
            >
              EN
            </button>
            <span className="h-full w-px self-stretch bg-line" aria-hidden="true" />
            <button
              onClick={() => toggleLang("id")}
              aria-label="Switch to Indonesian"
              aria-pressed={lang === "id"}
              className={`label px-2.5 py-1.5 text-[10px] transition-colors ${
                lang === "id" ? "bg-ink text-paper" : "text-muted hover:text-ink"
              }`}
            >
              ID
            </button>
          </div>

          <button
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-ink hover:text-ink"
          >
            {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>

          <a href={CV_URL} target="_blank" rel="noreferrer" className="btn btn-solid hidden lg:inline-flex">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {t.nav.downloadCV}
          </a>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            className="flex h-8 w-8 items-center justify-center border border-line text-ink lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-line bg-paper lg:hidden">
          <nav className="mx-auto flex w-full max-w-[1400px] flex-col px-5 py-2 sm:px-8" aria-label="Mobile">
            {NAV.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={isActive(item.id) ? "page" : undefined}
                className={`label border-b border-line py-3 text-[11px] transition-colors hover:text-ink ${
                  isActive(item.id) ? "text-ink" : "text-muted"
                }`}
              >
                {t.nav[item.labelKey]}
              </Link>
            ))}
            <a href={CV_URL} target="_blank" rel="noreferrer" className="btn btn-solid my-4 w-full">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t.nav.downloadCV}
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
