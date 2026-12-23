"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowCounterClockwise, Pause, Play } from "@phosphor-icons/react";
import { useReducedMotion } from "@/lib/motion";
import { NO_WEBGL, SceneGuard, SceneStill } from "../three/SceneGuard";
import { STEPS, Timeline } from "../three/swan";
import { useInView, useWebGL } from "../three/useInView";

const MakingScene = dynamic(() => import("../three/MakingScene"), { ssr: false });
const STILLS = STEPS.map((s) => `making-${s.id}`);
const SCALE = 1000;

/** One model from the first box to the final render. It plays by itself, and every moment can be scrubbed. */
export function MakingOf() {
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const seen = useInView(stage, "500px");
  const active = useInView(stage, "-80px");
  const [show] = useState(() => new Timeline());
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const begun = useRef(false);
  if (seen && !started) setStarted(true);

  // The show begins the first time it is on screen. With reduced motion it waits on a finished pose.
  useEffect(() => {
    if (!active || !gl || begun.current) return;
    begun.current = true;
    if (reduce) show.jump(0, STEPS[0].pose);
    else show.play(true);
  }, [active, gl, reduce, show]);

  // Called on every drawn frame. React only hears about it when a step or the play state changes.
  const onFrame = useCallback(() => {
    setStep(show.step);
    setPlaying(show.playing);
    const s = slider.current;
    if (s && document.activeElement !== s) s.value = String(Math.round(show.at * SCALE));
    else if (s && show.playing) s.value = String(Math.round(show.at * SCALE));
    s?.setAttribute("aria-valuetext", STEPS[show.step].label);
  }, [show]);

  const pick = (i: number) => {
    begun.current = true;
    show.jump(i, reduce ? STEPS[i].pose : 0);
    show.play(!reduce);
    setStep(i);
  };
  const ended = !playing && step === STEPS.length - 1;
  const toggle = () => {
    if (!playing && show.at >= 0.999) show.jump(0, 0);
    show.play(!playing);
  };
  const now = STEPS[step];

  return (
    <section aria-labelledby="making" className="mx-auto mt-24 max-w-[1400px] px-5 md:px-10">
      <h2 id="making" className="font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-none">
        From box to render
      </h2>
      <p className="mt-5 max-w-[56ch] text-lg leading-relaxed text-muted">
        One swan goes through every step of making a 3D scene. Drag to look around it, or pick a step.
      </p>

      <div className="mt-8 overflow-hidden rounded-md border border-line bg-raised">
        <div
          ref={stage}
          id="making-stage"
          data-no-halo
          role="img"
          aria-label={`A 3D swan at the ${now.label.toLowerCase()} step`}
          className={`relative aspect-[4/5] max-h-[78dvh] w-full select-none sm:aspect-[16/10] lg:aspect-[2/1] ${gl ? "cursor-grab active:cursor-grabbing" : ""}`}
        >
          {gl && started && (
            <SceneGuard>
              <MakingScene show={show} active={active} reduce={reduce} onFrame={onFrame} />
            </SceneGuard>
          )}
          {gl === false && <SceneStill names={STILLS} show={STILLS[step]} alt="" sizes="(max-width: 1400px) 95vw, 1320px" className="object-cover" />}
        </div>

        <div className="border-t border-line p-3 md:p-4">
          {gl !== false && (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={toggle}
                aria-label={ended ? "Play again" : playing ? "Pause" : "Play"}
                className="grid size-10 shrink-0 place-items-center rounded bg-gold text-bg active:scale-[0.98]"
              >
                {ended ? <ArrowCounterClockwise size={17} weight="bold" /> : playing ? <Pause size={17} weight="fill" /> : <Play size={17} weight="fill" />}
              </button>
              <input
                ref={slider}
                type="range"
                min={0}
                max={SCALE}
                defaultValue={0}
                aria-label="Timeline"
                onInput={(e) => {
                  begun.current = true;
                  show.play(false);
                  show.seek(Number(e.currentTarget.value) / SCALE);
                }}
                className="h-10 w-full min-w-0 accent-[var(--gold)]"
              />
            </div>
          )}
          <div role="group" aria-label="Steps" className={`grid grid-cols-2 gap-1 text-sm sm:grid-cols-4 lg:grid-cols-8 ${gl === false ? "" : "mt-3"}`}>
            {STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={i === step}
                onClick={() => pick(i)}
                className={`whitespace-nowrap rounded-sm px-3 py-2.5 text-left transition-colors ${i === step ? "bg-gold text-bg" : "text-muted hover:bg-fg/5 hover:text-fg"}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          {/* Two lines are kept free, so the page does not jump when the text changes. */}
          <p className="mt-3 min-h-[4.9em] max-w-[70ch] px-3 leading-relaxed sm:min-h-[3.3em]">{now.text}</p>
          {gl === false && <p className="px-3 pb-1 text-sm text-muted">{NO_WEBGL}</p>}
        </div>
      </div>
    </section>
  );
}
