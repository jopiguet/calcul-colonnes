import { expect, test } from "@playwright/test";
import type { VocabBookInfo } from "../../shared/types.ts";
import { newPlayer, openActivity, userByName } from "./helpers";

// A written answer that is the word's other side (its sound for its meaning, its meaning in another
// language): a warning, not a mistake; nothing recorded, the card answered again.
test("the sound or another language typed: a warning, the card stays open", async ({ page }) => {
  const name = await newPlayer(page, "Autrecote");
  const user = await userByName(page.request, name);
  const books = (await (await page.request.get("/api/vocab/books")).json()) as VocabBookInfo[];
  const book = books.find((b) => b.slug === "course-inuktitut")!;
  const data = (await (await page.request.get(`/api/vocab/lessons/${book.lessons[0]!.id}/words?userId=${user.id}&lang=fr`)).json()) as {
    sections: { words: { id: number; term: string; reading: string; meaning: string }[] }[];
  };
  const word = data.sections.flatMap((s) => s.words).find((w) => w.reading && w.reading !== w.meaning)!;
  const post = async (given: string, lang = "fr") =>
    (await (await page.request.post("/api/vocab/answers", { data: { userId: user.id, entryId: word.id, direction: "recognise", mode: "written", given, lang } })).json()) as {
      verdict: string; other?: string; expected: string;
    };
  const sound = await post(word.reading);
  expect(sound.verdict).toBe("other");
  expect(sound.other).toBe("sound");
  expect(sound.expected).toBe("");
  // The English meaning, for a French question.
  const english = (await (await page.request.get(`/api/vocab/lessons/${book.lessons[0]!.id}/words?userId=${user.id}&lang=en`)).json()) as typeof data;
  const en = english.sections.flatMap((s) => s.words).find((w) => w.id === word.id)!.meaning;
  if (en !== word.meaning) expect((await post(en)).other).toBe("language");
  // Nothing recorded: the word is still new.
  const stats = (await (await page.request.get(`/api/vocab/lessons/${book.lessons[0]!.id}/words?userId=${user.id}&lang=fr`)).json()) as { sections: { words: { id: number; box?: number; status?: string }[] }[] };
  const after = stats.sections.flatMap((s) => s.words).find((w) => w.id === word.id)!;
  expect(after.status ?? "new").toBe("new");
  // A wrong answer is still wrong.
  expect((await post("xyzzy")).verdict).toBe("wrong");

  // In the card: the warning, the field still open with what was typed, then the right answer.
  await openActivity(page, "lessons-inuktitut");
  await page.locator(".lessons-practise").click();
  await page.locator(".vocab-how .segment").nth(2).click();
  const lesson = page.locator(".vocab-lesson").first();
  if (!(await lesson.evaluate((d) => (d as HTMLDetailsElement).open))) await lesson.locator("summary").click();
  await lesson.locator(".vocab-section button").first().click();
  const all = data.sections.flatMap((s) => s.words);
  const prompt = (await page.locator(".vocab-prompt").innerText()).trim();
  const card = all.find((w) => w.term === prompt)!;
  await expect(page.locator(".vocab-ask")).toHaveText("Que veut dire ?");
  await page.locator(".vocab-input").fill(card.reading);
  await page.locator(".vocab-write button.primary").click();
  await expect(page.locator(".vocab-feedback.warn")).toContainText("C'est sa prononciation");
  await expect(page.locator(".vocab-input")).toBeEnabled();
  await expect(page.locator(".vocab-input")).toHaveValue(card.reading);
  await page.locator(".vocab-input").fill(card.meaning.split(/[,;/]/)[0]!.trim());
  await page.locator(".vocab-write button.primary").click();
  await expect(page.locator(".vocab-feedback.good")).toBeVisible();
});
