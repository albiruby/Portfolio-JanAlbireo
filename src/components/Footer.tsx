import Link from "next/link";
import { FileText, GithubLogo, LinkedinLogo } from "@phosphor-icons/react/dist/ssr";
import { CRAFT, DISCIPLINES, PROFILE } from "@/data/projects";
import { DropButton } from "./CommandPalette";
import { CrittersButton } from "./critters/Critters";
import { FooterName } from "./fx/FooterField";
import { Mark } from "./Nav";

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-raised">
      <div className="footer-rise relative mx-auto max-w-[1400px] px-5 pt-20 md:px-10 md:pt-28">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-[2fr_1fr_1fr]">
          <div className="max-md:col-span-2">
            <Link href="/" className="flex items-center gap-2.5 text-lg font-medium tracking-tight">
              <Mark className="h-4 w-auto" />
              Albireo
            </Link>
            <p className="mt-4 max-w-[36ch] text-sm leading-relaxed text-muted">
              Named after the double star in Cygnus: one gold, one blue, best seen together.
            </p>
          </div>
          <nav aria-label="Work by craft">
            <p className="text-sm text-fg">Work</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted pointer-coarse:mt-1 pointer-coarse:space-y-0">
              <li>
                <Link href="/work" className="transition-colors hover:text-fg">
                  All projects
                </Link>
              </li>
              {DISCIPLINES.map((d) => (
                <li key={d.id}>
                  <Link href={CRAFT[d.id].path} className="transition-colors hover:text-fg">
                    {d.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="text-sm text-fg">Elsewhere</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted pointer-coarse:mt-1 pointer-coarse:space-y-0">
              <li>
                <Link href="/about" className="transition-colors hover:text-fg">
                  About
                </Link>
              </li>
              <li>
                <Link href="/desk" className="transition-colors hover:text-fg">
                  Desk
                </Link>
              </li>
              <li>
                <Link href="/lab" className="transition-colors hover:text-fg">
                  Lab
                </Link>
              </li>
              <li>
                <Link href="/twin" className="transition-colors hover:text-fg">
                  Twin stars
                </Link>
              </li>
              <li>
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
                >
                  <GithubLogo size={14} /> GitHub
                </a>
              </li>
              <li>
                <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-fg">
                  <LinkedinLogo size={14} /> LinkedIn
                </a>
              </li>
              <li>
                <Link href={PROFILE.cv} className="inline-flex items-center gap-1.5 transition-colors hover:text-fg">
                  <FileText size={14} /> CV
                </Link>
              </li>
            </ul>
          </div>
        </div>

      </div>
      <FooterName />
      <div className="relative mx-auto max-w-[1400px] px-5 pb-8 md:px-10">
        <div className="mt-6 flex flex-col justify-between gap-2 text-xs text-muted md:flex-row">
          <span>&copy; {PROFILE.name}</span>
          <DropButton className="self-start transition-colors hover:text-fg" />
          <CrittersButton className="self-start transition-colors hover:text-fg" />
          <a href="#top" className="transition-colors hover:text-fg">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
