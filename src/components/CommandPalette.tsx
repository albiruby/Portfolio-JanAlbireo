"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Bird, DownloadSimple, FileText, GithubLogo, LinkedinLogo, MagnifyingGlass, Shuffle, StackSimple, type Icon } from "@phosphor-icons/react";
import { CRAFT, PROFILE, PROJECTS, disciplineLabel, projectPath } from "@/data/projects";
import { useReducedMotion } from "@/lib/motion";
import { announceLeave } from "./fx/PageTransition";
import { cue } from "./critters/Critters";
import { dropPage } from "./Gravity";

const EVENT = "albireo:palette";
export function openPalette() {
  window.dispatchEvent(new Event(EVENT));
}

type Entry = { title: string; kind: string; words?: string; thumb?: string; icon?: Icon; path?: string; run?: () => void };

const PAGES: Entry[] = [
  { title: "Home", path: "/" },
  { title: "Work", path: "/work", words: "projects all contact sheet constellation" },
  { title: "Websites", path: CRAFT.web.path },
  { title: "Watch faces", path: CRAFT.watch.path, words: "garmin connect iq" },
  { title: "3D worlds", path: CRAFT["3d"].path, words: "blender modelling sculpting texturing rigging animating rendering" },
  { title: "Enter the village", path: "/village", words: "four seasons 3d blender live walk spring summer autumn winter" },
  { title: "Enter the canal town", path: "/canal-town", words: "golden hour 3d blender live walk boat row night square fountain" },
  { title: "Games", path: CRAFT.game.path, words: "roblox" },
  { title: "Desk", path: "/desk" },
  { title: "Lab", path: "/lab", words: "sand ascii loop dither camera keyboard toys" },
  { title: "Twin stars", path: "/twin", words: "windows binary double" },
  { title: "About", path: "/about" },
  { title: "CV", path: PROFILE.cv, words: "resume" },
].map((p) => ({ ...p, kind: "Page", icon: p.path === PROFILE.cv ? FileText : ArrowRight }));

const WORK: Entry[] = PROJECTS.map((p) => ({
  title: p.title,
  kind: disciplineLabel(p.discipline),
  words: `${p.stack.join(" ")} ${disciplineLabel(p.discipline)}`,
  thumb: p.thumb,
  path: projectPath(p.slug),
}));

const away = (url: string) => () => void window.open(url, "_blank", "noopener,noreferrer");

/** How well an entry answers the query. 0 means not at all. */
function score(e: Entry, q: string) {
  const title = e.title.toLowerCase();
  if (title.startsWith(q)) return 5;
  if (title.includes(` ${q}`)) return 4;
  if (title.includes(q)) return 3;
  if (e.words?.toLowerCase().includes(q)) return 2;
  let i = 0;
  for (const ch of title) if (ch === q[i]) i++;
  return q.length > 1 && i === q.length ? 1 : 0;
}

/** Ctrl+K or Cmd+K: every page, every project and a few tricks, one keystroke away. */
export function CommandPalette() {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const router = useRouter();
  const reduce = useReducedMotion();
  const id = useId();

  useEffect(() => {
    const show = () => {
      const d = dialog.current;
      if (!d || d.open || document.querySelector("[data-gravity]")) return;
      setQuery("");
      setAt(0);
      d.showModal();
    };
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else show();
    };
    window.addEventListener("keydown", key);
    window.addEventListener(EVENT, show);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener(EVENT, show);
    };
  }, []);

  const found = useMemo(() => {
    const tricks: Entry[] = [
      ...(reduce ? [] : [{ title: "Drop this page", kind: "Trick", words: "gravity fall physics break", icon: StackSimple, run: dropPage }, { title: "Release the goose", kind: "Trick", words: "animals steal letter dog chaos", icon: Bird, run: () => cue("rescue") }]),
      { title: "Surprise me", kind: "Trick", words: "random project", icon: Shuffle },
      { title: "Get in touch", kind: "Contact", words: "contact hire message", icon: ArrowRight, path: "/#contact" },
      { title: "Download CV", kind: "PDF", words: "resume", icon: DownloadSimple, run: away(PROFILE.cvFile) },
      { title: "GitHub", kind: "Opens new tab", words: "code", icon: GithubLogo, run: away(PROFILE.github) },
      { title: "LinkedIn", kind: "Opens new tab", icon: LinkedinLogo, run: away(PROFILE.linkedin) },
    ];
    const q = query.trim().toLowerCase();
    if (!q) return [...tricks.slice(0, reduce ? 1 : 3), ...PAGES, ...tricks.slice(reduce ? 1 : 3)];
    return [...tricks, ...PAGES, ...WORK]
      .map((e) => ({ e, s: score(e, q) }))
      .filter((x) => x.s)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((x) => x.e);
  }, [query, reduce]);

  useEffect(() => {
    list.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [at, found]);

  const pick = (e: Entry | undefined) => {
    if (!e) return;
    dialog.current?.close();
    if (e.run) return e.run();
    const path = e.path ?? projectPath(PROJECTS[Math.floor(Math.random() * PROJECTS.length)].slug);
    announceLeave(path.split("#")[0] || "/");
    router.push(path);
  };
  const key = (e: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && found.length) setAt((at + step + found.length) % found.length);
    else if (e.key === "Enter") pick(found[at]);
    else return;
    e.preventDefault();
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Search and commands"
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="palette fixed inset-x-0 top-[12dvh] m-0 mx-auto w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-raised p-0 text-fg backdrop:bg-bg/75"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <MagnifyingGlass size={18} aria-hidden className="shrink-0 text-muted" />
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls={id}
          aria-activedescendant={found[at] ? `${id}-${at}` : undefined}
          aria-label="Search projects, pages and tricks"
          placeholder="Search projects, pages and tricks"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
          onKeyDown={key}
          spellCheck={false}
          autoComplete="off"
          className="h-14 w-full bg-transparent text-base outline-none! placeholder:text-muted"
        />
      </div>
      <ul ref={list} id={id} role="listbox" aria-label="Results" data-lenis-prevent className="max-h-[min(26rem,60dvh)] overflow-y-auto overscroll-contain p-2">
        {found.map((e, i) => (
          <li
            key={e.kind + e.title}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === at}
            onPointerMove={() => i !== at && setAt(i)}
            onClick={() => pick(e)}
            className={`flex h-12 cursor-pointer items-center gap-3 rounded-md px-3 ${i === at ? "bg-fg/10" : ""}`}
          >
            {e.thumb ? (
              <Image src={e.thumb} alt="" width={40} height={30} className="h-[30px] w-10 shrink-0 rounded-sm object-cover" />
            ) : (
              <span className="grid w-10 shrink-0 place-items-center text-muted">{e.icon && <e.icon size={18} aria-hidden />}</span>
            )}
            <span className="truncate">{e.title}</span>
            <span className="ml-auto shrink-0 text-xs text-muted">{e.kind}</span>
          </li>
        ))}
      </ul>
      {!found.length && <p className="px-5 pb-6 pt-2 text-muted">Nothing matches. Try a craft, like Blender or Garmin.</p>}
    </dialog>
  );
}

/** The nav's way in, for people who do not try shortcuts. */
export function PaletteButton({ className = "", children }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={openPalette} aria-label="Search and commands" aria-keyshortcuts="Control+K Meta+K" className={className}>
      <MagnifyingGlass size={17} aria-hidden /> {children}
    </button>
  );
}

/** A way into the falling page from the footer. */
export function DropButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={dropPage} className={`motion-reduce:hidden ${className}`}>
      Drop this page
    </button>
  );
}
