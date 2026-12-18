/** Darkest to brightest. Every glyph exists in the mono font, so each cell keeps its width. */
export const ASCII_RAMP = " .`:-~=+<>ic*oz%X#8@";

/** One character for a tone between 0 and 1. */
export function glyph(tone: number, ramp = ASCII_RAMP) {
  const i = Math.floor(Math.max(0, Math.min(0.999, tone)) * ramp.length);
  return ramp[i];
}

/** Stable pseudo-random number for a cell. */
export function cellHash(x: number, y: number) {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** How many characters fit in `box` at the font of `pre`. `ratio` is the width of a cell over its height. */
export function measureGrid(pre: HTMLElement, box: HTMLElement) {
  const probe = document.createElement("span");
  probe.textContent = "0".repeat(20);
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
  pre.appendChild(probe);
  const w = probe.getBoundingClientRect().width / 20 || 7;
  probe.remove();
  const h = parseFloat(getComputedStyle(pre).lineHeight) || 12;
  return {
    cols: Math.max(8, Math.min(220, Math.floor(box.clientWidth / w))),
    rows: Math.max(4, Math.min(80, Math.floor(box.clientHeight / h))),
    ratio: w / h,
  };
}
