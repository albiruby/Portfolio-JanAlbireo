"use client";

import { useEffect, useState } from "react";
import { Bar, Segmented } from "./Bar";

const two = (n: number) => String(n).padStart(2, "0");
const C = 240;
/** Case buttons by angle: three on the left like the real watches, two on the right. */
const KEYS = [150, 180, 210, -32, 32];

function Hand({ turn, length, width, hollow, className = "" }: { turn: number; length: number; width: number; hollow?: boolean; className?: string }) {
  return (
    <g className="watch-hand" style={{ transform: `rotate(${turn}deg)` }}>
      <rect
        x={C - width / 2}
        y={C - length}
        width={width}
        height={length + 14}
        rx={width / 2}
        className={hollow ? "fill-none stroke-fg/70" : className}
        strokeWidth={1.5}
      />
    </g>
  );
}

/** A watch face on the visitor's own clock, with the two power states a Garmin face has to draw. */
export function WatchDemo({ active }: { active: boolean }) {
  const [now, setNow] = useState(() => new Date());
  const [screen, setScreen] = useState<"on" | "aod">("on");
  const [face, setFace] = useState<"analog" | "digital">("analog");
  const aod = screen === "aod";

  // Awake it redraws every second, always-on once a minute, hidden never.
  useEffect(() => {
    if (!active) return;
    const step = aod ? 60_000 : 1000;
    let id = 0;
    const next = () => {
      id = window.setTimeout(() => {
        setNow(new Date());
        next();
      }, step - (Date.now() % step) + 4);
    };
    const first = window.setTimeout(() => setNow(new Date()), 0);
    next();
    return () => {
      clearTimeout(id);
      clearTimeout(first);
    };
  }, [active, aod]);

  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const day = (h * 3600 + m * 60 + s) / 86400;
  const date = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  // Always-on screens move the picture a little so no pixel stays lit.
  const drift = aod ? ((m % 5) - 2) * 3 : 0;

  return (
    <>
      <div className="relative aspect-square">
        <svg viewBox="0 0 480 480" className="absolute inset-0 h-full w-full" role="img" aria-label={`Watch face showing ${two(h)}:${two(m)}`}>
          <defs>
            <linearGradient id="watch-strap" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--bg-raised)" />
              <stop offset="0.25" stopColor="#1b1e26" />
              <stop offset="0.75" stopColor="#1b1e26" />
              <stop offset="1" stopColor="var(--bg-raised)" />
            </linearGradient>
            <linearGradient id="watch-case" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#5a5f6b" />
              <stop offset="0.5" stopColor="#23262e" />
              <stop offset="1" stopColor="#3b3f49" />
            </linearGradient>
          </defs>
          <rect x="146" y="0" width="188" height="480" fill="url(#watch-strap)" />
          {KEYS.map((a) => (
            <rect key={a} x={C + 182} y={C - 17} width="17" height="34" rx="5" fill="#4a4e59" transform={`rotate(${a} ${C} ${C})`} />
          ))}
          <circle cx={C} cy={C} r="190" fill="url(#watch-case)" />
          <circle cx={C} cy={C} r="170" fill="#050609" stroke="#0b0c10" strokeWidth="4" />

          <g style={{ transform: `translate(${drift}px, ${drift / 2}px)` }}>
            <g className={`watch-fade ${aod ? "opacity-0" : ""}`}>
              <circle cx={C} cy={C} r="156" className="fill-none stroke-fg/15" strokeWidth="5" />
              <circle
                cx={C}
                cy={C}
                r="156"
                className="fill-none stroke-gold"
                strokeWidth="5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${day * 100} 100`}
                transform={`rotate(-90 ${C} ${C})`}
              />
            </g>
            {face === "analog" ? (
              <>
                {Array.from({ length: 60 }, (_, i) => {
                  const hour = i % 5 === 0;
                  if (aod && !hour) return null;
                  return (
                    <line
                      key={i}
                      x1={C}
                      x2={C}
                      y1={C - 140}
                      y2={C - (hour ? 122 : 134)}
                      className={aod ? "stroke-fg/45" : hour ? "stroke-fg" : "stroke-muted"}
                      strokeWidth={aod ? 1.5 : hour ? 4 : 1.5}
                      transform={`rotate(${i * 6} ${C} ${C})`}
                    />
                  );
                })}
                {!aod && (
                  <text x={C} y={C + 72} textAnchor="middle" className="fill-muted font-mono text-[17px]">
                    {date}
                  </text>
                )}
                <Hand turn={h * 30 + m / 2} length={78} width={13} hollow={aod} className="fill-fg" />
                <Hand turn={h * 360 + m * 6 + (aod ? 0 : s / 10)} length={116} width={9} hollow={aod} className="fill-fg" />
                {!aod && <Hand turn={(h * 3600 + m * 60 + s) * 6} length={128} width={3} className="fill-gold" />}
                {!aod && <circle cx={C} cy={C} r="7" className="fill-gold" />}
              </>
            ) : (
              <>
                <text x={C} y={C + 26} textAnchor="middle" className={`font-display text-[88px] ${aod ? "fill-fg/55" : "fill-fg"}`}>
                  {two(h)}:{two(m)}
                </text>
                {!aod && (
                  <>
                    <text x={C} y={C + 76} textAnchor="middle" className="fill-gold font-display text-[34px]">
                      {two(s)}
                    </text>
                    <text x={C} y={C - 70} textAnchor="middle" className="fill-muted font-mono text-[18px]">
                      {date}
                    </text>
                  </>
                )}
              </>
            )}
          </g>
        </svg>
        {/* The right case buttons repeat the controls below for anyone who reaches for the watch itself. */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => setScreen(aod ? "on" : "aod")}
          className="absolute left-[80%] top-[20%] h-[17%] w-[15%] cursor-pointer"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => setFace(face === "analog" ? "digital" : "analog")}
          className="absolute left-[80%] top-[63%] h-[17%] w-[15%] cursor-pointer"
        />
      </div>
      <Bar
        controls={
          <>
            <Segmented label="Face" options={[["analog", "Analog"], ["digital", "Digital"]] as const} value={face} onChange={setFace} />
            <Segmented label="Screen" options={[["on", "Active"], ["aod", "Always-on"]] as const} value={screen} onChange={setScreen} />
          </>
        }
      >
        {aod ? "No seconds, thin lines, one redraw a minute." : "Your local time. The ring is the day so far."}
      </Bar>
    </>
  );
}
