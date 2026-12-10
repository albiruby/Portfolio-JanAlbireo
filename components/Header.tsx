"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useAppContext } from "./Providers";
import { content } from "@/lib/i18n";
import { CV_URL, NAV } from "@/lib/site";
import { LocalClock } from "./ascii/LocalClock";
import { ScrambleText } from "./ascii/ScrambleText";
import { ScrollProgress } from "./ascii/ScrollProgress";
import { CommandPalette, OPEN_PALETTE_EVENT } from "./CommandPalette";

export function Header() {
  const { lang, theme, toggleLang, toggleTheme } = useAppContext();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  // Ctrl/Cmd+K anywhere, or "/" when not typing, opens the index.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest("input, textarea, [contenteditable=true]");
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    const onOpen = () => setPaletteOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);
  const pathname = usePathname();
  const t = content[lang];
  const en = lang === "en";

  const isActive = (id: string) => {
    if (id === "home") return pathname === "/";
    if (id === "work") return pathname.startsWith("/projects");
    return pathname === `/${id}`;
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-ink bg-paper">
      {/* Masthead strip: static, like the slug line on a printed page. */}
      <div className="press-black bg-ink text-paper">
        <div className="mx-auto flex h-7 w-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <p className="meta text-[10px]">PORTFOLIO 2026 / {en ? "INTERACTIVE MEDIA" : "MEDIA INTERAKTIF"}</p>
          <p className="meta hidden items-center gap-2 text-[10px] sm:flex">
            BOGOR · DEPOK · JAKARTA <span className="text-paper/40" aria-hidden="true">/</span> <LocalClock />
          </p>
          <p className="meta hidden items-center gap-2 text-[10px] md:flex">
            <span className="h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
            {en ? "OPEN TO PROFESSIONAL COLLABORATION" : "TERBUKA UNTUK KOLABORASI PROFESIONAL"}
          </p>
        </div>
      </div>

      <div className="mx-auto flex h-[4.25rem] w-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <Link href="/" className="flex min-h-11 items-center" title="Jan Albireo Portfolio">
          <span className="display text-[1.75rem] leading-none">
            Jan <em className="text-accent">Albireo</em>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV.map((item, i) => {
            const active = isActive(item.id);
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`label px-2.5 py-1.5 text-[11px] transition-colors ${
                  active ? "bg-ink text-paper" : "text-muted hover:text-ink"
                }`}
              >
                <span className={`font-pixel text-[13px] ${active ? "text-paper/60" : "text-muted"}`} aria-hidden="true">
                  {String(i).padStart(2, "0")}{" "}
                </span>
                <ScrambleText text={t.nav[item.labelKey].toUpperCase()} />
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setPaletteOpen(true)}
            aria-label={en ? "Find anything (Ctrl+K)" : "Cari apa saja (Ctrl+K)"}
            aria-haspopup="dialog"
            className="label hidden h-8 items-center gap-2 border border-ink px-2.5 text-[10px] text-ink transition-colors hover:bg-ink hover:text-paper lg:flex"
          >
            {en ? "FIND" : "CARI"} <span className="font-pixel text-[12px] text-accent">/</span>
          </button>
          <div className="flex items-center border border-ink">
            {(["en", "id"] as const).map((code) => (
              <button
                key={code}
                onClick={() => toggleLang(code)}
                aria-label={code === "en" ? "Switch to English" : "Ganti ke Bahasa Indonesia"}
                aria-pressed={lang === code}
                className={`label h-11 px-3 text-[10px] lg:h-8 lg:px-2.5 transition-colors ${
                  lang === code ? "bg-ink text-paper" : "text-muted hover:text-ink"
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            className="flex h-11 w-11 items-center justify-center border border-ink text-ink transition-colors hover:bg-ink hover:text-paper lg:h-8 lg:w-8"
          >
            {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>

          <a href={CV_URL} target="_blank" rel="noreferrer" className="btn btn-solid hidden h-8 py-0 xl:inline-flex">
            {t.nav.downloadCV} ↗
          </a>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="flex h-11 w-11 items-center justify-center border border-ink text-ink lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-nav" className="border-t border-line bg-paper lg:hidden">
          <nav className="mx-auto flex w-full max-w-[1400px] flex-col px-5 py-2 sm:px-8" aria-label="Mobile">
            {NAV.map((item, i) => {
              const active = isActive(item.id);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className="flex items-baseline gap-4 border-b border-line py-3.5"
                >
                  <span className={`font-pixel w-6 text-base ${active ? "text-accent" : "text-muted"}`}>
                    {String(i).padStart(2, "0")}
                  </span>
                  <span className={`display text-3xl ${active ? "text-ink" : "text-muted"}`}>
                    {t.nav[item.labelKey]}
                  </span>
                </Link>
              );
            })}
            <button
              onClick={() => {
                setMenuOpen(false);
                setPaletteOpen(true);
              }}
              className="btn btn-outline mt-4 w-full"
            >
              {en ? "Find a page or project" : "Cari halaman atau proyek"}
            </button>
            <a href={CV_URL} target="_blank" rel="noreferrer" className="btn btn-solid my-4 w-full">
              {t.nav.downloadCV} ↗
            </a>
          </nav>
        </div>
      )}
      <ScrollProgress />
      <CommandPalette open={paletteOpen} onClose={closePalette} />
    </header>
  );
}
