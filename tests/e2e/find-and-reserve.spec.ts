import { test, expect, signIn, MOCK } from "./fixtures";

const JOLLOF = "9a000000-0000-4000-8000-000000000001";

/** The jollof card in the list (the map pin has the same name). */
const jollofCard = (page: import("@playwright/test").Page) => page.locator(`[data-item-id="${JOLLOF}"] > button`);

test.describe("Finder: find food and reserve it", () => {
  test("browse the map without an account, then sign in and reserve", async ({ page, consoleErrors }) => {
    await page.goto("/map");
    await expect(page.getByRole("heading", { level: 1, name: "Food near you" })).toBeVisible();
    await expect(page.getByText("2 posts within")).toBeVisible();

    await jollofCard(page).click();
    await page.getByRole("link", { name: "See details" }).click();
    await expect(page).toHaveURL(new RegExp(`/p/${JOLLOF}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Jollof rice and chicken" })).toBeVisible();

    // The exact address isn't on the page before reserving.
    await expect(page.getByText("7 Borno Way")).toHaveCount(0);

    // Signed out, "I'm coming" goes to sign-in and comes back.
    await page.getByRole("link", { name: "I'm coming" }).click();
    await expect(page).toHaveURL(/\/signin\?next=/);
    await expect(page.getByRole("heading", { name: "Sign in to FridgeMap" })).toBeVisible();
    await page.getByLabel("Your email").fill("finder@example.com");
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

    // Opening the emailed link (the mock signs in whoever the token names).
    const started = Date.now();
    await signIn(page, "finder@example.com", `/p/${JOLLOF}`);

    await page.getByRole("button", { name: "One more" }).click();
    await page.getByRole("button", { name: "I'm coming" }).click();
    const reservation = page.getByRole("region", { name: "Your reservation" });
    await expect(reservation.getByRole("heading", { name: "2 portions saved for you" })).toBeVisible();
    await expect(reservation.getByText("7 Borno Way, Ebute Metta")).toBeVisible();
    await expect(reservation.getByText("Ring the bell at the blue gate.")).toBeVisible();
    expect(Date.now() - started, "reserving after sign-in takes under 30 s").toBeLessThan(30_000);

    const state = await (await page.request.get(`${MOCK}/__state`)).json();
    expect(state.posts.find((p: { id: string }) => p.id === JOLLOF).portions_left).toBe(4);

    // Cancel takes two taps and gives the portions back.
    await reservation.getByRole("button", { name: "Can't make it? Cancel" }).click();
    await reservation.getByRole("button", { name: "Yes, cancel my reservation" }).click();
    await expect(page.getByRole("button", { name: "I'm coming" })).toBeVisible();
    await expect(page.getByText("6 of 8 left").or(page.getByText(/6 (portions )?left/)).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("the map and a post work with the keyboard alone", async ({ page, consoleErrors }, info) => {
    test.skip(info.project.name !== "desktop", "keyboard journey is for desktop");
    await signIn(page, "finder@example.com", "/map");
    await expect(page.getByText("2 posts within")).toBeVisible();

    // Skip link is the first stop.
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();

    // Tab to the jollof card and open it with Enter.
    const card = jollofCard(page);
    for (let i = 0; i < 40 && !(await card.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press("Tab");
    }
    await expect(card).toBeFocused();
    await page.keyboard.press("Enter");
    const details = page.getByRole("link", { name: "See details" });
    await page.keyboard.press("Tab");
    await expect(details).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/p/${JOLLOF}$`));

    const reserve = page.getByRole("button", { name: "I'm coming" });
    for (let i = 0; i < 40 && !(await reserve.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press("Tab");
    }
    await expect(reserve).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "1 portion saved for you" })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("an example post can't be reserved or navigated to", async ({ page, consoleErrors }) => {
    const EXAMPLE = "9a000000-0000-4000-8000-0000000000de";
    await signIn(page, "finder@example.com", `/p/${EXAMPLE}`);
    await expect(page.getByRole("heading", { level: 1, name: "Rice and stew from a naming ceremony" })).toBeVisible();
    await expect(page.getByText("Example", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "This is an example post" })).toBeVisible();
    await expect(page.getByRole("button", { name: "I'm coming" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Directions/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Find real food nearby" })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
