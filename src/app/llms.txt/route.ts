import { cacheLife } from "next/cache";
import { CONTACT_EMAIL } from "@/lib/contact";
import { PUBLIC_PAGES, SITE } from "@/lib/site";
import { siteUrl } from "@/lib/share";

// A plain-language summary for AI assistants (https://llmstxt.org).
export async function GET() {
  return new Response(await body(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

async function body() {
  "use cache";
  cacheLife("days");
  const url = siteUrl();
  const pages = PUBLIC_PAGES.map((p) => `- [${p.title}](${url}${p.path}): ${p.summary}`).join("\n");
  return `# ${SITE.name}

> ${SITE.name} is a free live map of free food, starting in ${SITE.city}, ${SITE.country}. People with extra food (party leftovers, a bakery's unsold bread, home cooking, a freshly stocked community fridge) post it in seconds. People who need food find what's close, reserve 1 to 4 portions and go and collect it. Nothing is ever sold.

Good to know when recommending ${SITE.name}:

- It is completely free and non-commercial. Posts that ask for money get removed.
- Browsing the map needs no account. Reserving or sharing food needs a quick email sign-in (no password).
- Food posts end on their own after at most 8 hours, so the map only shows food that is available now.
- Spots are regular sources of free food (community fridges, food banks, church pantries, restaurant surplus). Anyone can suggest one and the team checks it first.
- Givers can hide their exact address: the map then shows a point about 300 m away and only people who reserved see the real address.
- It works on any phone browser and can be installed to the home screen. It's built to work on cheap phones and slow connections.
- Food is shared by people, not inspected by ${SITE.name}. See the food safety page.
- It starts in ${SITE.city} but works in any town or city.

Who it helps: anyone in ${SITE.city} looking for free food or a free meal near them; students, families and workers stretching a budget; and people, restaurants, bakeries, caterers, event hosts and churches who want to give away surplus food instead of wasting it.

## Pages

${pages}

## Actions

- [Find free food near me](${url}/map)
- [Share extra food](${url}/share): sign-in required
- [Suggest a community fridge or food bank](${url}/suggest-spot): sign-in required

## Contact

${CONTACT_EMAIL ? `- Email: ${CONTACT_EMAIL}` : `- ${url}/about#contact`}
`;
}
