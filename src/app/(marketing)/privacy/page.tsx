import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { ContactLink } from "@/components/marketing/contact-link";
import { TextPage, type TextSection } from "@/components/marketing/text-page";
import { PinSticker } from "@/components/stickers/stickers";

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description:
    "What FridgeMap collects, why, who can see it, and how to get it deleted.",
  path: "/privacy",
});

const UPDATED = "8 December 2026";

const sections: TextSection[] = [
  {
    id: "short-version",
    title: "The short version",
    body: (
      <ul>
        <li>You can browse the map without an account. We don&apos;t track you with ads or sell anything about you.</li>
        <li>To share or reserve, we need your email address so you can sign in.</li>
        <li>What you post is public, except the exact address when you choose &ldquo;only people who reserve&rdquo;.</li>
        <li>You can ask us to delete your account and your data at any time.</li>
      </ul>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <ul>
        <li>
          <strong>Your account:</strong> your email address, and a display name made from the part before the @. Other
          people don&apos;t see your email or name.
        </li>
        <li>
          <strong>What you share:</strong> the title, food tags, portions, note, optional photo, pickup time and
          location of each post, plus any private address and pickup instructions you add. Photos are shrunk and their
          hidden details (like the GPS position a camera adds) are removed on your phone before upload.
        </li>
        <li>
          <strong>Reservations:</strong> which posts you reserved, how many portions, and whether you cancelled.
        </li>
        <li>
          <strong>Reports and spot suggestions:</strong> what you reported and why, and spots you suggested.
        </li>
        <li>
          <strong>Your location:</strong> only if you tap &ldquo;use my location&rdquo;. It&apos;s used in your
          browser to centre the map and find food near you. We don&apos;t store it unless you put it on a post.
        </li>
        <li>
          <strong>Technical logs:</strong> our hosting providers keep short-lived logs (such as IP address and browser
          type) to keep the site running and secure.
        </li>
      </ul>
    ),
  },
  {
    id: "who-sees-what",
    title: "Who can see what",
    body: (
      <ul>
        <li>
          <strong>Everyone:</strong> active posts (title, tags, note, photo, portions, pickup time, area name and map
          pin) and approved spots. Posts don&apos;t show your name or email.
        </li>
        <li>
          <strong>People who reserve:</strong> the exact address and pickup instructions for that post. If you chose
          &ldquo;only people who reserve&rdquo;, the public pin is moved about 300 m and nobody else sees the exact
          spot.
        </li>
        <li>
          <strong>Only you:</strong> your reservations, your reports and your account details.
        </li>
        <li>
          <strong>The FridgeMap team:</strong> admins can see reports, hidden posts and account details (name, email,
          number of posts) to keep the site safe. We only look when we need to.
        </li>
      </ul>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and storage",
    body: (
      <p>
        We use one kind of cookie: the one that keeps you signed in. While you fill in the share form, your draft is kept
        on your own device for up to 24 hours so you don&apos;t lose it. There are no advertising or tracking cookies.
      </p>
    ),
  },
  {
    id: "services-we-use",
    title: "Services we use",
    body: (
      <>
        <p>These companies help run FridgeMap and only get what they need to do their job:</p>
        <ul>
          <li>
            <strong>Supabase</strong> stores accounts, posts and photos (servers in Ireland, EU).
          </li>
          <li>
            <strong>Vercel</strong> hosts the website.
          </li>
          <li>
            <strong>OpenFreeMap</strong> provides the map tiles. Your browser asks it for the part of the map you&apos;re
            looking at.
          </li>
          <li>
            <strong>Photon (Komoot)</strong> turns addresses into map positions. What you type in the address search, or
            the pin position, is sent to it through our server, so it doesn&apos;t see your IP address.
          </li>
          <li>
            <strong>OpenStreetMap routing services</strong> (FOSSGIS and OSRM) draw the route when you open directions
            after reserving. Your current position and the pickup spot are sent to them through our server, so they
            don&apos;t see your IP address, and we don&apos;t keep your position.
          </li>
          <li>
            <strong>Google Maps</strong> opens only when you tap &ldquo;Directions&rdquo; or &ldquo;Open in Google Maps&rdquo;. Google&apos;s own privacy
            policy applies there.
          </li>
        </ul>
        <p>Our font comes from Google Fonts but is served from our own site, so Google doesn&apos;t see your visit.</p>
      </>
    ),
  },
  {
    id: "how-long",
    title: "How long we keep it",
    body: (
      <p>
        Posts disappear from the map when their pickup window ends or they&apos;re marked all gone. We keep the record
        afterwards so you can see your history on &ldquo;My food&rdquo;, for safety reviews, and for the totals on our
        home page. Everything linked to your account is deleted when you ask us to delete it, except where we need to
        keep a little for safety, for example to stop a paused account from simply signing up again.
      </p>
    ),
  },
  {
    id: "your-rights",
    title: "Your choices and rights",
    body: (
      <>
        <p>
          You can ask to see the data we hold about you, correct it, download it, or delete your account. You can also
          object to how we use it. We&apos;ll reply within 30 days.
        </p>
        <p>
          To do any of these, <ContactLink subject="FridgeMap privacy request">contact the FridgeMap team</ContactLink>{" "}
          from the email address you sign in with. If you&apos;re not happy with our answer, you can complain to your
          data protection authority (in Nigeria, the Nigeria Data Protection Commission).
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <p>
        If we change how we use your data, we&apos;ll update this page and the date at the top. For big changes, we&apos;ll
        tell you on the site first.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <TextPage
      kicker="Privacy"
      title="Your details, kept small and safe."
      intro="We collect as little as we can, never sell it, and let you decide who sees where you are."
      updated={UPDATED}
      tone="bg-aqua"
      sticker={<PinSticker className="size-11 md:size-16" />}
      sections={sections}
    />
  );
}
