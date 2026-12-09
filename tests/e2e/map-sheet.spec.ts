import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

// The "Food near you" bottom sheet on phones: drag, flick, tap the handle, scroll.
// Real touch events (CDP), because that's what Android Chrome sends.

test.skip(({ isMobile }) => !isMobile, "bottom sheet is phone-only");

const sheet = (page: Page) => page.locator("[data-sheet]");

async function sheetTop(page: Page) {
  return (await sheet(page).boundingBox())!.y;
}

/** Waits for the spring to settle and returns the snap it landed on. */
async function settled(page: Page) {
  let last = -1;
  for (let i = 0; i < 40; i++) {
    const y = await sheetTop(page);
    if (Math.abs(y - last) < 0.5) break;
    last = y;
    await page.waitForTimeout(60);
  }
  return sheet(page).getAttribute("data-snap");
}

async function swipe(page: Page, x: number, fromY: number, toY: number, { steps = 12, ms = 240 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const point = (y: number) => [{ x, y, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(fromY) });
  for (let i = 1; i <= steps; i++) {
    await page.waitForTimeout(ms / steps);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: point(fromY + ((toY - fromY) * i) / steps) });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

test("drag, flick and tap the sheet between peek, half and full", async ({ page, consoleErrors }) => {
  await page.goto("/map");
  await expect(page.getByText(/posts? within/)).toBeVisible();
  expect(await settled(page)).toBe("half");
  const vh = page.viewportSize()!.height;

  // A slow drag up from the list (not just the handle) and let go near the top: full.
  let top = await sheetTop(page);
  await swipe(page, 200, top + 260, 140, { steps: 20, ms: 800 });
  expect(await settled(page)).toBe("full");
  expect(await sheetTop(page)).toBeLessThan(vh * 0.1);

  // Fully open, the list scrolls instead of the sheet moving.
  const list = page.locator("[data-sheet-scroll]");
  await list.evaluate((el) => {
    // Make sure there's something to scroll even with few demo posts.
    const pad = document.createElement("div");
    pad.style.height = "1500px";
    el.appendChild(pad);
  });
  await swipe(page, 200, vh - 150, vh - 450);
  expect(await settled(page)).toBe("full");
  expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);

  // Scroll back to the top, then a pull down from the list's top moves the sheet down.
  await page.waitForTimeout(1200); // let the fling finish
  await list.evaluate((el) => (el.scrollTop = 0));
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0);
  top = await sheetTop(page);
  await swipe(page, 200, top + 320, top + 320 + vh * 0.42, { steps: 20, ms: 700 });
  expect(await settled(page)).toBe("half");

  // A quick flick down goes one step: peek.
  top = await sheetTop(page);
  await swipe(page, 200, top + 30, top + 130, { steps: 3, ms: 30 });
  expect(await settled(page)).toBe("peek");

  // Tapping the handle steps up: half, then full, then back to half.
  const handle = page.getByRole("button", { name: "Show more of the list" });
  await handle.tap();
  expect(await settled(page)).toBe("half");
  await handle.tap();
  expect(await settled(page)).toBe("full");
  await page.getByRole("button", { name: "Show less of the list" }).tap();
  expect(await settled(page)).toBe("half");

  // A sideways swipe on the filter chips doesn't move the sheet.
  const chips = page.getByRole("button", { name: "Ending soon" }).first();
  const box = (await chips.boundingBox())!;
  top = await sheetTop(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + 20, y: box.y + 10, id: 1 }] });
  for (let i = 1; i <= 8; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x + 20 - i * 20, y: box.y + 10 + i * 2, id: 1 }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  expect(await settled(page)).toBe("half");
  expect(Math.abs((await sheetTop(page)) - top)).toBeLessThan(2);

  expect(consoleErrors).toEqual([]);
});
