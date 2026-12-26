/*
 * The stage the animals play on: their places in the document, the edges they can stand on, the letters
 * they can carry off, and the pointer they watch. Nothing here changes the page itself: a stolen letter is
 * made transparent with a CSS highlight and a copy of it is carried around.
 */
import { KINDS, print, REST, type Colors, type Kind, type Look } from "./sprites";

/** One step of a play per frame. */
export type Act<T = void> = Generator<undefined, T, undefined>;

export type Actor = Look & {
  kind: Kind;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** The feet, in pixels from the top left of the document. */
  x: number;
  y: number;
  /** Height above the ground, and the tilt of the whole picture. */
  lift: number;
  tilt: number;
  /** What it stands on. It moves along when that moves. */
  on: Element | null;
  was: { x: number; y: number } | null;
  /** Seconds out of view. */
  lost: number;
  drawn: number;
  /** The last picture before a change of pose, which fades out over the new one. */
  old: HTMLCanvasElement | null;
  look: string;
  since: number;
  w: number;
  h: number;
};

/** A free stretch along the top of something: from x0 to x1 at height y. */
export type Ledge = { x0: number; x1: number; y: number; on: Element | null };

const LETTER = "albireo-stolen";
/** Pictures per second: every frame on a desktop, every other one on a phone. */
const DRAWINGS = { desk: 60, phone: 30 };
/** Pixels of room over the head and on each side for a move that leaves its place. */
const AIR = { top: 50, side: 36 };
/** Seconds from one pose to the next. */
const FADE = 0.2;

export class Stage {
  actors = new Set<Actor>();
  letters = new Set<Letter>();
  dt = 0;
  now = 0;
  scale = 1;
  phone = false;
  pointer = { x: -999, y: -999, at: -99, tap: -99, tx: -999, ty: -999 };
  colors: Colors = { fg: "#fff", bg: "#000", gold: "#e9b44c", blue: "#5b8cff", edge: "#000" };
  font = "monospace";
  private dpr = 1;

  constructor(readonly layer: HTMLElement) {
    this.refresh();
  }

  /** Reads the colors of the page, which change with its theme. */
  refresh() {
    const css = getComputedStyle(document.documentElement);
    const get = (n: string, or: string) => css.getPropertyValue(n).trim() || or;
    this.colors = { fg: get("--fg", "#fff"), bg: get("--bg", "#000"), gold: get("--gold", "#e9b44c"), blue: get("--blue", "#5b8cff"), edge: "#000" };
    // A dark line around them on every page: on light pages that is the color of the text.
    this.colors.edge = css.colorScheme === "light" ? this.colors.fg : this.colors.bg;
    this.font = getComputedStyle(document.body).getPropertyValue("--font-data") || "monospace";
    this.phone = innerWidth < 768;
    this.scale = this.phone ? 0.72 : 1;
    this.dpr = Math.min(2, devicePixelRatio || 1);
  }

  /** The visible part of the document. */
  get view() {
    return { x0: 0, x1: document.documentElement.clientWidth, y0: scrollY, y1: scrollY + innerHeight };
  }

  add(kind: Kind, x: number, y: number, more: Partial<Actor> = {}): Actor {
    const k = KINDS[kind];
    const w = k.w * k.u * this.scale;
    const h = k.h * k.u * this.scale;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * this.dpr);
    canvas.height = Math.round(h * this.dpr);
    canvas.className = "critter";
    canvas.dataset.kind = kind;
    Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, transformOrigin: "50% 90%" });
    this.layer.append(canvas);
    const a: Actor = {
      kind, canvas, ctx: canvas.getContext("2d")!, x, y, w, h, dir: 1, pose: "walk", t: Math.random() * 3, gait: 0, bend: 0,
      length: 8, rise: 1, lift: 0, tilt: 0, on: null, was: null, lost: 0, drawn: -1, old: null, look: "", since: 1, m: REST, k: 0, ...more,
    };
    this.actors.add(a);
    return a;
  }

  private keep(a: Actor) {
    a.old ??= document.createElement("canvas");
    Object.assign(a.old, { width: a.canvas.width, height: a.canvas.height });
    a.old.getContext("2d")!.drawImage(a.canvas, 0, 0);
    a.since = 0;
  }

  /** Makes the picture of an actor larger while it performs. */
  air(a: Actor, on: boolean) {
    this.keep(a);
    const k = KINDS[a.kind];
    a.w = (k.w * k.u + (on ? AIR.side * 2 : 0)) * this.scale;
    a.h = (k.h * k.u + (on ? AIR.top : 0)) * this.scale;
    a.canvas.width = Math.round(a.w * this.dpr);
    a.canvas.style.width = `${a.w}px`;
    a.canvas.height = Math.round(a.h * this.dpr);
    a.canvas.style.height = `${a.h}px`;
    a.drawn = -1;
  }

  remove(a: Actor) {
    a.canvas.remove();
    this.actors.delete(a);
  }

  clear() {
    for (const l of [...this.letters]) l.free();
    for (const a of [...this.actors]) this.remove(a);
  }

  render() {
    const v = this.view;
    for (const a of this.actors) {
      let placed = true;
      if (a.on) {
        const r = a.on.getBoundingClientRect();
        const at = { x: r.left, y: r.top + v.y0 };
        if (a.was) {
          a.x += at.x - a.was.x;
          a.y += at.y - a.was.y;
        }
        a.was = at;
        if (!r.width) placed = false;
      } else a.was = null;
      a.t += this.dt;
      const seen = a.y > v.y0 - 40 && a.y - a.h < v.y1 + 40 && a.x > -a.w && a.x < v.x1 + a.w;
      a.lost = seen && placed ? 0 : a.lost + this.dt;
      if (!seen) continue;
      a.canvas.style.transform = `translate3d(${(a.x - a.w / 2).toFixed(1)}px, ${(a.y - a.h - a.lift).toFixed(1)}px, 0) rotate(${a.tilt.toFixed(3)}rad)`;
      const tick = Math.floor(a.t * (this.phone ? DRAWINGS.phone : DRAWINGS.desk));
      const look = a.pose + a.dir;
      if (a.look && look !== a.look) this.keep(a);
      a.look = look;
      a.since += this.dt;
      if (tick === a.drawn && a.rise === 1) continue;
      a.drawn = tick;
      print(a.ctx, a.kind, a, this.colors, this.font, this.scale, this.dpr);
      if (a.old && a.since < FADE) {
        a.ctx.setTransform(1, 0, 0, 1, 0, 0);
        a.ctx.globalAlpha = 1 - a.since / FADE;
        a.ctx.drawImage(a.old, (a.canvas.width - a.old.width) / 2, a.canvas.height - a.old.height);
        a.ctx.globalAlpha = 1;
      }
    }
    for (const l of this.letters) l.render();
  }

  /** How far the pointer is from the middle of an actor, if it moved lately. */
  away(a: Actor) {
    if (this.now - this.pointer.at > 2.5) return Infinity;
    return Math.hypot(this.pointer.x - a.x, this.pointer.y + scrollY - (a.y - a.lift - a.h * 0.4));
  }
  /** Was this actor clicked or touched just now? */
  tapped(a: Actor) {
    return this.now - this.pointer.tap < 0.2 && Math.hypot(this.pointer.tx - a.x, this.pointer.ty + scrollY - (a.y - a.lift - a.h * 0.4)) < Math.max(44, a.h * 0.7);
  }

  /** Can something of this height stand at this point of the screen without covering words or buttons? */
  private free(x: number, y: number, tall: number) {
    for (const up of [6, tall * 0.5, tall]) {
      if (y - up < 66) return false;
      const el = document.elementFromPoint(x, y - up);
      if (!el || el.closest("p, a, button, input, textarea, select, label, h1, h2, h3, h4, dt, dd, figcaption, pre, code, nav, header, [role=slider], [data-critters=off]")) return false;
      if (el.matches("li, span, div, td") && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) return false;
    }
    return true;
  }

  private stretch(left: number, right: number, y: number, tall: number, need: number, on: Element | null): Ledge | null {
    const step = 28;
    let best: [number, number] | null = null;
    let from: number | null = null;
    for (let x = left; x <= right + step; x += step) {
      const ok = x <= right && this.free(x, y, tall) && (!on || touches(on, document.elementFromPoint(x, y + 5)));
      if (ok) from ??= x;
      else if (from !== null) {
        if (!best || x - step - from > best[1] - best[0]) best = [from, x - step];
        from = null;
      }
    }
    return best && best[1] - best[0] >= need ? { x0: best[0], x1: best[1], y: y + scrollY, on } : null;
  }

  /** The top edge of a card or picture with enough room above it, or else the bottom of the screen. */
  ledge(kind: Kind, need = this.phone ? 110 : 180, but?: Element | null): Ledge | null {
    const tall = KINDS[kind].h * KINDS[kind].u * this.scale * 0.85;
    const vw = this.view.x1;
    const found: { el: Element; r: DOMRect }[] = [];
    for (const el of document.querySelectorAll("main img, main canvas, main video, main figure, main article, main li, main a, main [class*=rounded], main [class*=border], footer")) {
      const r = el.getBoundingClientRect();
      if (el !== but && r.width >= need && r.top > 66 + tall && r.top < innerHeight - 30 && r.height > 40) found.push({ el, r });
    }
    found.sort(() => Math.random() - 0.5);
    for (const { el, r } of found.slice(0, 14)) {
      const l = this.stretch(Math.max(16, r.left + 12), Math.min(vw - 16, r.right - 12), r.top, tall, need, el);
      if (l) return l;
    }
    return but ? null : this.stretch(16, vw - 16, innerHeight - 2, tall, need, null);
  }

  /** A headline on the screen, with the places of its letters. */
  title(): Title | null {
    const all = [...document.querySelectorAll<HTMLElement>("main h1, main h2")].sort(() => Math.random() - 0.5);
    for (const el of all) {
      const r = el.getBoundingClientRect();
      if (r.top < 84 || r.bottom > innerHeight - 10 || r.width < 90 || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const spots: Title["spots"] = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const css = getComputedStyle(node.parentElement!);
        if (parseFloat(css.fontSize) < 26 || node.parentElement!.closest(".sr-only") || !node.parentElement!.checkVisibility({ opacityProperty: true })) continue;
        const m = measure(css);
        for (let i = 0; i < node.data.length; i++) {
          if (!/[a-z]/i.test(node.data[i])) continue;
          const range = new Range();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const b = range.getBoundingClientRect();
          if (b.width < 6 || b.left < 0 || b.right > this.view.x1) continue;
          const foot = b.top + b.height * m.base + scrollY;
          // Something may lie over the headline, such as an open panel.
          const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          if (!top || !(el.contains(top) || top.contains(el))) continue;
          spots.push({ range, x: b.left + b.width / 2, foot, cap: foot - m.cap * parseFloat(css.fontSize), css });
        }
      }
      // One line is enough of a stage.
      const line = spots.length ? spots[0].foot : 0;
      const first = spots.filter((s) => Math.abs(s.foot - line) < 8);
      if (first.length >= 2) return { el, spots: first, foot: line, cap: first[0].cap, x0: first[0].x, x1: first[first.length - 1].x };
    }
    return null;
  }

  canSteal = typeof Highlight !== "undefined" && !!CSS.highlights;
}

export type Title = {
  el: HTMLElement;
  spots: { range: Range; x: number; foot: number; cap: number; css: CSSStyleDeclaration }[];
  /** The line the letters stand on, and the line along their tops. */
  foot: number;
  cap: number;
  x0: number;
  x1: number;
};

const touches = (a: Element, b: Element | null) => !!b && (a.contains(b) || b.contains(a));

let ruler: CanvasRenderingContext2D | null = null;
/** Where the letters of a font stand inside their line box, and how tall a capital is. */
function measure(css: CSSStyleDeclaration) {
  ruler ??= document.createElement("canvas").getContext("2d")!;
  ruler.font = `${css.fontWeight} 100px ${css.fontFamily}`;
  const m = ruler.measureText("H");
  return { base: m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), cap: m.actualBoundingBoxAscent / 100 };
}

/** A letter taken out of a headline. `free` always puts it back. */
export class Letter {
  x: number;
  y: number;
  angle = 0;
  size = 1;
  private node = document.createElement("span");
  private w: number;
  private h: number;
  /** A headline with a glow or a second ink gets a real hole: a highlight leaves shadows behind. */
  private masked: HTMLElement | null = null;

  constructor(private stage: Stage, private range: Range, css: CSSStyleDeclaration) {
    const r = range.getBoundingClientRect();
    this.w = r.width;
    this.h = r.height;
    this.x = r.left + r.width / 2;
    this.y = r.top + r.height / 2 + scrollY;
    this.node.textContent = range.toString();
    for (const p of ["color", "font-family", "font-size", "font-weight", "font-variation-settings", "text-shadow"]) this.node.style.setProperty(p, css.getPropertyValue(p));
    Object.assign(this.node.style, { width: `${r.width}px`, height: `${r.height}px`, lineHeight: `${r.height}px` });
    this.node.className = "critter text-center";
    this.node.dataset.kind = "letter";
    stage.layer.append(this.node);
    const title = css.textShadow === "none" ? null : range.startContainer.parentElement!.closest<HTMLElement>("h1, h2");
    if (title) {
      const t = title.getBoundingClientRect();
      // The second ink sticks out a little on both sides.
      const ink = parseFloat(css.fontSize) * 0.045;
      this.masked = title;
      Object.assign(title.style, {
        maskImage: "linear-gradient(#000 0 0), linear-gradient(#000 0 0)",
        maskSize: `${r.width + ink * 2}px ${r.height}px, 100% 100%`,
        maskPosition: `${r.left - t.left - ink}px ${r.top - t.top}px, 0 0`,
        maskRepeat: "no-repeat",
        maskClip: "border-box, no-clip",
        maskComposite: "exclude",
      });
    }
    const h = CSS.highlights.get(LETTER) ?? new Highlight();
    h.add(range);
    CSS.highlights.set(LETTER, h);
    stage.letters.add(this);
    this.render();
  }

  /** The place it came from, which may have moved. */
  get home() {
    const r = this.range.getBoundingClientRect();
    return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY } : null;
  }

  /** The size it takes to fit in a beak. */
  get small() {
    return Math.min(1, (this.stage.phone ? 44 : 62) / this.h);
  }

  render() {
    this.node.style.transform = `translate3d(${(this.x - this.w / 2).toFixed(1)}px, ${(this.y - this.h / 2).toFixed(1)}px, 0) rotate(${this.angle.toFixed(3)}rad) scale(${this.size.toFixed(3)})`;
  }

  free() {
    CSS.highlights.get(LETTER)?.delete(this.range);
    for (const p of ["image", "size", "position", "repeat", "clip", "composite"]) this.masked?.style.removeProperty(`mask-${p}`);
    this.node.remove();
    this.stage.letters.delete(this);
  }
}
