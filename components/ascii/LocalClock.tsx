"use client";

import { useEffect, useState } from "react";

const format = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());

/**
 * Local time in Bogor (WIB), so a visitor abroad knows when a reply is likely.
 * Updates once a minute; renders nothing until mounted to avoid a hydration mismatch.
 */
export function LocalClock({ className = "" }: { className?: string }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    let interval = 0;
    const tick = () => setTime(format());
    // Align updates to the start of each minute.
    const first = window.setTimeout(() => {
      tick();
      interval = window.setInterval(tick, 60_000);
    }, 60_000 - (Date.now() % 60_000));
    const initial = window.setTimeout(tick, 0);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <time className={className} aria-label={time ? `Local time in Bogor ${time} WIB` : undefined}>
      <span className="font-pixel text-[12px] tracking-normal">{time ?? "--:--"}</span> WIB
    </time>
  );
}
