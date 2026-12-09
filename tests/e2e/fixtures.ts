import { test as base, expect, type Page } from "@playwright/test";

export const MOCK = "http://localhost:54321";

/** A plain cream map style, so the map renders without reaching OpenFreeMap. */
const STUB_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#FFFDF2" } }],
};

const PHOTON_SEARCH = {
  features: [
    {
      geometry: { coordinates: [3.3792, 6.5244] },
      properties: { osm_id: 1, osm_type: "N", name: "Yaba Market", district: "Yaba", city: "Lagos", country: "Nigeria" },
    },
  ],
};
const PHOTON_REVERSE = {
  features: [{ geometry: { coordinates: [3.3792, 6.5244] }, properties: { district: "Yaba", street: "Herbert Macaulay Way", housenumber: "12" } }],
};

async function stubOutsideServices(page: Page) {
  await page.route("https://tiles.openfreemap.org/**", (route) => route.fulfill({ json: STUB_STYLE }));
  await page.route("https://photon.komoot.io/reverse**", (route) => route.fulfill({ json: PHOTON_REVERSE }));
  await page.route("https://photon.komoot.io/api/**", (route) => route.fulfill({ json: PHOTON_SEARCH }));
  // Vercel Analytics only exists on Vercel.
  await page.route("**/_vercel/**", (route) => route.fulfill({ status: 204, body: "" }));
}

/** Signs in through the real magic-link callback. The mock treats token_hash as the email. */
export async function signIn(page: Page, email: string, next = "/map") {
  await page.goto(`/auth/callback?token_hash=${encodeURIComponent(email)}&type=magiclink&next=${encodeURIComponent(next)}`);
  await page.waitForURL((url) => url.pathname === next.split("?")[0]);
}

type Fixtures = { consoleErrors: string[] };

export const test = base.extend<Fixtures>({
  consoleErrors: async ({ page, request }, provide) => {
    await request.post(`${MOCK}/__reset`);
    await stubOutsideServices(page);
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`${msg.text()} (at ${page.url()})`);
    });
    page.on("pageerror", (err) => errors.push(`${err.message} (at ${page.url()})`));
    await provide(errors);
  },
});

export { expect };
