/**
 * The formula book (docs/formulas.md), built by npm run formulas:build into content/formulas/: imported at start
 * whenever it changes (its hash in app_settings), shared with every account.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Database } from "./db/index.ts";
import { parseVocabFile } from "../shared/vocab/format.ts";
import { VocabStore } from "./vocab.ts";

/** content/formulas beside the sources, or beside the bundle (dist-server/content/formulas, copied by build:server). */
export const FORMULAS_CONTENT = (() => {
  const candidates = [new URL("../content/formulas", import.meta.url), new URL("./content/formulas", import.meta.url)].map((u) => fileURLToPath(u));
  return candidates.find((dir) => existsSync(join(dir, "physics.json"))) ?? candidates[0]!;
})();

export const FORMULA_BOOKS = ["physics.json"];

export async function importFormulaBooks(db: Database, dir = FORMULAS_CONTENT): Promise<string[]> {
  const store = new VocabStore(db);
  const done: string[] = [];
  for (const name of FORMULA_BOOKS) {
    const path = join(dir, name);
    if (!existsSync(path)) continue;
    const file = parseVocabFile(JSON.parse(readFileSync(path, "utf8")));
    const hash = createHash("sha256").update(JSON.stringify(file)).digest("hex");
    const key = `formula-book:${file.book.id}`;
    const known = (await db.query("SELECT value FROM app_settings WHERE key = $1", [key]))[0]?.value;
    if (known === hash) continue;
    await store.import(file, { replace: true });
    const id = (await db.query("SELECT id FROM vocab_books WHERE slug = $1", [file.book.id]))[0]?.id;
    if (id !== undefined) await store.setVisibility(Number(id), "shared");
    await db.query("DELETE FROM app_settings WHERE key = $1", [key]);
    await db.query("INSERT INTO app_settings (key, value) VALUES ($1, $2)", [key, hash]);
    done.push(file.book.id);
  }
  return done;
}
