"use client";

import { ArrowUpRight, Download } from "lucide-react";
import { content } from "@/lib/i18n";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";

const CV_URL =
  "https://drive.google.com/file/d/1sBHN8_QaZRGmizCfE9HebSMYU1p-yPzo/view?usp=drive_link";

export function ContactView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  return (
    <PageFrame>
      <PageHeader
        index={en ? "05 / CONTACT" : "05 / KONTAK"}
        title={t.contact.title}
        description={t.contact.subtitle}
        aside={en ? "OPEN FOR INQUIRIES" : "TERBUKA UNTUK INKUIRI"}
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <div className="border border-line bg-surface">
          <div className="grid lg:grid-cols-[1.2fr_0.8fr]">
            <div className="border-b border-line p-6 sm:p-10 lg:border-b-0 lg:border-r">
              <p className="meta text-muted">{en ? "CONTACT DETAILS" : "DETAIL KONTAK"}</p>

              <div className="mt-6 space-y-5 border-t border-line pt-6">
                <div>
                  <p className="meta mb-1 text-muted">{t.contact.directEmail}</p>
                  <a
                    href="mailto:janalbireo123@gmail.com"
                    className="display-sm break-all px-1 text-xl underline-offset-4 transition-colors hover:bg-accent hover:text-accent-ink sm:text-2xl"
                  >
                    janalbireo123@gmail.com
                  </a>
                </div>
                <div>
                  <p className="meta mb-1 text-muted">{t.contact.location}</p>
                  <p className="display-sm text-xl">{t.contact.locationValue}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-8 p-6 sm:p-10">
              <div>
                <p className="meta mb-3 text-muted">{t.contact.connectTitle}</p>
                <div>
                  <a
                    href="mailto:janalbireo123@gmail.com"
                    className="label flex items-center justify-between border-t border-line py-3 text-ink transition-colors hover:text-muted"
                  >
                    {t.contact.buttons.email}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="https://linkedin.com/in/janalbireogd"
                    target="_blank"
                    rel="noreferrer"
                    className="label flex items-center justify-between border-t border-line py-3 text-ink transition-colors hover:text-muted"
                  >
                    {t.contact.buttons.linkedin}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="https://github.com/albiruby"
                    target="_blank"
                    rel="noreferrer"
                    className="label flex items-center justify-between border-t border-line py-3 text-ink transition-colors hover:text-muted"
                  >
                    {t.contact.buttons.github}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href={CV_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="label flex items-center justify-between border-y border-line py-3 text-ink transition-colors hover:text-muted"
                  >
                    {t.contact.buttons.download}
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div>
                <p className="meta text-muted">POLITEKNIK NEGERI JAKARTA</p>
                <p className="meta mt-1 text-muted">BOGOR · DEPOK · JAKARTA</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
