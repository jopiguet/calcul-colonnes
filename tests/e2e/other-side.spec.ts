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
  // The words whose sound is not also a fair answer for their meaning (ᐃᓄᐃᑦ, "inuit", is right
  // either way): asked through the API, which records nothing for them.
  const warned = new Set<number>();
  for (const w of all.filter((x) => x.reading)) {
    const r = (await (await page.request.post("/api/vocab/answers", { data: { userId: user.id, entryId: w.id, direction: "recognise", mode: "written", given: w.reading, lang: "fr" } })).json()) as { verdict: string };
    if (r.verdict === "other") warned.add(w.id);
  }
  // The cards come in the scheduler's order: answer past any without a sound of its own (a word
  // whose reading is empty or is its meaning), or that asks something else, until one does.
  let card: (typeof all)[number] | undefined;
  for (let i = 0; i < 12 && !card; i++) {
    await page.locator(".vocab-card").waitFor();
    const prompt = (await page.locator(".vocab-prompt").innerText()).trim();
    const ask = (await page.locator(".vocab-ask").innerText()).trim();
    const candidates = all.filter((w) => w.term === prompt);
    const fits = candidates.length === 1 && warned.has(candidates[0]!.id) && ask === "Que veut dire ?";
    if (fits && (await page.locator(".vocab-input").count()) > 0) {
      card = candidates[0];
      break;
    }
    if (await page.locator(".vocab-input").count()) {
      await page.locator(".vocab-input").fill("xyzzy");
      await page.locator(".vocab-write button.primary").click();
    } else await page.locator(".choice").first().click();
    await page.getByRole("button", { name: /^(Continuer|Terminer)$/ }).click();
  }
  expect(card, "a card asking the meaning of a word with a sound").toBeDefined();
  if (!card) return;
  await page.locator(".vocab-input").fill(card.reading);
  await page.locator(".vocab-write button.primary").click();
  await expect(page.locator(".vocab-feedback.warn")).toContainText("C'est sa prononciation");
  await expect(page.locator(".vocab-input")).toBeEnabled();
  await expect(page.locator(".vocab-input")).toHaveValue(card.reading);
  await page.locator(".vocab-input").fill(card.meaning.split(/[,;/]/)[0]!.trim());
  await page.locator(".vocab-write button.primary").click();
  await expect(page.locator(".vocab-feedback.good")).toBeVisible();
});
