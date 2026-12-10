"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { content } from "@/lib/i18n";
import { projectsData } from "@/lib/projects-data";
import { CV_URL, EMAIL, GITHUB_URL, LINKEDIN_URL, NAV } from "@/lib/site";
import { useAppContext } from "./Providers";

/** Fire this event from anywhere to open the palette. */
export const OPEN_PALETTE_EVENT = "ja:open-palette";

type Item = {
  id: string;
  group: string;
  label: string;
  hint: string;
  run: () => void;
};

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
};

/**
 * Keyboard-first index of the whole portfolio: every page, every project, and the
 * site actions (theme, language, CV, email). Opens with Ctrl/Cmd+K or "/".
 */
export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { lang, theme, toggleLang, toggleTheme } = useAppContext();
  const en = lang === "en";
  const t = content[lang];
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const returnFocus = useRef<HTMLElement | null>(null);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      onClose();
      router.push(href);
    };
    const pages: Item[] = NAV.map((n, i) => ({
      id: `page-${n.id}`,
      group: en ? "Pages" : "Halaman",
      label: t.nav[n.labelKey],
      hint: `${String(i).padStart(2, "0")} ${n.href}`,
      run: go(n.href),
    }));
    const projects: Item[] = projectsData.map((p, i) => ({
      id: `project-${p.slug}`,
      group: en ? "Projects" : "Proyek",
      label: p.content[lang].title,
      hint: `No. ${String(i + 1).padStart(2, "0")} · ${p.content[lang].category}`,
      run: go(`/projects/${p.slug}`),
    }));
    const open = (url: string) => () => {
      onClose();
      window.open(url, "_blank", "noopener,noreferrer");
    };
    const actions: Item[] = [
      {
        id: "act-theme",
        group: en ? "Actions" : "Aksi",
        label: theme === "light" ? (en ? "Switch to dark mode" : "Ganti ke mode gelap") : en ? "Switch to light mode" : "Ganti ke mode terang",
        hint: en ? "THEME" : "TEMA",
        run: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: "act-lang",
        group: en ? "Actions" : "Aksi",
        label: en ? "Baca dalam Bahasa Indonesia" : "Read in English",
        hint: en ? "LANGUAGE" : "BAHASA",
        run: () => {
          toggleLang(en ? "id" : "en");
          onClose();
        },
      },
      {
        id: "act-copy",
        group: en ? "Actions" : "Aksi",
        label: en ? "Copy email address" : "Salin alamat email",
        hint: EMAIL,
        run: () => {
          const ok = () => setFlash(en ? "Email copied" : "Email tersalin");
          const fail = () => setFlash(en ? "Copy failed, the address is above" : "Gagal menyalin, alamat ada di atas");
          // Older or locked-down browsers: fall back to a hidden textarea and execCommand.
          const legacy = () => {
            const ta = document.createElement("textarea");
            ta.value = EMAIL;
            ta.setAttribute("readonly", "");
            ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
            document.body.appendChild(ta);
            ta.select();
            const copied = document.execCommand("copy");
            ta.remove();
            document.querySelector<HTMLInputElement>("[role=dialog] input")?.focus();
            if (copied) ok();
            else fail();
          };
          if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(ok).catch(legacy);
          else legacy();
        },
      },
      { id: "act-cv", group: en ? "Actions" : "Aksi", label: t.nav.downloadCV, hint: "GOOGLE DRIVE ↗", run: open(CV_URL) },
      { id: "act-in", group: en ? "Actions" : "Aksi", label: "LinkedIn", hint: "in/janalbireogd ↗", run: open(LINKEDIN_URL) },
      { id: "act-gh", group: en ? "Actions" : "Aksi", label: "GitHub", hint: "albiruby ↗", run: open(GITHUB_URL) },
    ];
    return [...pages, ...projects, ...actions];
  }, [en, lang, t, theme, router, onClose, toggleLang, toggleTheme]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => `${it.label} ${it.hint} ${it.group}`.toLowerCase().includes(q));
  }, [items, query]);

  // Open / close side effects: focus, scroll lock, restore focus.
  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prev;
      returnFocus.current?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 1800);
    return () => window.clearTimeout(id);
  }, [flash]);

  // Keep the active row in view.
  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  if (!open) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      results[active]?.run();
    } else if (e.key === "Tab") {
      // The input is the only stop inside the dialog; keep focus here.
      e.preventDefault();
    }
  };

  let lastGroup = "";

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-3 pt-[10vh] sm:px-6" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={en ? "Find anything" : "Cari apa saja"}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
        className="flex max-h-[75vh] w-full max-w-[640px] flex-col border border-ink bg-paper shadow-[8px_8px_0_0_var(--accent)]"
      >
        <div className="flex items-center justify-between border-b border-ink bg-ink px-3 py-1.5 text-paper">
          <span className="meta text-[10px]">+--- {en ? "INDEX / FIND ANYTHING" : "INDEKS / CARI APA SAJA"} ---+</span>
          <span className="meta text-[10px]">ESC</span>
        </div>
        <label className="flex items-center gap-3 border-b border-ink px-4">
          <span className="font-pixel text-xl text-accent" aria-hidden="true">
            &gt;
          </span>
          <span className="sr-only">{en ? "Search pages, projects and actions" : "Cari halaman, proyek, dan aksi"}</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            placeholder={en ? "Type a page, project or action" : "Ketik halaman, proyek, atau aksi"}
            className="h-14 w-full bg-transparent font-mono text-sm text-ink outline-none placeholder:text-muted"
          />
        </label>

        <ul id={listId} role="listbox" className="flex-1 overflow-y-auto overscroll-contain py-1">
          {results.length === 0 && (
            <li className="px-4 py-8 text-center">
              <p className="font-pixel text-2xl text-muted">?? NO MATCH</p>
              <p className="mt-2 text-sm text-muted">
                {en ? "Nothing printed under that name. Try a project or a page." : "Tidak ada yang cocok. Coba nama proyek atau halaman."}
              </p>
            </li>
          )}
          {results.map((it, i) => {
            const header = it.group !== lastGroup ? it.group : null;
            lastGroup = it.group;
            const on = i === active;
            return (
              <li key={it.id} role="presentation">
                {header && <p className="meta px-4 pt-3 pb-1 text-[10px] text-muted">{header.toUpperCase()}</p>}
                <div
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={on}
                  onMouseMove={() => setActive(i)}
                  onClick={() => it.run()}
                  className={`flex min-h-11 cursor-pointer items-center justify-between gap-4 px-4 py-2 ${
                    on ? "bg-ink text-paper" : "text-ink"
                  }`}
                >
                  <span className="truncate text-sm">{it.label}</span>
                  <span className={`meta shrink-0 text-[10px] ${on ? "text-paper/70" : "text-muted"}`}>{it.hint}</span>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between gap-3 border-t border-ink px-4 py-2">
          <span className="meta text-[10px] text-muted">↑↓ {en ? "MOVE" : "PILIH"} · ENTER {en ? "OPEN" : "BUKA"}</span>
          <span className="meta text-[10px] text-accent" role="status">
            {flash ?? `${results.length} ${en ? "ENTRIES" : "ENTRI"}`}
          </span>
        </div>
      </div>
    </div>
  );
}
