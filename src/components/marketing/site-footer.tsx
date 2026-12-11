import Link from "next/link";
import { contactHref } from "@/lib/contact";
import { Logo } from "./site-header";
import { SocialLinks } from "./social-links";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Use FridgeMap",
    links: [
      { href: "/map", label: "Free food nearby" },
      { href: "/share", label: "Share food" },
      { href: "/suggest-spot", label: "Suggest a spot" },
      { href: "/me", label: "My food" },
    ],
  },
  {
    title: "Good to know",
    links: [
      { href: "/safety", label: "Food safety" },
      { href: "/about", label: "About" },
      { href: "/#faq", label: "Questions" },
    ],
  },
  {
    title: "The small print",
    links: [
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="on-dark grid-texture bg-footer text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-6">
        <div className="col-span-2 md:col-span-1">
          <Logo dark />
          <p className="mt-4 max-w-xs leading-relaxed text-white/70">
            A live map of free food nearby. Share what you have, find what you need.
          </p>
          <a
            href={contactHref("Hello FridgeMap")}
            className="mt-5 inline-flex h-11 items-center rounded-full border border-hairline-dark px-5 text-white transition-colors hover:bg-white/10"
          >
            Contact the team
          </a>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-sm uppercase tracking-wider text-white/50">{col.title}</h2>
            <ul className="mt-4 space-y-1">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex min-h-11 items-center text-white/85 transition-colors hover:text-accent"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <p className="py-2 text-sm text-white/50">
            FridgeMap is free to use. Food is shared by people in your community, so always check it before you eat it.
          </p>
          <SocialLinks className="-mr-3 shrink-0" linkClassName="text-white/50 hover:bg-white/10 hover:text-white" />
        </div>
      </div>
    </footer>
  );
}
