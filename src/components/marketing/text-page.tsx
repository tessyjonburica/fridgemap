import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type TextSection = { id: string; title: string; body: ReactNode };

/**
 * Layout for the safety, about and legal pages: a sticker-style heading card,
 * a list of sections ("On this page") and readable text.
 */
export function TextPage({
  kicker,
  title,
  intro,
  updated,
  sticker,
  tone = "bg-mint",
  sections,
  children,
}: {
  kicker: string;
  title: string;
  intro: ReactNode;
  /** e.g. "8 December 2026" */
  updated?: string;
  sticker?: ReactNode;
  tone?: string;
  sections: TextSection[];
  children?: ReactNode;
}) {
  return (
    <div className="grid-texture-light">
      <div className="mx-auto max-w-5xl px-4 pb-20 pt-8 md:px-6 md:pt-14">
        <header className={cn("relative overflow-hidden rounded-card border-2 border-ink/80 p-6 md:p-10", tone)}>
          {sticker ? (
            <span
              aria-hidden
              className="absolute right-4 top-4 grid size-16 rotate-6 place-items-center rounded-2xl border-2 border-ink/80 bg-white md:right-8 md:top-8 md:size-24"
            >
              {sticker}
            </span>
          ) : null}
          <p className="pr-20 text-sm uppercase tracking-wider text-deep md:pr-0">{kicker}</p>
          <h1 className="mt-3 max-w-[18ch] pr-16 text-4xl leading-tight md:pr-0 md:text-6xl">{title}</h1>
          <div className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-70">{intro}</div>
          {updated ? <p className="mt-4 text-sm text-ink-muted">Last updated {updated}</p> : null}
        </header>

        <div className="mt-10 grid gap-10 md:grid-cols-[220px_1fr]">
          <nav aria-label="On this page" className="md:sticky md:top-28 md:self-start">
            <p className="text-sm uppercase tracking-wider text-ink-muted">On this page</p>
            <ul className="mt-3 flex flex-wrap gap-2 md:flex-col md:gap-0">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-hairline bg-white px-4 text-sm text-ink-70 transition-colors hover:text-ink md:rounded-none md:border-0 md:bg-transparent md:px-0 md:text-base"
                  >
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 space-y-12">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="text-2xl md:text-3xl">{s.title}</h2>
                <div className="prose-fm mt-4">{s.body}</div>
              </section>
            ))}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
