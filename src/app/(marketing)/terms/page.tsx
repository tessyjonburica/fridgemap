import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import Link from "next/link";
import { ContactLink } from "@/components/marketing/contact-link";
import { TextPage, type TextSection } from "@/components/marketing/text-page";
import { OtherFoodSticker } from "@/components/stickers/stickers";

export const metadata: Metadata = pageMetadata({
  title: "Terms of use",
  description:
    "The rules for using FridgeMap, in plain words.",
  path: "/terms",
});

const UPDATED = "8 December 2026";

const sections: TextSection[] = [
  {
    id: "the-basics",
    title: "The basics",
    body: (
      <>
        <p>
          FridgeMap (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is a free website that shows food people are giving away
          nearby. By using it you agree to these terms. If you don&apos;t agree, please don&apos;t use FridgeMap.
        </p>
        <p>
          You need to be at least 16 to create an account, or have a parent or guardian&apos;s permission. Browsing the
          map doesn&apos;t need an account.
        </p>
      </>
    ),
  },
  {
    id: "what-we-do",
    title: "What FridgeMap does, and doesn't do",
    body: (
      <>
        <p>
          We provide the map and the tools to post, reserve and report. We don&apos;t make, store, check, transport or
          hand over any food, and we&apos;re not part of the arrangement between the person sharing and the person
          collecting.
        </p>
        <p>
          That means we can&apos;t promise that food is safe, that it will be there when you arrive, or that a post is
          accurate. Please read our <Link href="/safety">food safety guide</Link> and use your own judgement.
        </p>
      </>
    ),
  },
  {
    id: "sharing-food",
    title: "If you share food",
    body: (
      <ul>
        <li>The food must be free. Don&apos;t ask for money, swaps, favours or personal details in return.</li>
        <li>
          Only share food that is safe to eat and that you have the right to give away. You are responsible for the food
          you share.
        </li>
        <li>Describe it honestly, including allergens, and keep your post up to date. Tap &ldquo;All gone&rdquo; when it&apos;s gone.</li>
        <li>Photos and notes must be your own and must not show other people without their permission.</li>
        <li>You can share up to 5 times a day.</li>
        <li>
          You let us show what you post (title, food tags, note, photo, pickup time and location) on FridgeMap and in
          link previews when someone shares it. You still own it.
        </li>
      </ul>
    ),
  },
  {
    id: "collecting-food",
    title: "If you collect food",
    body: (
      <ul>
        <li>Only reserve what you&apos;ll collect, and cancel if your plans change.</li>
        <li>Be kind and on time. The person sharing is doing you a favour.</li>
        <li>You decide whether to eat food you collect. Check it first.</li>
        <li>Keep the pickup address you&apos;re given to yourself. Don&apos;t share or post it anywhere else.</li>
      </ul>
    ),
  },
  {
    id: "not-allowed",
    title: "Not allowed",
    body: (
      <ul>
        <li>Selling anything, advertising, scams or spam.</li>
        <li>Alcohol, tobacco, medicines, drugs or anything that isn&apos;t food or drink.</li>
        <li>Rude, hateful, sexual or violent words or pictures.</li>
        <li>Pretending to be someone else, or making fake posts or reports.</li>
        <li>Collecting other people&apos;s details, scraping the site, or trying to break or overload it.</li>
      </ul>
    ),
  },
  {
    id: "reports-and-pauses",
    title: "Reports, hidden posts and paused accounts",
    body: (
      <>
        <p>
          Anyone can report a post. A post reported by three different people is hidden automatically. The FridgeMap
          team can also hide posts, turn down suggested spots, and pause accounts that break these terms. A paused
          account can still browse, but can&apos;t share, reserve or suggest spots.
        </p>
        <p>
          If you think we got it wrong, <ContactLink subject="My FridgeMap account was paused">contact the FridgeMap team</ContactLink>{" "}
          and we&apos;ll take another look.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Our responsibility",
    body: (
      <>
        <p>
          FridgeMap is offered free and &ldquo;as is&rdquo;. We work hard to keep it running and safe, but it may
          sometimes be unavailable or contain mistakes.
        </p>
        <p>
          As far as the law allows, we aren&apos;t responsible for any illness, injury, loss or damage that comes from
          food shared or collected through FridgeMap, or from meeting other people. Nothing in these terms limits any
          rights you have that the law doesn&apos;t allow us to limit.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes and ending",
    body: (
      <>
        <p>
          We may update these terms as FridgeMap grows. If we make a big change, we&apos;ll say so on the site. Using
          FridgeMap after a change means you accept the new terms.
        </p>
        <p>
          You can stop using FridgeMap at any time and ask us to delete your account. See our{" "}
          <Link href="/privacy">privacy policy</Link> for how.
        </p>
        <p>These terms are governed by the laws of the Federal Republic of Nigeria.</p>
      </>
    ),
  },
  {
    id: "contact",
    title: "Questions",
    body: (
      <p>
        Anything unclear? <ContactLink subject="Question about the FridgeMap terms">Contact the FridgeMap team</ContactLink>.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <TextPage
      kicker="Terms of use"
      title="The rules, in plain words."
      intro="Short version: keep it free, keep it safe, be kind, and tell us when something's wrong."
      updated={UPDATED}
      tone="bg-sky"
      sticker={<OtherFoodSticker className="size-11 md:size-16" />}
      sections={sections}
    />
  );
}
