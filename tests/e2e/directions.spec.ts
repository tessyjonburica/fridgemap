import { test, expect, signIn, MOCK } from "./fixtures";

const JOLLOF = "9a000000-0000-4000-8000-000000000001";

async function reserveJollof(page: import("@playwright/test").Page) {
  await signIn(page, "finder@example.com", `/p/${JOLLOF}`);
  await page.getByRole("button", { name: "I'm coming" }).click();
  await expect(page.getByRole("heading", { name: "1 portion saved for you" })).toBeVisible();
}

test.describe("Directions after reserving", () => {
  test("shows the route on our map with a travel time, and back closes it", async ({ page, consoleErrors }) => {
    // Somewhere about 1.3 km from the jollof pickup.
    await page.context().setGeolocation({ latitude: 6.5150, longitude: 3.3770 });
    await reserveJollof(page);

    await page.getByRole("button", { name: "Show me the way" }).click();
    const dialog = page.getByRole("dialog", { name: "Directions to the pickup" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("7 Borno Way, Ebute Metta")).toBeVisible();
    await expect(dialog.getByText("Walking")).toBeVisible();
    await expect(dialog.getByText(/^\d+ min$/).first()).toBeVisible();
    await expect(dialog.getByRole("img", { name: "Your location" })).toBeVisible();
    await expect(dialog.getByRole("img", { name: "Pickup spot" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Open in Google Maps" })).toHaveAttribute("href", /google\.com\/maps\/dir/);

    // Switch to driving: a new route and a shorter time.
    const walkMins = Number((await dialog.locator("section .text-3xl").innerText()).match(/\d+/)![0]);
    await dialog.getByRole("radio", { name: "Drive" }).click();
    await expect(dialog.getByText(/Driving, without traffic/)).toBeVisible();
    await expect
      .poll(async () => Number((await dialog.locator("section .text-3xl").innerText()).match(/\d+/)![0]))
      .toBeLessThan(walkMins);

    // The phone's back button closes it and stays on the post.
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp(`/p/${JOLLOF}$`));
    await expect(page.getByRole("heading", { name: "1 portion saved for you" })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("when every routing service is down it still points the way", async ({ page, consoleErrors }) => {
    await page.request.post(`${MOCK}/__routing-down`, { data: { down: true } });
    await page.context().setGeolocation({ latitude: 6.4985, longitude: 3.3755 });
    await reserveJollof(page);

    await page.getByRole("button", { name: "Show me the way" }).click();
    const dialog = page.getByRole("dialog", { name: "Directions to the pickup" });
    await expect(dialog.getByText(/Street-by-street routes are unavailable right now/)).toBeVisible();
    await expect(dialog.getByText(/^About \d+ min$/)).toBeVisible();

    // Escape closes it too.
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    // The failed route lookup is a 503 from our own API, which the browser logs.
    expect(consoleErrors.filter((e) => !e.includes("503"))).toEqual([]);
  });
});
