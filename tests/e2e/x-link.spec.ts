import { test, expect, signIn } from "./fixtures";

const X_URL = "https://x.com/tessy_dev";

test("footer has a small X link that opens in a new tab", async ({ page }) => {
  await page.goto("/");
  const link = page.locator("footer").getByRole("link", { name: /on X/ });
  await expect(link).toHaveAttribute("href", X_URL);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  if (process.env.X_SHOTS) {
    await link.scrollIntoViewIfNeeded();
    await page.locator("footer").screenshot({ path: `${process.env.X_SHOTS}/footer-${test.info().project.name}.png` });
  }
});

test("account menu ends with a quiet X link", async ({ page }) => {
  await signIn(page, "x-link@example.com", "/");
  await page.getByRole("button", { name: "Your account" }).first().click();
  const link = page.getByRole("menuitem", { name: /on X/ });
  await expect(link).toHaveAttribute("href", X_URL);
  await expect(link).toHaveAttribute("target", "_blank");
  if (process.env.X_SHOTS) {
    await page.getByRole("menu").screenshot({ path: `${process.env.X_SHOTS}/menu-${test.info().project.name}.png` });
  }
});
