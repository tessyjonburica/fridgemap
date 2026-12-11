import { test, expect, signIn } from "./fixtures";

const LINKS = [
  { name: /on X/, href: "https://x.com/tessy_dev" },
  { name: /on GitHub/, href: "https://github.com/tessyjonburica" },
];

test("footer has small X and GitHub links that open in a new tab", async ({ page }) => {
  await page.goto("/");
  for (const { name, href } of LINKS) {
    const link = page.locator("footer").getByRole("link", { name });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
  }
  if (process.env.SOCIAL_SHOTS) {
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.locator("footer").screenshot({ path: `${process.env.SOCIAL_SHOTS}/footer-${test.info().project.name}.png` });
  }
});

test("account menu ends with quiet X and GitHub links", async ({ page }) => {
  await signIn(page, "social@example.com", "/");
  await page.getByRole("button", { name: "Your account" }).first().click();
  for (const { name, href } of LINKS) {
    const link = page.getByRole("menuitem", { name });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
  }
  if (process.env.SOCIAL_SHOTS) {
    await page.getByRole("menu").screenshot({ path: `${process.env.SOCIAL_SHOTS}/menu-${test.info().project.name}.png` });
  }
});
