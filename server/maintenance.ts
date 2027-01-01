import { OWNER_RULES } from "../shared/access.ts";
import { importNoteBooks } from "./notes.ts";
import { importFormulaBooks } from "./formulas.ts";
import { existsSync, readFileSync } from "node:fs";
import { AuthStore } from "./auth/store.ts";
import type { Database } from "./db/index.ts";
import { migrate } from "./db/migrate.ts";
import { Repository } from "./repository.ts";
import { log } from "./runtime.ts";
import { bookIdOf, importVocabFile } from "./vocab-import.ts";
import { VocabStore } from "./vocab.ts";
import { BankStore } from "./quiz-bank.ts";
import { importBankFile } from "./quiz-import.ts";
import { ExerciseStore } from "./exercises.ts";
import { importCourseVocab } from "./lessons.ts";
import { MetricsStore } from "./metrics.ts";

/**
 * Everything the database needs before a server version may serve it:
 * migrations, answers and mistakes rebuilt for older tests, vocabulary books
 * from VOCAB_FILE not yet imported, the question bank from QUIZ_BANK_FILE when
 * the server has none, workbooks from EXERCISE_BOOKS not yet imported, the
 * language courses' vocabulary books when they changed, expired sessions removed,
 * the dashboard's old events and snapshots removed and today's snapshot taken.
 *
 * Locally it runs at every start (as before). On Cloud Run it runs once per
 * release as a job (`node dist-server/index.js maintenance`), so instances
 * start fast and two instances never migrate at the same time.
 */
export async function maintain(db: Database): Promise<void> {
  const applied = await migrate(db);
  if (applied.length > 0) log.info(`migrations applied: ${applied.join(", ")}`);

  // QUIZ_BANK_FILE: one or more files, comma-separated, imported when the server
  // has no bank yet; later changes: npm run quiz:import.
  const bank = new BankStore(db);
  const bankFiles = (process.env.QUIZ_BANK_FILE ?? "").split(",").map((f) => f.trim()).filter((f) => f !== "");
  if (bankFiles.length > 0 && (await bank.revision()) === 0) {
    for (const bankFile of bankFiles) {
      if (existsSync(bankFile)) {
        const report = await importBankFile(db, bankFile);
        log.info(`question bank imported from ${bankFile}: ${report.questions} questions, revision ${report.revision}`);
      } else log.warn(`question bank: QUIZ_BANK_FILE ${bankFile} not found`);
    }
  }
  // Tests rebuilt below may draw from the bank.
  await bank.refresh();

  const repository = new Repository(db);
  const rebuilt = await repository.backfillQuizAnswers();
  if (rebuilt > 0) log.info(`answers rebuilt from their seed for ${rebuilt} earlier test(s)`);
  const labelled = await repository.backfillMistakes();
  if (labelled > 0) log.info(`mistakes labelled for ${labelled} earlier test(s)`);

  // VOCAB_FILE: one or more files, comma-separated. Each book not yet on the
  // server is imported once; later changes: npm run vocab:import.
  const vocabFiles = (process.env.VOCAB_FILE ?? "").split(",").map((f) => f.trim()).filter(Boolean);
  if (vocabFiles.length > 0) {
    const present = new Set((await new VocabStore(db).books()).map((b) => b.slug));
    for (const file of vocabFiles) {
      if (!existsSync(file)) {
        log.warn(`vocabulary: VOCAB_FILE ${file} not found`);
        continue;
      }
      if (present.has(bookIdOf(file))) continue;
      const report = await importVocabFile(db, file);
      log.info(`vocabulary imported from ${file}: book "${report.book}", ${report.lessons} lessons, ${report.entries} entries`);
    }
  }

  // EXERCISE_BOOKS: folders made by tools/exercises-extract.py or npm run exercises:epub, comma-separated.
  // Each book not yet on the server is imported once; later: npm run exercises:import.
  const exerciseDirs = (process.env.EXERCISE_BOOKS ?? "").split(",").map((f) => f.trim()).filter(Boolean);
  if (exerciseDirs.length > 0) {
    const exercises = new ExerciseStore(db);
    const present = new Set((await exercises.books(OWNER_RULES, 0)).map((b) => b.id));
    for (const dir of exerciseDirs) {
      if (!existsSync(`${dir}/book.json`)) {
        log.warn(`exercises: EXERCISE_BOOKS ${dir} has no book.json`);
        continue;
      }
      const id = (JSON.parse(readFileSync(`${dir}/book.json`, "utf8")) as { book?: { id?: string } }).book?.id ?? "";
      if (present.has(id)) continue;
      const report = await exercises.importFolder(dir);
      log.info(`exercises imported from ${dir}: book "${report.book}", ${report.exercises} exercises`);
    }
  }

  // The language courses' vocabulary books (content/courses), imported again whenever they change; every account sees them.
  const vocabStore = new VocabStore(db);
  const courseBooks = await importCourseVocab(
    db,
    (file) => vocabStore.import(file, { replace: true }),
    async (slug) => {
      const id = (await db.query("SELECT id FROM vocab_books WHERE slug = $1", [slug]))[0]?.id;
      if (id !== undefined) await vocabStore.setVisibility(Number(id), "shared");
    },
  );
  if (courseBooks.length > 0) log.info(`course vocabulary imported: ${courseBooks.join(", ")}`);

  // The note books (content/notes, docs/notes.md): the same, with their staves and sounds.
  const noteBooks = await importNoteBooks(db);
  if (noteBooks.length > 0) log.info(`note books imported: ${noteBooks.join(", ")}`);

  // The formula book (content/formulas, docs/formulas.md): constants and equations.
  const formulaBooks = await importFormulaBooks(db);
  if (formulaBooks.length > 0) log.info(`formula books imported: ${formulaBooks.join(", ")}`);

  await new AuthStore(db).deleteExpired();
  // The dashboard's events and snapshots after 13 months; today's snapshot (docs/metrics.md).
  const metrics = new MetricsStore(db);
  await metrics.purge();
  await metrics.snapshotIfDue();
}
