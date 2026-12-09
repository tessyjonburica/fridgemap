import axe from "axe-core";
import { test, expect, signIn } from "./fixtures";

const PUBLIC = [
  "/",
  "/map",
  "/p/9a000000-0000-4000-8000-000000000001",
  "/s/5a000000-0000-4000-8000-000000000001",
  "/signin",
  "/safety",
  "/about",
  "/privacy",
  "/terms",
];
const SIGNED_IN = ["/share", "/me", "/suggest-spot"];
declare global {
  interface Window {
    axe: typeof axe;
  }
}

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function scan(page: import("@playwright/test").Page) {
  await page.waitForLoadState("networkidle");
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(
    (tags) => window.axe.run(document, { runOnly: { type: "tag", values: tags } }).then((r) => r.violations),
    TAGS,
  );
  return violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

test.describe("Accessibility (axe, WCAG 2.1 AA)", () => {
  for (const path of PUBLIC) {
    test(`no violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      expect(await scan(page)).toEqual([]);
    });
  }
  for (const path of SIGNED_IN) {
    test(`no violations on ${path} (signed in)`, async ({ page }) => {
      await signIn(page, "finder@example.com", path);
      expect(await scan(page)).toEqual([]);
    });
  }
});
