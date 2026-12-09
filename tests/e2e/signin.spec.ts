import { test, expect } from "./fixtures";

test.describe("Sign in with the code from the email", () => {
  test("a wrong code explains itself, the right one signs you in", async ({ page, consoleErrors }) => {
    await page.goto("/signin?next=%2Fshare");
    await page.getByLabel("Your email").fill("code@example.com");
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

    const code = page.getByLabel(/Type the 6-digit code/);
    await code.fill("000000");
    await expect(page.getByText(/That code didn.t work/)).toBeVisible();
    await expect(code).toHaveValue("");

    // Pasted codes often carry a space; it submits by itself once all 6 digits are in.
    await code.fill("123 456");
    await page.waitForURL((url) => url.pathname === "/share");
    await expect(page.getByLabel("Give it a name")).toBeVisible();
    expect(consoleErrors.filter((e) => !e.includes("403"))).toEqual([]);
  });
});
