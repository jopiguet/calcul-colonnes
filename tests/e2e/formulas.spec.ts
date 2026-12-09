import { expect, test, type Page } from "@playwright/test";
import type { VocabBookInfo, VocabCard } from "../../shared/types.ts";
import { goHome, newPlayer, openActivity, userByName } from "./helpers";

// The formula book (content/formulas, docs/formulas.md), imported by the server at start, shared with every account.
async function formulaBook(page: Page): Promise<VocabBookInfo> {
  const books = (await (await page.request.get("/api/vocab/books")).json()) as VocabBookInfo[];
  return books.find((b) => b.slug === "physics-formulas")!;
}

test("formulas: a card in Sciences, for every account", async ({ page }) => {
  await newPlayer(page, "Formules");
  await goHome(page);
  const card = page.locator(".activity-group [data-activity='vocab-physics-formulas']");
  await expect(card).toContainText("Physique : constantes et équations");
  await expect(card).toContainText("199 formules à découvrir");
  await expect(card.locator("xpath=ancestor::div[contains(@class,'activity-group')]").locator(".activity-group-title")).toHaveText("Sciences");
  const book = await formulaBook(page);
  expect(book.visibility).toBe("shared");
  expect(book.kind).toBe("formulas");
});

test("formulas: a constant shown drawn, its name asked in French", async ({ page }) => {
  await newPlayer(page, "Constante");
  await openActivity(page, "vocab-physics-formulas");
  const lesson = page.locator(".vocab-lesson").first();
  if (!(await lesson.evaluate((d) => (d as HTMLDetailsElement).open))) await lesson.locator("summary").click();
  await lesson.locator(".vocab-section button").first().click();
  await page.locator(".vocab-card").waitFor();
  await expect(page.locator(".vocab-ask")).toHaveText("Qu'est-ce que c'est ?");
  await expect(page.locator(".vocab-prompt.vocab-formula .katex")).toHaveCount(1);
  const options = await page.locator(".choice-text").allTextContents();
  expect(options.length).toBe(4);
  expect(options.some((o) => /lumière|gravitationnelle|Planck|charge|Boltzmann|Avogadro|vide|structure/.test(o))).toBe(true);
  await page.locator(".choice").first().click();
  await expect(page.locator(".vocab-feedback")).not.toBeEmpty();
});

test("formulas: values to three digits, equations in any form, LaTeX or keyboard", async ({ page }) => {
  const name = await newPlayer(page, "Equations");
  const user = await userByName(page.request, name);
  const book = await formulaBook(page);
  const session = async (lesson: number): Promise<VocabCard[]> =>
    (await (await page.request.get(`/api/vocab/session?userId=${user.id}&kind=lesson&id=${book.lessons[lesson]!.id}&size=60&mode=written&lang=fr`)).json()) as VocabCard[];
  const constants = await session(0);
  const words: { id: number; term: string }[] = [];
  for (const lesson of book.lessons.slice(0, 2)) {
    const data = (await (await page.request.get(`/api/vocab/lessons/${lesson.id}/words?userId=${user.id}&lang=fr`)).json()) as { sections: { words: { id: number; term: string }[] }[] };
    words.push(...data.sections.flatMap((x) => x.words));
  }
  const entry = (start: string): number => words.find((w) => w.term.startsWith(start))!.id;
  const answer = async (entryId: number, given: string, direction: "recall" | "recognise" = "recall"): Promise<{ correct: boolean; expected: string }> =>
    (await (await page.request.post("/api/vocab/answers", { data: { userId: user.id, entryId, direction, mode: "written", given, lang: "fr" } })).json()) as { correct: boolean; expected: string };
  // A constant's first card: its value shown, its name asked.
  expect(constants.every((c) => c.formula === "constant" && c.direction === "recognise" && c.promptLang === "zxx")).toBe(true);
  const g = entry("G = ");
  expect((await answer(g, "6.67e-11")).correct).toBe(true);
  expect((await answer(g, "6,67·10⁻¹¹")).correct).toBe(true);
  expect((await answer(g, "6.674\\times10^{-11}")).correct).toBe(true);
  expect((await answer(g, "6.7e-11")).correct).toBe(false);
  expect((await answer(g, "6.68e-11")).correct).toBe(false);
  expect((await answer(g, "constante gravitationnelle", "recognise")).correct).toBe(true);
  const newton = entry("F = m a");
  expect((await answer(newton, "F=ma")).correct).toBe(true);
  expect((await answer(newton, "a = F/m")).correct).toBe(true);
  expect((await answer(newton, "F = m\\cdot a")).correct).toBe(true);
  expect((await answer(newton, "F = m/a")).correct).toBe(false);
  expect((await answer(newton, "deuxième loi de Newton", "recognise")).correct).toBe(true);
  const kinetic = entry("E_k = \\frac");
  expect((await answer(kinetic, "E_k = 1/2 m v^2")).correct).toBe(true);
  expect((await answer(kinetic, "E_k = \\frac{1}{2}mv^{2}")).correct).toBe(true);
  expect((await answer(kinetic, "E_k = m v^2")).correct).toBe(false);
});
