"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { getProject } from "@/data/projects";
import { useReducedMotion } from "@/lib/motion";
import type { Act } from "./stage";

const KEY = "albireo:critters";
const CHANGE = "albireo:critters";
const CUE = "albireo:play";
/** How many may be out at once. A flock counts as one. */
const CAST = { desk: 3, phone: 2 };
/** Seconds without any input before the party. */
const QUIET = 60;
/** Out of these the next play is drawn. More of the same makes it more likely. */
const DECK = ["theft", "theft", "rescue", "rescue", "knock", "birds", "ambush", "ambush", "fetch", "fetch", "nap", "visit", "graze", "graze", "chase", "cygnus"];

const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGE, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CHANGE, cb);
    window.removeEventListener("storage", cb);
  };
};
const areHome = () => {
  try {
    return localStorage.getItem(KEY) === "home";
  } catch {
    return false;
  }
};
/** True when the visitor sent the animals home. */
const useHome = () => useSyncExternalStore(subscribe, areHome, () => false);

function sendHome(home: boolean) {
  try {
    if (home) localStorage.setItem(KEY, "home");
    else localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(CHANGE));
}

/** Calls one play by name, right now. */
export function cue(name: string) {
  sendHome(false);
  window.setTimeout(() => window.dispatchEvent(new CustomEvent(CUE, { detail: name })), 700);
}

/** Animals that wander over the page, steal letters and get in each other's way. */
export function Critters() {
  const layer = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const home = useHome();
  const pathname = usePathname();

  useEffect(() => {
    const el = layer.current;
    if (!el || reduce || home || pathname === "/cv") return;
    let gone = false;
    let end = () => {};
    Promise.all([import("./stage"), import("./plays")]).then(([{ Stage }, { party, plays, resident }]) => {
      const slug = pathname.match(/^\/work\/([^/]+)$/)?.[1];
      const local = resident(pathname, slug && getProject(slug)?.discipline);
      if (gone || !local) return;
      const stage = new Stage(el);
      const all = plays(local);
      let on: { act: Act; need: number; local: boolean }[] = [];
      let deck: string[] = [];
      let raf = 0;
      let last = 0;
      let next = performance.now() + 2200;
      let nextLocal = performance.now() + 900;
      let input = performance.now();
      /** One party per quiet spell. */
      let partied = false;

      const stop = () => {
        for (const p of on) p.act.return(undefined);
        on = [];
        stage.clear();
        cancelAnimationFrame(raf);
        raf = 0;
      };
      const frame = (now: number) => {
        stage.dt = Math.min(0.05, (now - last) / 1000);
        stage.now = now / 1000;
        last = now;
        on = on.filter((p) => !p.act.next().done);
        // Whoever is left over from a play that ended early goes too.
        if (!on.length) stage.clear();
        else stage.render();
        raf = on.length ? requestAnimationFrame(frame) : 0;
      };
      const begin = (act: Act, need: number, isLocal = false) => {
        // The first step puts the animals on the stage, so the next play can see who is already out.
        stage.dt = 0;
        stage.now = performance.now() / 1000;
        if (act.next().done) return;
        on.push({ act, need, local: isLocal });
        if (!raf) {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      };
      const play = (name: string) => {
        const p = all.find((x) => x.name === name);
        const act = p?.run(stage);
        if (!p || !act) return false;
        begin(act, p.need, name === "local");
        return true;
      };
      const busy = () => {
        const { dataset } = document.documentElement;
        return !dataset.ready && pathname === "/" ? true : !!dataset.flight || !!document.querySelector("dialog[open], [data-gravity], [data-intro], #mobile-menu, [aria-modal=true]");
      };
      const direct = () => {
        if (document.hidden) return;
        if (busy()) {
          if (on.length) stop();
          next = Math.max(next, performance.now() + 1500);
          return;
        }
        stage.refresh();
        const now = performance.now();
        if (now - input > QUIET * 1000 && !partied) {
          if (on.length) stop();
          begin(party(stage, local, () => performance.now() - input > 1000), 99);
          partied = true;
          return;
        }
        const out = on.reduce((n, p) => n + p.need, 0);
        const room = (stage.phone ? CAST.phone : CAST.desk) - out;
        if (now > nextLocal && room > 0 && !on.some((p) => p.local)) {
          nextLocal = now + (play("local") ? 14000 + Math.random() * 9000 : 1500);
          return;
        }
        if (now < next || room < 1 || on.some((p) => !p.local)) return;
        if (!deck.length) deck = [...DECK].sort(() => Math.random() - 0.5);
        const name = deck.pop()!;
        const need = all.find((p) => p.name === name)?.need ?? 9;
        next = now + (need <= room && play(name) ? 3500 + Math.random() * 4500 : 350);
      };
      const timer = window.setInterval(direct, 350);

      const touch = () => {
        input = performance.now();
        partied = false;
      };
      const move = (e: PointerEvent) => {
        touch();
        Object.assign(stage.pointer, { x: e.clientX, y: e.clientY, at: performance.now() / 1000 });
      };
      const down = (e: PointerEvent) => {
        move(e);
        Object.assign(stage.pointer, { tx: e.clientX, ty: e.clientY, tap: performance.now() / 1000 });
      };
      const called = (e: Event) => {
        stop();
        next = performance.now() + 6000;
        const name = (e as CustomEvent<string>).detail;
        if (name === "party") {
          input = -Infinity;
          partied = false;
        } else play(name);
      };
      const quiet = { passive: true } as const;
      window.addEventListener("pointermove", move, quiet);
      window.addEventListener("pointerdown", down, quiet);
      window.addEventListener("wheel", touch, quiet);
      window.addEventListener("touchmove", touch, quiet);
      window.addEventListener("keydown", touch);
      window.addEventListener("resize", stop);
      window.addEventListener(CUE, called);
      end = () => {
        stop();
        window.clearInterval(timer);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerdown", down);
        window.removeEventListener("wheel", touch);
        window.removeEventListener("touchmove", touch);
        window.removeEventListener("keydown", touch);
        window.removeEventListener("resize", stop);
        window.removeEventListener(CUE, called);
      };
    });
    return () => {
      gone = true;
      end();
    };
  }, [reduce, home, pathname]);

  return <div ref={layer} data-critter-layer aria-hidden className="pointer-events-none absolute inset-0 z-[35] select-none overflow-clip print:hidden" />;
}

/** Sends every animal home, or calls them back. The choice is remembered. */
export function CrittersButton({ className = "" }: { className?: string }) {
  const home = useHome();
  const pathname = usePathname();
  if (pathname === "/cv") return null;
  return (
    <button type="button" onClick={() => sendHome(!home)} className={`motion-reduce:hidden ${className}`}>
      {home ? "Call the animals back" : "Send the animals home"}
    </button>
  );
}
