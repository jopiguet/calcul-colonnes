import { expect, test } from "@playwright/test";
import { signUp, uniqueName } from "./helpers";

test("a new player chooses what to learn: only those groups on the home page, once", async ({ page }) => {
  await signUp(page);
  await page.fill(".new-player input", uniqueName("Bienvenue"));
  await page.keyboard.press("Enter");
  await expect(page.locator(".welcome h1")).toContainText("Bienvenue");
  const start = page.locator(".welcome-start");
  await expect(start).toBeDisabled();
  await page.locator(".welcome-choice[data-interest='languages']").click();
  await page.locator(".welcome-choice[data-interest='computing']").click();
  await expect(page.locator(".welcome-choice[data-interest='computing']")).toHaveAttribute("aria-pressed", "true");
  await start.click();
  await expect(page.locator(".home")).toBeVisible();
  await expect(page.locator("[data-activity='linux']")).toHaveCount(1);
  await expect(page.locator("[data-activity='columns']")).toHaveCount(0);
  await expect(page.locator("[data-activity='chemistry']")).toHaveCount(0);
  // Not shown again.
  await page.reload();
  await expect(page.locator(".home")).toBeVisible();
  await expect(page.locator(".welcome")).toHaveCount(0);
});

test("show everything: the whole home page, and no welcome again", async ({ page }) => {
  await signUp(page);
  await page.fill(".new-player input", uniqueName("Toutvoir"));
  await page.keyboard.press("Enter");
  await page.locator(".welcome-all").click();
  await expect(page.locator("[data-activity='columns']")).toHaveCount(1);
  await expect(page.locator("[data-activity='linux']")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".home")).toBeVisible();
});
