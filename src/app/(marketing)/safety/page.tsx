import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import Link from "next/link";
import { TextPage, type TextSection } from "@/components/marketing/text-page";
import { CookedMealSticker } from "@/components/stickers/stickers";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = pageMetadata({
  title: "Food safety",
  description:
    "Simple tips for sharing and collecting free food safely: what you can share, how long cooked food can sit out in the heat, and what to check before you eat.",
  path: "/safety",
});

const sections: TextSection[] = [
  {
    id: "golden-rules",
    title: "The golden rules",
    body: (
      <>
        <ul>
          <li>
            <strong>Only share food you&apos;d happily eat yourself</strong> or give to your own family.
          </li>
          <li>
            <strong>Keep hot food hot and cold food cold.</strong> Food that needs the fridge shouldn&apos;t sit out
            for more than 2 hours, or 1 hour on a very hot day.
          </li>
          <li>
            <strong>Say what&apos;s in it.</strong> Mention nuts, milk, eggs, wheat, fish, shellfish, sesame or soy
            in the note.
          </li>
          <li>
            <strong>When in doubt, leave it out.</strong> If food looks, smells or tastes off, don&apos;t share it
            and don&apos;t eat it.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "good-to-share",
    title: "Good to share",
    body: (
      <ul>
        <li>Bread, pastries, cakes and biscuits from the same day or the day before.</li>
        <li>Whole fruit and vegetables.</li>
        <li>Sealed packaged food and drinks that are within their date.</li>
        <li>Cooked meals that were kept hot, or cooled quickly and kept in the fridge, and cooked within the last day.</li>
        <li>Party and event food that was served safely and hasn&apos;t been picked over.</li>
      </ul>
    ),
  },
  {
    id: "please-dont-share",
    title: "Please don't share",
    body: (
      <ul>
        <li>Anything past its &ldquo;use by&rdquo; date (&ldquo;best before&rdquo; is fine for dry food if it looks good).</li>
        <li>Food that has been left out in the heat, or that someone has already eaten from.</li>
        <li>Raw meat, chicken, fish or eggs unless they are sealed and were kept cold the whole time.</li>
        <li>Opened baby formula or baby food. Only share these sealed.</li>
        <li>Home-made drinks with ice, raw milk, or anything containing alcohol.</li>
        <li>Food that has been reheated more than once.</li>
      </ul>
    ),
  },
  {
    id: "when-you-share",
    title: "When you share",
    body: (
      <>
        <ul>
          <li>
            Pick a short pickup window for cooked food. FridgeMap warns you if you choose more than 4 hours, and every
            post ends on its own after 8 hours at most.
          </li>
          <li>Pack portions in clean, covered containers or bags, so people don&apos;t need to bring their own.</li>
          <li>Wash your hands before packing food, and keep it off the floor.</li>
          <li>Write what the food is, when it was made and any allergens in the note.</li>
          <li>Tap &ldquo;All gone&rdquo; as soon as everything has been collected, so nobody makes a wasted trip.</li>
        </ul>
        <p>
          Sharing from a business? Follow your usual food hygiene rules. FridgeMap is a way to let people know, it
          doesn&apos;t replace them.
        </p>
      </>
    ),
  },
  {
    id: "when-you-collect",
    title: "When you collect",
    body: (
      <ul>
        <li>Look and smell before you eat. If anything seems wrong, don&apos;t eat it.</li>
        <li>Eat cooked food soon, or put it in the fridge straight away. Reheat until it&apos;s steaming hot all the way through.</li>
        <li>Ask about ingredients if you have an allergy. If you&apos;re not sure, it&apos;s safer to skip it.</li>
        <li>Food for babies, pregnant people, older people or anyone unwell needs extra care. Choose sealed or freshly made food.</li>
        <li>Can&apos;t make it after all? Cancel your reservation so someone else can have the portions.</li>
      </ul>
    ),
  },
  {
    id: "meeting-safely",
    title: "Meeting safely",
    body: (
      <ul>
        <li>
          Givers: you can choose &ldquo;only people who reserve&rdquo; so the map shows a spot about 300 m away. The
          exact address goes only to people who tapped &ldquo;I&apos;m coming&rdquo;.
        </li>
        <li>Where you can, hand food over at a door, gate, shop counter or another public place.</li>
        <li>Collect in daylight if you can, and let someone know where you&apos;re going.</li>
        <li>Nobody should ever ask you for money, bank details or anything in return. If they do, report the post.</li>
      </ul>
    ),
  },
  {
    id: "if-something-goes-wrong",
    title: "If something goes wrong",
    body: (
      <>
        <p>
          If a post looks unsafe, there&apos;s no food there, or something else is wrong, tap{" "}
          <strong>Report a problem</strong> on the post. A post reported by three people is hidden straight away while
          the FridgeMap team takes a look.
        </p>
        <p>
          If you feel unwell after eating food, get medical help. If you have a serious symptom like trouble breathing,
          call your local emergency number (112 in Nigeria) right away.
        </p>
        <p>
          FridgeMap doesn&apos;t check, store or handle any food. Each giver is responsible for the food they share, and
          each person decides for themselves what to eat. See our <Link href="/terms">terms</Link> for more.
        </p>
      </>
    ),
  },
];

export default function SafetyPage() {
  return (
    <TextPage
      kicker="Food safety"
      title="Share it safe, eat it happy."
      intro="A few simple habits keep shared food good to eat. Read this once before you share or collect."
      tone="bg-butter"
      sticker={<CookedMealSticker className="size-11 md:size-16" />}
      sections={sections}
    >
      <div className="flex flex-col gap-3 rounded-card border-2 border-ink/80 bg-mint p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-lg">Ready to go?</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/share" arrow>
            Share food
          </ButtonLink>
          <ButtonLink href="/map" variant="ghost">
            Find food
          </ButtonLink>
        </div>
      </div>
    </TextPage>
  );
}
