"use client";

import { content } from "@/lib/i18n";
import { CV_URL, EMAIL, GITHUB_URL, LINKEDIN_URL } from "@/lib/site";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";
import { BitmapIcon } from "@/components/ascii/BitmapIcon";

export function ContactView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  const channels = [
    { label: t.contact.buttons.email, detail: EMAIL, href: `mailto:${EMAIL}`, external: false },
    { label: t.contact.buttons.linkedin, detail: "in/janalbireogd", href: LINKEDIN_URL, external: true },
    { label: t.contact.buttons.github, detail: "albiruby", href: GITHUB_URL, external: true },
    { label: t.contact.buttons.download, detail: "Google Drive, PDF", href: CV_URL, external: true },
  ];

  return (
    <PageFrame>
      <PageHeader
        index={en ? "05 / CONTACT" : "05 / KONTAK"}
        title={
          en ? (
            <>
              Say <em>hello</em>
            </>
          ) : (
            <>
              Sapa <em>saya</em>
            </>
          )
        }
        description={t.contact.subtitle}
        aside={en ? "OPEN FOR INQUIRIES" : "TERBUKA UNTUK INKUIRI"}
        icon="mail"
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div>
            <p className="meta text-muted">{t.contact.directEmail}</p>
            <a
              href={`mailto:${EMAIL}`}
              className="display mt-1 block py-2 text-[clamp(1.75rem,4vw,3.4rem)] leading-[1.05] [overflow-wrap:anywhere] underline decoration-1 underline-offset-[0.12em] transition-colors hover:text-accent"
            >
              {/* Prefer breaking before the @ rather than mid-word on narrow screens. */}
              {EMAIL.split("@")[0]}
              <wbr />@{EMAIL.split("@")[1]}
            </a>

            <div className="mt-10 grid gap-6 border-t border-ink pt-6 sm:grid-cols-2">
              <div>
                <p className="meta text-muted">{t.contact.location}</p>
                <p className="display-sm mt-2 text-2xl">{t.contact.locationValue}</p>
              </div>
              <div>
                <p className="meta text-muted">{en ? "INSTITUTION" : "INSTITUSI"}</p>
                <p className="display-sm mt-2 text-2xl">Politeknik Negeri Jakarta</p>
              </div>
            </div>

            <p className="mt-8 max-w-[52ch] text-sm leading-relaxed text-muted">{t.contact.microcopy}</p>
          </div>

          <div>
            <h2 className="meta flex items-center gap-2 text-ink">
              <BitmapIcon name="mail" className="h-3.5 w-3.5 text-accent" />
              {t.contact.connectTitle}
            </h2>
            <ul className="mt-4 border-t border-ink">
              {channels.map((ch, i) => (
                <li key={ch.label}>
                  <a
                    href={ch.href}
                    {...(ch.external ? { target: "_blank", rel: "noreferrer" } : {})}
                    className="group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-ink py-5 transition-colors hover:bg-ink hover:text-paper"
                  >
                    <span className="font-pixel pl-1 text-lg text-muted group-hover:text-paper/70">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <span className="display-sm block text-[1.7rem]">{ch.label}</span>
                      <span className="meta mt-0.5 block break-all text-muted group-hover:text-paper/70">
                        {ch.detail}
                      </span>
                    </span>
                    <span className="label pr-1" aria-hidden="true">
                      {ch.external ? "↗" : "→"}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
