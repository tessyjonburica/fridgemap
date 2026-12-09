import { test, expect, signIn, MOCK } from "./fixtures";

test.describe("Giver: share food", () => {
  test("signed-out visitors are sent to sign in first", async ({ page, consoleErrors }) => {
    await page.goto("/share");
    await expect(page).toHaveURL(/\/signin\?next=%2Fshare/);
    await expect(page.getByRole("heading", { name: "Sign in to share food" })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("post food in three steps, then mark it all gone", async ({ page, consoleErrors }) => {
    await signIn(page, "giver@example.com", "/share");
    const started = Date.now();

    // Step 1: food
    await page.getByRole("group", { name: "Food types" }).getByRole("button", { name: /Rice/ }).click();
    await page.getByLabel("Give it a name").fill("Fried rice and plantain");
    await page.getByRole("button", { name: "One more portion" }).click();
    await page.getByRole("button", { name: "Next" }).click();

    // Step 2: time
    await page.getByRole("radiogroup", { name: "Pickup window" }).getByRole("radio", { name: "3 hours" }).click();
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Next" }).click();

    // Step 3: place (area name comes from the reverse lookup of the pin)
    await page.getByRole("button", { name: "Use my location" }).click();
    await expect(page.getByLabel("Area name")).toHaveValue("Yaba");
    await page.getByRole("radio", { name: /Only people who reserve/ }).click();
    await page.getByLabel("Pickup instructions").fill("Blue gate, ring the bell.");
    await page.getByRole("button", { name: "Post it" }).click();

    await expect(page.getByRole("heading", { name: "Your food is live. Thank you!" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Fried rice and plantain" })).toBeVisible();
    expect(Date.now() - started, "posting takes under 30 s").toBeLessThan(30_000);

    const state = await (await page.request.get(`${MOCK}/__state`)).json();
    const created = state.posts.find((p: { title: string }) => p.title === "Fried rice and plantain");
    expect(created).toMatchObject({ location_mode: "approximate", status: "active", tags: ["rice"] });

    // Share buttons are there for WhatsApp and X.
    await expect(page.getByRole("link", { name: /WhatsApp/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Post on X" }).first()).toBeVisible();

    // The giver's own panel: All gone with a confirm.
    const panel = page.getByRole("region", { name: "Your post" });
    await panel.getByRole("button", { name: "All gone", exact: true }).click();
    await panel.getByRole("button", { name: "Yes, all gone" }).click();
    await expect(page.getByRole("heading", { name: "All gone, thank you!" })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
