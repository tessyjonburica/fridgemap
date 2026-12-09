import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import Link from "next/link";
import { Mail } from "lucide-react";
import { TextPage, type TextSection } from "@/components/marketing/text-page";
import { FridgeSticker } from "@/components/stickers/stickers";
import { buttonStyles } from "@/components/ui/button";
import { CONTACT_EMAIL, contactHref } from "@/lib/contact";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description:
    "Why FridgeMap exists: a free, non-commercial map that connects people in Lagos who have extra food with neighbours who need it, so good food gets eaten instead of thrown away.",
  path: "/about",
});

const sections: TextSection[] = [
  {
    id: "why",
    title: "Why FridgeMap",
    body: (
      <>
        <p>
          Every day, good food gets thrown away: trays left after a party, bread a bakery couldn&apos;t sell, a pot of
          stew that was a bit too big. And a few streets away, someone would have loved it.
        </p>
        <p>
          The food is there and the people are there. What&apos;s missing is a quick way to say &ldquo;there&apos;s food
          here, come and get it&rdquo;. FridgeMap is that: a live map of free food nearby.
        </p>
      </>
    ),
  },
  {
    id: "how",
    title: "How it works",
    body: (
      <ul>
        <li>
          <strong>Drops</strong> are one-off: someone posts what they have, how many portions and when to collect. They
          vanish when the time is up or the giver taps &ldquo;All gone&rdquo;.
        </li>
        <li>
          <strong>Spots</strong> are places that often have food, like community fridges, food banks, churches and
          restaurants. Anyone can <Link href="/suggest-spot">suggest a spot</Link>, and the team checks it first.
        </li>
        <li>
          <strong>&ldquo;I&apos;m coming&rdquo;</strong> keeps 1 to 4 portions for you, so you don&apos;t make the trip
          for nothing.
        </li>
      </ul>
    ),
  },
  {
    id: "what-we-believe",
    title: "What we believe",
    body: (
      <ul>
        <li>
          <strong>Food is for everyone.</strong> No forms, no questions, no proving anything. If it&apos;s on the map,
          it&apos;s for whoever needs a meal.
        </li>
        <li>
          <strong>It should work on any phone.</strong> FridgeMap is a simple website, made to load fast on cheap phones
          and slow connections.
        </li>
        <li>
          <strong>Privacy matters.</strong> Givers can keep their exact address private until someone reserves. See our{" "}
          <Link href="/privacy">privacy policy</Link>.
        </li>
        <li>
          <strong>Safety first.</strong> Read our <Link href="/safety">food safety guide</Link>. Anyone can report a
          problem in two taps.
        </li>
      </ul>
    ),
  },
  {
    id: "where",
    title: "Where it works",
    body: (
      <p>
        We&apos;re starting in Lagos, Nigeria, but FridgeMap works anywhere in the world. If there&apos;s no food on the
        map near you yet, you could be the first to share.
      </p>
    ),
  },
];

export default function AboutPage() {
  return (
    <TextPage
      kicker="About"
      title="A map so good food finds a home."
      intro="FridgeMap is a small, free project that helps neighbours share extra food instead of throwing it away."
      tone="bg-mint"
      sticker={<FridgeSticker className="size-11 md:size-16" />}
      sections={sections}
    >
      <section id="contact" className="scroll-mt-24 rounded-card border-2 border-ink/80 bg-butter p-6 md:p-8">
        <h2 className="text-2xl md:text-3xl">Contact the FridgeMap team</h2>
        <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-ink-70">
          Questions, ideas, a spot we should add, a paused account you think is a mistake, or a privacy request: we read
          everything. For a problem with a post, the quickest way is &ldquo;Report a problem&rdquo; on the post itself.
        </p>
        {CONTACT_EMAIL ? (
          <a href={contactHref("Hello FridgeMap")} className={buttonStyles({ className: "mt-6" })}>
            <Mail className="size-5" aria-hidden />
            {CONTACT_EMAIL}
          </a>
        ) : (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-ink-70">
            <Mail className="size-5" aria-hidden />
            Our contact email is on its way. Check back soon.
          </p>
        )}
      </section>
    </TextPage>
  );
}
