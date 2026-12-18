import Link from "next/link";
import { Scramble } from "@/components/Scramble";
import { AsciiMorph } from "@/components/fx/AsciiMorph";

/** A lost URL gets the arcade treatment: game over, continue? */
export default function NotFound() {
  return (
    <main data-theme="arcade" className="flex min-h-dvh flex-col items-center justify-center px-5 pb-20 pt-24 text-center">
      <AsciiMorph word="404" className="h-[200px] max-w-[900px] md:h-[300px]" />
      <p className="font-mono text-xs text-muted">Error 404</p>
      <h1 className="mt-6 font-display text-[clamp(3.6rem,14vw,11rem)] leading-[0.9]">
        <Scramble trigger="view" text="GAME OVER" />
      </h1>
      <p className="mt-6 max-w-[40ch] text-lg text-muted">This page is not on any of the islands.</p>
      <p className="blink mt-8 font-mono text-sm">Continue?</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="border-2 border-fg bg-fg px-6 py-3 font-mono text-sm text-bg">
          Yes, go home
        </Link>
        <Link href="/work" className="border-2 border-fg px-6 py-3 font-mono text-sm transition-colors hover:bg-fg hover:text-bg">
          See all work
        </Link>
        <Link href="/desk" className="border-2 border-fg px-6 py-3 font-mono text-sm transition-colors hover:bg-fg hover:text-bg">
          Play at the desk
        </Link>
      </div>
    </main>
  );
}
