"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GithubLogo, List, X } from "@phosphor-icons/react";
import { CRAFT, PROFILE } from "@/data/projects";
import { PaletteButton } from "./CommandPalette";
import { StarDistance } from "./StarDistance";

/** Simple geometric mark: the two stars of Albireo. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 16" className={className} aria-hidden>
      <circle cx="8" cy="8" r="6" fill="var(--gold)" />
      <circle cx="22" cy="8" r="3.5" fill="var(--blue)" />
    </svg>
  );
}

const LINKS = [
  { href: "/work", label: "Work" },
  { href: CRAFT.web.path, label: "Websites" },
  { href: CRAFT.watch.path, label: "Watch faces" },
  { href: CRAFT["3d"].path, label: "3D worlds" },
  { href: CRAFT.game.path, label: "Games" },
  { href: "/desk", label: "Desk" },
  { href: "/lab", label: "Lab" },
  { href: "/about", label: "About" },
  { href: PROFILE.cv, label: "CV" },
];

function isActive(pathname: string, href: string) {
  if (href === "/work") return pathname === "/work" || pathname.startsWith("/work/page");
  return pathname === href;
}

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const home = pathname === "/";

  // Escape closes the phone menu; its links close it on click.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className="pointer-events-none absolute inset-0 h-24 bg-gradient-to-b from-bg/90 to-transparent" />
      <nav aria-label="Main" className="relative mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-6 px-5 md:px-10">
        <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2.5 text-[15px] font-medium tracking-tight">
          <Mark className="h-3.5 w-auto" />
          Albireo
        </Link>
        <ul className="hidden items-center gap-5 text-sm xl:gap-6 text-muted lg:flex">
          {LINKS.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative whitespace-nowrap transition-colors hover:text-fg ${active ? "text-fg" : ""}`}
                >
                  {l.label}
                  {active && <span aria-hidden className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-gold" />}
                </Link>
              </li>
            );
          })}
          <li>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="flex items-center transition-colors hover:text-fg"
            >
              <GithubLogo size={17} aria-hidden />
            </a>
          </li>
        </ul>
        <div className="flex items-center gap-3 xl:gap-4">
          {home && <StarDistance className="hidden 2xl:inline" />}
          <PaletteButton className="hidden size-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-fg/40 hover:text-fg sm:grid" />
          <Link
            href={home ? "#contact" : "/#contact"}
            className="whitespace-nowrap rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg transition-transform active:scale-[0.98]"
          >
            Get in touch
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
            className="grid size-10 place-items-center rounded-full border border-line lg:hidden"
          >
            {open ? <X size={18} /> : <List size={18} />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="relative border-y border-line bg-bg px-5 pb-8 pt-2 lg:hidden">
          <ul className="space-y-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(pathname, l.href) ? "page" : undefined}
                  className="block py-2 font-display text-3xl aria-[current=page]:text-gold"
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li onClick={() => setOpen(false)}>
              <PaletteButton className="mt-4 flex items-center gap-3 rounded-full border border-line px-5 py-3">Search and commands</PaletteButton>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
