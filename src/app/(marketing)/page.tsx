import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Clock, MapPin } from "lucide-react";
import { ImpactNumbers, ImpactNumbersSkeleton } from "@/components/marketing/impact-numbers";
import {
  BlobBuddy,
  BreadSticker,
  CookedMealSticker,
  FoodSticker,
  FridgeSticker,
  FruitSticker,
  HeartSticker,
  PastrySticker,
  PinSticker,
  RiceSticker,
  SparkleSticker,
} from "@/components/stickers/stickers";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <Hero />
      <UseCaseMarquee />
      <HowItWorks />
      <WhoItsFor />
      <Impact />
      <Faq />
      <FinalCta />
      <JsonLd data={faqJsonLd()} />
    </>
  );
}

/* ---------------- Hero ---------------- */

function Hero() {
  return (
    <section className="grid-texture-light relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 md:grid-cols-[1.1fr_1fr] md:px-6 md:pb-24 md:pt-20">
        <div className="text-center md:text-left">
          <Badge tone="fresh" live className="animate-slide-up px-3.5 py-1.5 text-sm">
            Free food nearby, live
          </Badge>
          <h1 className="mx-auto mt-6 max-w-[13ch] animate-slide-up text-[44px] leading-[1.04] tracking-tight [animation-delay:60ms] md:mx-0 md:text-[76px]">
            Free food, right around the corner.
          </h1>
          <p className="mx-auto mt-6 max-w-lg animate-slide-up text-lg leading-relaxed text-ink-70 [animation-delay:120ms] md:mx-0 md:text-xl">
            FridgeMap is a live map of free food. Got extra? Share it in seconds. Hungry? See what&apos;s close,
            tap &ldquo;I&apos;m coming&rdquo; and go and get it.
          </p>
          <div className="mt-8 flex animate-slide-up flex-col items-stretch gap-3 [animation-delay:180ms] sm:flex-row sm:justify-center md:justify-start">
            <ButtonLink href="/map" size="lg" arrow>
              Find food near me
            </ButtonLink>
            <ButtonLink href="/share" size="lg" variant="ghost">
              Share food
            </ButtonLink>
          </div>
          <p className="mt-5 animate-slide-up text-sm text-ink-muted [animation-delay:240ms]">
            No account needed to look around. Always free.
          </p>
        </div>

        <HeroCollage />
      </div>
    </section>
  );
}

/** Illustration: a sticker-style post card with food stickers floating around it. */
function HeroCollage() {
  return (
    <div aria-hidden className="relative mx-auto h-[340px] w-full max-w-[420px] md:h-[440px]">
      <div className="absolute inset-x-6 top-6 bottom-6 rotate-3 rounded-[2rem] border-2 border-hairline bg-mint md:inset-x-4" />
      <div className="absolute inset-x-8 top-10 -rotate-2 rounded-card border-2 border-ink/80 bg-white p-4 shadow-soft-lg md:inset-x-6 md:top-14 md:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-blush">
            <CookedMealSticker className="size-11" />
          </span>
          <div className="min-w-0">
            <Badge tone="fresh" live>
              Just posted
            </Badge>
            <p className="mt-1.5 text-lg leading-snug">Jollof rice &amp; chicken</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink-70">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" /> Yaba · 600 m
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" /> 2 h left
              </span>
            </p>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-sm">
            <span>6 portions left</span>
            <span className="text-ink-muted">of 10</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-section">
            <div className="h-full w-[60%] rounded-full bg-accent" />
          </div>
        </div>
        <div className="mt-4 flex h-12 items-center justify-center rounded-full bg-deep text-white">I&apos;m coming</div>
      </div>

      <div className="absolute bottom-6 left-2 flex rotate-[-4deg] items-center gap-2 rounded-full border-2 border-ink/80 bg-butter py-2 pl-2 pr-4 shadow-soft md:bottom-10 md:left-0">
        <span className="grid size-9 place-items-center rounded-full bg-white">
          <HeartSticker className="size-6" />
        </span>
        <span className="text-sm">All gone, thank you!</span>
      </div>

      <PinSticker className="absolute right-2 top-0 size-16 animate-float [--rot:10deg] md:size-20" />
      <BreadSticker className="absolute -left-1 top-2 size-14 animate-float [--rot:-12deg] [animation-delay:0.6s] md:size-16" />
      <FruitSticker className="absolute bottom-0 right-6 size-14 animate-float [--rot:8deg] [animation-delay:1.2s] md:size-16" />
      <SparkleSticker className="absolute right-0 top-1/2 size-10 animate-float [animation-delay:0.3s]" />
    </div>
  );
}

/* ---------------- Marquee ---------------- */

const USE_CASES = [
  { tag: "pastries", label: "Bakery end-of-day" },
  { tag: "cooked_meal", label: "Party leftovers" },
  { tag: "groceries", label: "Community fridges" },
  { tag: "rice", label: "Church & mosque food drives" },
  { tag: "soup_stew", label: "Home cooks with extra" },
  { tag: "bread", label: "Restaurant surplus" },
  { tag: "fruit", label: "Market leftovers" },
  { tag: "drinks", label: "Office events" },
];

function UseCaseMarquee() {
  const row = [...USE_CASES, ...USE_CASES, ...USE_CASES];
  return (
    <section aria-label="Where free food comes from" className="overflow-hidden border-y-2 border-ink/80 bg-accent py-4">
      <ul className="flex w-max animate-marquee gap-3 motion-reduce:animate-none">
        {row.map((u, i) => (
          <li
            key={i}
            aria-hidden={i >= USE_CASES.length || undefined}
            className="flex shrink-0 items-center gap-2 rounded-full border-2 border-ink/80 bg-paper py-1.5 pl-1.5 pr-4"
          >
            <span className="grid size-8 place-items-center rounded-full bg-white">
              <FoodSticker tag={u.tag} className="size-6" />
            </span>
            <span className="whitespace-nowrap">{u.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- How it works ---------------- */

const FIND_STEPS = [
  { title: "Open the map", body: "See free food near you right now, with how many portions are left and when pickup ends." },
  { title: "Tap “I’m coming”", body: "Save 1 to 4 portions so they're kept for you. Plans changed? Cancel in two taps." },
  { title: "Go and collect", body: "Get directions and the pickup details, then enjoy. Say thanks if you can!" },
];

const SHARE_STEPS = [
  { title: "Tap the food", body: "Pick stickers for what you have, say how many portions, and add a photo if you like." },
  { title: "Choose a time", body: "Pick a pickup window from 30 minutes to 8 hours. It disappears on its own after." },
  { title: "Drop a pin", body: "Show your exact spot, or just the area. Only people who reserve see the exact address." },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          kicker="How it works"
          title="Under 30 seconds, either way."
          body="Finding food takes three taps. Sharing it takes about the same."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <StepsCard
            tone="bg-sky"
            title="Finding food"
            sticker={<PinSticker className="size-12" />}
            steps={FIND_STEPS}
            cta={{ href: "/map", label: "See food nearby" }}
          />
          <StepsCard
            tone="bg-butter"
            title="Sharing food"
            sticker={<RiceSticker className="size-12" />}
            steps={SHARE_STEPS}
            cta={{ href: "/share", label: "Share food" }}
          />
        </div>
      </div>
    </section>
  );
}

function StepsCard({
  tone,
  title,
  sticker,
  steps,
  cta,
}: {
  tone: string;
  title: string;
  sticker: React.ReactNode;
  steps: { title: string; body: string }[];
  cta: { href: string; label: string };
}) {
  return (
    <div className={cn("rounded-card border-2 border-ink/80 p-6 md:p-8", tone)}>
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-2xl md:text-3xl">{title}</h3>
        <span className="grid size-16 shrink-0 rotate-6 place-items-center rounded-2xl border-2 border-ink/80 bg-white">
          {sticker}
        </span>
      </div>
      <ol className="mt-6 space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4 rounded-card-sm bg-white/70 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-deep text-white tabular-nums">
              {i + 1}
            </span>
            <div>
              <p className="text-lg leading-snug">{s.title}</p>
              <p className="mt-1 leading-relaxed text-ink-70">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <ButtonLink href={cta.href} className="mt-6" arrow>
        {cta.label}
      </ButtonLink>
    </div>
  );
}

/* ---------------- Who it's for ---------------- */

const AUDIENCES: { title: string; body: string; tone: string; sticker: React.ReactNode }[] = [
  {
    title: "Anyone who'd like a meal",
    body: "Students, families, workers on a long day. No forms, no questions. If it's on the map, it's for you.",
    tone: "bg-mint",
    sticker: <CookedMealSticker className="size-12" />,
  },
  {
    title: "Party and event hosts",
    body: "Too much jollof after the wedding? Post it before you pack up, and it's gone in an hour.",
    tone: "bg-peach",
    sticker: <RiceSticker className="size-12" />,
  },
  {
    title: "Bakeries and restaurants",
    body: "Share end-of-day surplus instead of binning it. Set a pickup window and get on with closing.",
    tone: "bg-butter",
    sticker: <PastrySticker className="size-12" />,
  },
  {
    title: "Community fridges and food banks",
    body: "Put your spot on the map once, then post “just stocked” whenever there's something new.",
    tone: "bg-aqua",
    sticker: <FridgeSticker className="size-12" />,
  },
  {
    title: "Churches, mosques and NGOs",
    body: "Running a food drive? Let people nearby know what's ready and when to come.",
    tone: "bg-sky",
    sticker: <BreadSticker className="size-12" />,
  },
  {
    title: "Home cooks with extra",
    body: "Cooked a big pot? A neighbour you haven't met yet would love a plate.",
    tone: "bg-blush",
    sticker: <HeartSticker className="size-12" />,
  },
];

function WhoItsFor() {
  return (
    <section className="bg-section px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          kicker="Who it's for"
          title="Good food shouldn't go in the bin."
          body="Every day, perfectly good food is thrown away a few streets from someone who'd love it. FridgeMap connects the two."
        />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCES.map((a, i) => (
            <li
              key={a.title}
              className={cn(
                "rounded-card border-2 border-ink/80 p-6 transition-transform duration-300 ease-soft hover:-translate-y-1",
                a.tone,
                i % 2 === 0 ? "md:-rotate-1" : "md:rotate-1",
              )}
            >
              <span className="grid size-16 place-items-center rounded-2xl border-2 border-ink/80 bg-white">
                {a.sticker}
              </span>
              <h3 className="mt-5 text-xl">{a.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-70">{a.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------- Impact ---------------- */

function Impact() {
  return (
    <section className="on-dark grid-texture bg-deep px-4 py-20 text-white md:px-6 md:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-sm uppercase tracking-wider text-accent">Live numbers</p>
          <h2 className="mt-3 text-4xl leading-tight md:text-5xl">Food shared so far.</h2>
          <p className="mt-4 text-lg leading-relaxed text-white/70">
            Straight from the map, updated every few minutes. Every portion is a meal that didn&apos;t go to waste.
          </p>
        </div>
        <Suspense fallback={<ImpactNumbersSkeleton />}>
          <ImpactNumbers />
        </Suspense>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */

// `text` is the plain answer for search engines when `a` has links in it.
const FAQ: { q: string; a: React.ReactNode; text?: string }[] = [
  {
    q: "Is it really free?",
    a: "Yes. Nobody pays for food on FridgeMap and nobody sells it. If a post asks for money, please report it and we'll take it down.",
  },
  {
    q: "Do I need an account?",
    a: "Not to look around. To reserve a portion or share food, sign in with your email. We send you a link, so there's no password to remember.",
  },
  {
    q: "How does “I'm coming” work?",
    a: "It keeps 1 to 4 portions for you until the pickup window ends, so nobody else takes them. You'll see the pickup details and directions. If your plans change, cancel so someone else can have them.",
  },
  {
    q: "Is the food safe to eat?",
    a: (
      <>
        People who share confirm their food is fresh and stored properly, and cooked food gets short pickup windows. But
        it&apos;s shared by people, not checked by us, so always look, smell and use your judgement. Our{" "}
        <Link href="/safety" className="text-deep underline underline-offset-4">
          food safety guide
        </Link>{" "}
        has simple tips for sharing and collecting.
      </>
    ),
    text: "People who share confirm their food is fresh and stored properly, and cooked food gets short pickup windows. But it's shared by people, not checked by us, so always look, smell and use your judgement. The FridgeMap food safety guide has simple tips for sharing and collecting.",
  },
  {
    q: "Will strangers see my home address?",
    a: "Only if you want them to. Choose “only people who reserve” and the map shows a spot about 300 m away. The exact address goes only to people who tapped “I'm coming”.",
  },
  {
    q: "What's a spot?",
    a: "A place that has food regularly, like a community fridge, food bank, church or restaurant. Anyone can suggest one, and the FridgeMap team checks it before it goes on the map.",
  },
  {
    q: "Where does FridgeMap work?",
    a: "Anywhere. We're starting in Lagos, Nigeria, but you can share or find food in any town or city.",
  },
  {
    q: "What if something's wrong with a post?",
    a: "Tap “Report a problem” on the post and pick a reason. That's two taps. A post reported by three people is hidden straight away while the team takes a look.",
  },
];

function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.text ?? String(f.a) },
    })),
  };
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1fr_1.6fr]">
        <div>
          <SectionHeading kicker="Questions" title="Good to know." align="left" />
          <BlobBuddy mood="curious" className="mt-8 hidden h-24 w-32 animate-float md:block" />
        </div>
        <div className="space-y-3">
          {FAQ.map((f) => (
            <details
              key={f.q}
              className="group rounded-card-sm border-2 border-hairline bg-white open:border-ink/80 open:bg-mint/40"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-lg [&::-webkit-details-marker]:hidden">
                {f.q}
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-section text-xl leading-none transition-transform duration-300 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="px-5 pb-5 leading-relaxed text-ink-70">{f.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Final call to action ---------------- */

function FinalCta() {
  return (
    <section className="px-4 pb-20 md:px-6 md:pb-28">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border-2 border-ink/80 bg-accent px-6 py-14 text-center md:py-20">
        <RiceSticker aria-hidden className="absolute -left-2 top-6 hidden size-20 -rotate-12 sm:block" />
        <PastrySticker aria-hidden className="absolute bottom-6 right-4 hidden size-20 rotate-12 sm:block" />
        <SparkleSticker aria-hidden className="absolute right-10 top-8 size-10 animate-float" />
        <h2 className="mx-auto max-w-[18ch] text-4xl leading-tight md:text-6xl">
          Got extra food? Someone nearby would love it.
        </h2>
        <p className="mx-auto mt-5 max-w-lg text-lg text-ink/75">
          Share it in under 30 seconds, or see what&apos;s waiting for you right now.
        </p>
        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <ButtonLink href="/share" size="lg" arrow>
            Share food
          </ButtonLink>
          <ButtonLink href="/map" size="lg" variant="ghost">
            Find food near me
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Shared ---------------- */

function SectionHeading({
  kicker,
  title,
  body,
  align = "center",
}: {
  kicker: string;
  title: string;
  body?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      <p className="text-sm uppercase tracking-wider text-deep">{kicker}</p>
      <h2 className="mt-3 text-4xl leading-tight md:text-5xl">{title}</h2>
      {body ? <p className="mt-4 text-lg leading-relaxed text-ink-70">{body}</p> : null}
    </div>
  );
}
