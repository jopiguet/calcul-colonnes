import { devices, expect, test } from "@playwright/test";
import { newPlayer, openActivity } from "./helpers";

// iOS opens the keyboard only for a focus given by a tap: on a touch screen a written card's field waits for the tap.
test.describe("on a phone", () => {
  test.use({ viewport: devices["iPhone 13"].viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });

  test("a written card: the field is not focused before the tap, the tap focuses it", async ({ page }) => {
    await newPlayer(page, "Telephone");
    await openActivity(page, "lessons-inuktitut");
    await page.locator(".lessons-letters").click();
    await page.locator(".vocab-how .segment").nth(2).click();
    const lesson = page.locator(".vocab-lesson").first();
    if (!(await lesson.evaluate((d) => (d as HTMLDetailsElement).open))) await lesson.locator("summary").click();
    await lesson.locator(".vocab-section button").first().click();
    const input = page.locator(".vocab-input");
    await expect(input).toBeVisible();
    await page.waitForTimeout(200);
    expect(await input.evaluate((i) => document.activeElement === i)).toBe(false);
    await input.tap();
    await expect(input).toBeFocused();
    await page.keyboard.type("i");
    await expect(input).toHaveValue("i");
  });
});
