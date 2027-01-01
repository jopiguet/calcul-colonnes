import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { newPlayer, signIn } from "./helpers";
import { OWNER_EMAIL, OWNER_PASSWORD } from "./owner";
import type { Metrics } from "../../shared/types";

/** The owner's dashboard (docs/metrics.md): the first section of the management page. */
async function ownerDashboard(page: Page): Promise<void> {
  await signIn(page, OWNER_EMAIL, OWNER_PASSWORD);
  await page.locator(".manage-open").click();
  await page.locator(".settings-select").selectOption("dashboard");
  await page.locator(".settings[data-section=dashboard] .dashboard-gate").waitFor();
}

test("the owner's dashboard: the gate, the week's figures and tables, another week, the report", async ({ page }) => {
  await ownerDashboard(page);
  await expect(page).toHaveURL(/#manage\/dashboard$/);
  await expect(page.locator(".dashboard-week-title")).toHaveText(/^Semaine du \d{1,2} \S+ \d{4} au \d{1,2} \S+ \d{4}$/);
  await expect(page.locator(".dashboard-gate-title")).toHaveText("Porte 1 · ils reviennent");
  await expect(page.locator(".dashboard-gate-line strong")).toHaveCount(2);
  await expect(page.locator(".dashboard-tiles .stats-tile-label")).toHaveText([
    "Apprenants actifs",
    "Jours actifs par apprenant",
    "Rétention à 8 semaines",
    "Progrès vus par un parent",
  ]);
  await expect(page.locator(".dashboard-table caption").first()).toHaveText("Ce qui est appris");
  await expect(page.locator(".dashboard-table caption").nth(1)).toHaveText("Utilisation");
  await expect(page.locator(".dashboard-table").first().locator("tbody th")).toHaveText(["Gain de justesse", "Mémoire à une semaine", "Mots acquis", "Niveaux réussis"]);

  // The figures are the server's: the page shows what the API answers.
  const tz = await page.evaluate(() => -new Date().getTimezoneOffset());
  const m = (await (await page.request.get(`/api/admin/metrics?tz=${tz}`)).json()) as Metrics;
  await expect(page.locator(".dashboard-tiles .stats-tile-value").first()).toHaveText(String(m.use.activeLearners));
  await expect(page.locator(".dashboard-table").nth(1).locator("tbody tr").first().locator("td").last()).toHaveText(`${m.use.activeFamilies} sur ${m.use.families}`);

  // Another week, from the list; the report follows it.
  const weeks = page.locator(".dashboard-week option");
  expect(await weeks.count()).toBeGreaterThan(0);
  const last = await weeks.last().getAttribute("value");
  await page.locator(".dashboard-week").selectOption(last!);
  const [y, mo, d] = last!.split("-").map(Number);
  await expect(page.locator(".dashboard-week-title")).toHaveText(new RegExp(`^Semaine du ${d} \\S+ ${y} au `));
  expect(mo).toBeGreaterThan(0);
  await expect(page.locator(".dashboard-report")).toHaveAttribute("href", new RegExp(`/api/admin/metrics/report\\?tz=-?\\d+&week=${last}&lang=fr$`));
  const download = page.waitForEvent("download");
  await page.locator(".dashboard-report").click();
  const file = await (await download).path();
  expect((await readFile(file, "utf8")).split("\n")[0]).toMatch(new RegExp(`^# Luma · Semaine du ${last} au \\d{4}-\\d{2}-\\d{2}$`));
});

test("only the owner has a dashboard; a progress page opened is counted, once", async ({ page, browser }) => {
  const other = await browser.newContext();
  const member = await other.newPage();
  const name = await newPlayer(member, "Counted");
  await expect(member.locator(".manage-open")).toHaveCount(0);
  await member.locator(".icon-chip").first().click();
  await expect(member.locator(".settings-select option[value=dashboard]")).toHaveCount(0);
  expect((await member.request.get("/api/admin/metrics")).status()).toBe(403);

  // The member opens the player's progress page twice: one view for the dashboard.
  const users = (await (await member.request.get("/api/users")).json()) as { id: number; name: string }[];
  const id = users.find((u) => u.name === name)!.id;
  expect((await member.request.post("/api/events", { data: { kind: "progress_view", userId: id } })).status()).toBe(204);
  expect((await member.request.post("/api/events", { data: { kind: "progress_view", userId: id } })).status()).toBe(204);
  expect((await member.request.post("/api/events", { data: { kind: "page_view", userId: id } })).status()).toBe(400);

  await ownerDashboard(page);
  expect((await page.request.post("/api/events", { data: { kind: "progress_view", userId: id } })).status()).toBe(404);
  await other.close();
});
