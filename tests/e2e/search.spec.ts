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
