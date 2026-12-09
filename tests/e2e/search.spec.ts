import { test, expect } from "./fixtures";

test("area search goes through our server and lists places", async ({ page, consoleErrors }) => {
  await page.goto("/map");
  const box = page.getByRole("combobox", { name: "Search an area or address" });
  await box.click();
  await box.fill("Yaba");
  const option = page.getByRole("option", { name: /Yaba Market/ });
  await expect(option).toBeVisible();
  await option.click();
  await expect(box).toHaveValue("Yaba Market");
  expect(consoleErrors).toEqual([]);
});

test("when live suggestions are down, Enter still searches", async ({ page, consoleErrors }) => {
  await page.goto("/map");
  const box = page.getByRole("combobox", { name: "Search an area or address" });
  await box.click();
  await box.fill("outage close");
  await expect(page.getByText(/Live suggestions are down/)).toBeVisible();
  await box.press("Enter");
  const option = page.getByRole("option", { name: /Outage Close/ });
  await expect(option).toBeVisible();
  await option.click();
  await expect(box).toHaveValue("Outage Close");
  // The 503 from /api/geocode while typing is expected here.
  expect(consoleErrors.filter((e) => !e.includes("503"))).toEqual([]);
});
