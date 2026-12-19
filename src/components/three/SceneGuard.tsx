"use client";

import { Component, createRef, type ReactNode } from "react";
import Image from "next/image";
import { failWebGL } from "./useInView";

/** A lost graphics context normally comes back by itself. After this long it is given up. */
const GIVE_UP_MS = 4000;

/**
 * Wraps a 3D scene. If the scene cannot start, or loses the graphics card for good, the whole site
 * switches to its pictures instead of leaving an empty canvas.
 */
export class SceneGuard extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  box = createRef<HTMLDivElement>();
  timer = 0;

  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch() {
    failWebGL();
  }
  lost = () => {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(failWebGL, GIVE_UP_MS);
  };
  restored = () => window.clearTimeout(this.timer);

  componentDidMount() {
    // Context events do not bubble, so they are caught on the way down.
    this.box.current?.addEventListener("webglcontextlost", this.lost, true);
    this.box.current?.addEventListener("webglcontextrestored", this.restored, true);
  }
  componentWillUnmount() {
    window.clearTimeout(this.timer);
    this.box.current?.removeEventListener("webglcontextlost", this.lost, true);
    this.box.current?.removeEventListener("webglcontextrestored", this.restored, true);
  }
  render() {
    if (this.state.broken) return null;
    return (
      <div ref={this.box} className="contents">
        {this.props.children}
      </div>
    );
  }
}

/**
 * Pictures taken from a 3D scene, for browsers that cannot draw it. Fills its positioned parent.
 * The files come from scripts/scene-stills.mjs.
 */
export function SceneStill({ names, show, alt, sizes, className = "" }: { names: readonly string[]; show: string; alt: string; sizes: string; className?: string }) {
  return (
    <>
      {names.map((name) => (
        <Image
          key={name}
          src={`/stills/${name}.webp`}
          alt={name === show ? alt : ""}
          fill
          sizes={sizes}
          className={`transition-opacity duration-500 ${name === show ? "" : "opacity-0"} ${className}`}
        />
      ))}
    </>
  );
}

/** A full-stage still, with its own crop for phones and for wide screens. */
export function StageStill({ names, show, alt, smallFit = "object-cover" }: { names: readonly string[]; show: string; alt: string; smallFit?: string }) {
  return (
    <>
      <div className="absolute inset-0 lg:hidden">
        <SceneStill names={names.map((n) => `${n}-small`)} show={`${show}-small`} alt={alt} sizes="100vw" className={smallFit} />
      </div>
      <div className="absolute inset-0 hidden lg:block">
        <SceneStill names={names.map((n) => `${n}-wide`)} show={`${show}-wide`} alt={alt} sizes="100vw" className="object-cover" />
      </div>
    </>
  );
}

export const NO_WEBGL = "Shown as a picture. This browser could not open the 3D version.";
