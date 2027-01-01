/**
 * Vocabulary: books, storage, import, sessions and answers.
 *
 * The content (books, lessons, sections, entries) is shared by every account
 * of the server. Progress is per player: one Leitner box per entry and
 * direction.
 */
import { Hono } from "hono";
import type { Database, Param, Row } from "./db/index.ts";
import type { Context } from "hono";
import type { AppEnv } from "./auth/middleware.ts";
import { canBook, builtInBook, OWNER_RULES, type AccessRules } from "../shared/access.ts";
import { rulesOf, type AccessStore } from "./access.ts";
import type { Repository, Scope } from "./repository.ts";
import { answerLangOf, COUNTS_AS_RIGHT, display, grade, normalise } from "../shared/vocab/grade.ts";
import { kanaToRomaji } from "../shared/vocab/kana.ts";
import { missingLetters } from "../shared/vocab/letters.ts";
import { infoOf, storedInfo, TRANSLATION_LANGS, type BookKind, type TranslationLang, type VocabFile } from "../shared/vocab/format.ts";
import { DIRECTIONS, entryStatus, nextState, type CardState, type Direction, type ModePreference } from "../shared/vocab/schedule.ts";
import {
  buildSession,
  directionsOf,
  localise,
  progressKey,
  sides,
  type ProgressMap,
  type SessionEntry,
  type NewOrder,
  type SessionPurpose,
} from "../shared/vocab/session.ts";
import type {
  VocabAnswer,
  VocabAnswerResult,
  VocabBookInfo,
  VocabLessonWords,
  VocabLevelWord,
  VocabProgress,
  VocabRelated,
  VocabSectionProgress,
  VocabStats,
} from "../shared/types.ts";
import { computeStats, type StatsAnswer, type StatsInput } from "../shared/vocab/stats.ts";

const n = (value: unknown): number => Number(value);

/** Entries with their book's kind and languages, for grading and sessions. */
const ENTRY_COLUMNS = `e.id, e.section_id, e.position, e.term, e.meaning, e.grp, e.feminine, e.note, e.reading,
  e.readings, e.translations, e.image, e.part, e.info, e.audio,
  CASE WHEN e.image = '' THEN 0 ELSE (SELECT COUNT(*) FROM vocab_entries x WHERE x.image = e.image) END AS image_uses,
  b.id AS entry_book, b.kind, b.term_lang, b.meaning_lang, b.ordering`;
const ENTRY_JOINS = `FROM vocab_entries e
  JOIN vocab_sections s ON s.id = e.section_id
  JOIN vocab_lessons l ON l.id = s.lesson_id
  JOIN vocab_books b ON b.id = l.book_id`;

/** A stored picture's file extension, by its type. */
const IMAGE_EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" };
/**
 * A note's name as typed, with its sharp or flat written as a sign: "C#", "C♯", "Db", "D♭", "do#", "ré♭"; also
 * spelled out in the three languages, so that "C#" meets "C sharp / D flat". The answer as typed comes first.
 */
export function musicSpellings(given: string): string[] {
  const t = given.trim();
  const m = /^([a-gA-G]|do|ré|re|mi|fa|sol|la|si)\s*(#|♯|♭|b)$/i.exec(t);
  if (!m || (m[2] === "b" && m[1]!.length > 1)) return [t];
  const sharp = m[2] === "#" || m[2] === "♯";
  return [t, `${m[1]} ${sharp ? "sharp" : "flat"}`, `${m[1]} ${sharp ? "dièse" : "bémol"}`, `${m[1]} ${sharp ? "sostenido" : "bemol"}`];
}

/** A stored recording's file extension, by its type. */
const AUDIO_EXT: Record<string, string> = { "audio/mpeg": "mp3", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/wav": "wav" };

/** A book exported: the format-3 file, and the pictures it names (docs/vocabulary.md#listing-and-exporting). */
export interface VocabExport {
  file: { format: 3; book: Record<string, unknown>; lessons: { title: string; subtitle: string; sections: { title: string; subtitle: string; entries: Record<string, unknown>[] }[] }[] };
  images: { hash: string; mime: string; path: string }[];
  /** A sound book's recordings, named sounds/<hash>.<ext>. */
  sounds: { hash: string; mime: string; path: string }[];
}

const bookKind = (value: unknown): BookKind =>
  value === "definition" || value === "characters" || value === "sounds" || value === "formulas" ? value : "translation";

/** The translations column: JSON {"fr": "…"}; anything else reads as none. */
function translationsOf(value: unknown): SessionEntry["translations"] {
  if (typeof value !== "string" || !value) return {};
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    const out: SessionEntry["translations"] = {};
    for (const lang of TRANSLATION_LANGS) if (typeof parsed[lang] === "string") out[lang] = parsed[lang] as string;
    return out;
  } catch {
    return {};
  }
}

/** Stored form of translations: keys in a fixed order, so an unchanged entry compares equal. */
const storedTranslations = (t: Partial<Record<TranslationLang, string>> | undefined): string => {
  if (!t) return "";
  const kept = TRANSLATION_LANGS.filter((lang) => t[lang]).map((lang) => [lang, t[lang]]);
  return kept.length ? JSON.stringify(Object.fromEntries(kept)) : "";
};

const isLang = (value: unknown): value is TranslationLang => TRANSLATION_LANGS.includes(value as TranslationLang);

/** Kanji (and 々) in a text: the characters a word shares with the Characters book. */
const kanjiOf = (text: string): string[] => [...new Set([...text].filter((c) => /[\u4e00-\u9fff\u3400-\u4dbf]/u.test(c)))];

function toEntry(row: Row): SessionEntry {
  return {
    id: n(row.id),
    sectionId: n(row.section_id),
    position: n(row.position),
    term: String(row.term),
    meaning: String(row.meaning),
    group: String(row.grp ?? ""),
    feminine: n(row.feminine) === 1,
    note: String(row.note ?? ""),
    reading: String(row.reading ?? ""),
    readings: String(row.readings ?? ""),
    translations: translationsOf(row.translations),
    image: String(row.image ?? ""),
    part: n(row.part ?? 0),
    imageUses: n(row.image_uses ?? 0),
    ...(row.audio ? { audio: String(row.audio) } : {}),
    ...(infoOf(row.info) ? { info: infoOf(row.info) } : {}),
    book: {
      id: n(row.entry_book),
      kind: bookKind(row.kind),
      termLang: String(row.term_lang),
      meaningLang: String(row.meaning_lang),
      alphabetical: row.ordering === "alphabetical",
    },
  };
}

/** Grading knows Spanish, Portuguese and German articles, optional French and English ones, Japanese rōmaji, Arabic, and readings for Chinese, cuneiform and hieroglyphs; other languages are graded as plain text. */
const answerLang = answerLangOf;

/** An import that would overwrite another book, or most of one: nothing was changed. */
export class ImportRefused extends Error {}

/** Share of a book's entries that may disappear in one import without `replace`. */
export const MAX_REMOVED_SHARE = 0.2;

export interface ImportReport {
  book: string;
  lessons: number;
  sections: number;
  entries: number;
  added: number;
  removed: number;
  /** Kept with their progress, their term or meaning corrected. */
  changed: number;
  /** Pictures stored by this import (those already on the server are not counted). */
  images: number;
  /** Recordings stored by this import (those already on the server are not counted). */
  sounds?: number;
}

/** An entry already in the database, with its place in the book. */
export interface StoredEntry {
  id: number;
  term: string;
  meaning: string;
  lesson: number;
  section: number;
  sectionId: number;
  position: number;
  group: string;
  feminine: number;
  note: string;
  reading: string;
  readings: string;
  translations: string;
  image: string;
  part: number;
  info: string;
  audio: string;
}

/** A picture read by the import: its SHA-256 (the entries' "image"), type and bytes in base64. */
export interface VocabImage {
  hash: string;
  mime: string;
  data: string;
}

/** An entry of the file, with its place in the book (positions of lesson, section and entry). */
export interface PlacedEntry {
  entry: { term: string; meaning: string };
  lesson: number;
  section: number;
  position: number;
}

/**
 * Which stored entry each entry of the file is, so that it keeps its id (and
 * the players' progress) when the book changes: lines added, sections
 * inserted, a meaning or a term corrected. In turn, among entries not yet
 * matched, in the book's order:
 *
 * 1. the same term and meaning, anywhere in the book;
 * 2. the same term (the meaning was corrected), anywhere in the book;
 * 3. the same meaning in the same section (the term was corrected): the
 *    stored section most of the file section's other words come from.
 *
 * The stored entries left over are the ones the file no longer has.
 */
export function matchEntries(stored: StoredEntry[], placed: PlacedEntry[]): { matches: (StoredEntry | undefined)[]; unmatched: StoredEntry[] } {
  const matches: (StoredEntry | undefined)[] = placed.map(() => undefined);
  const used = new Set<number>();
  const pass = (keyOfStored: (s: StoredEntry) => string, keyOfPlaced: (p: PlacedEntry) => string): void => {
    const free = new Map<string, StoredEntry[]>();
    for (const row of stored) {
      if (used.has(row.id)) continue;
      const key = keyOfStored(row);
      free.set(key, [...(free.get(key) ?? []), row]);
    }
    for (const [i, item] of placed.entries()) {
      if (matches[i]) continue;
      const row = free.get(keyOfPlaced(item))?.shift();
      if (row) {
        matches[i] = row;
        used.add(row.id);
      }
    }
  };
  pass((s) => `${s.term}\u0000${s.meaning}`, (p) => `${p.entry.term}\u0000${p.entry.meaning}`);
  pass((s) => s.term, (p) => p.entry.term);
  // Where each section of the file was: the stored section most of its matched words come from.
  const origin = new Map<string, number>();
  const votes = new Map<string, Map<number, number>>();
  for (const [i, item] of placed.entries()) {
    const row = matches[i];
    if (!row) continue;
    const key = `${item.lesson}:${item.section}`;
    const count = votes.get(key) ?? new Map<number, number>();
    count.set(row.sectionId, (count.get(row.sectionId) ?? 0) + 1);
    votes.set(key, count);
  }
  for (const [key, count] of votes) origin.set(key, [...count].sort((a, b) => b[1] - a[1])[0]![0]);
  pass((s) => `${s.sectionId}\u0000${s.meaning}`, (p) => `${origin.get(`${p.lesson}:${p.section}`) ?? -1}\u0000${p.entry.meaning}`);
  return { matches, unmatched: stored.filter((row) => !used.has(row.id)) };
}

/** Several forms in one field: "qamutik / qamutiik", "ニチ / ジツ". */
const forms = (text: string): string[] => text.split(/\s*[\/;,·]\s*/).map((x) => x.trim()).filter(Boolean);

/**
 * The side of an entry that a written answer is, when it is not the side asked: "sound" (its reading
 * in Latin letters, or a kanji's readings, where its meaning is asked), "language" (its meaning in
 * another of the book's languages), "meaning" (its meaning, where its readings are asked).
 */
export function otherSide(entry: SessionEntry, direction: Direction, given: string, askedLang: string): VocabAnswerResult["other"] | null {
  const matches = (candidates: string[], lang: string): boolean =>
    candidates.some((c) => c.trim() && normalise(c) !== "" && COUNTS_AS_RIGHT.has(grade(given, c, answerLangOf(lang))));
    if (direction === "recognise") {
    // A letter's meaning is its sound: nothing else to confuse it with.
    if (entry.book.kind === "characters" && !entry.readings) return null;
    const sounds = [...forms(entry.reading), ...forms(entry.readings), ...forms(kanaToRomaji(entry.readings))];
    if (matches(sounds, "en") || (entry.readings && matches(forms(entry.readings), entry.book.termLang))) return "sound";
    const others = [entry.book.meaningLang, ...TRANSLATION_LANGS].filter((l) => l !== askedLang);
    for (const l of others) {
      const m = l === entry.book.meaningLang ? entry.meaning : entry.translations[l as TranslationLang];
      if (m && matches(forms(m).concat(m), l)) return "language";
    }
    return null;
  }
  if (direction === "read") {
    const meanings = [entry.meaning, ...Object.values(entry.translations)].filter((m): m is string => typeof m === "string" && m.trim() !== "");
    return matches(meanings.flatMap((m) => [m, ...forms(m)]), "en") ? "meaning" : null;
  }
  return null;
}

export class VocabStore {
  constructor(private readonly db: Database) {}

  /** A book's letters off the keyboard, per direction and language (missingLetters); emptied by an import. */
  private letterCache = new Map<string, { at: number; letters: string[] }>();

  async isEmpty(): Promise<boolean> {
    const rows = await this.db.query("SELECT COUNT(*) AS n FROM vocab_entries");
    return n(rows[0]?.n) === 0;
  }

  /**
   * Replaces one book's content with the file's. The book is the one with the
   * file's id, created if new. Entries that did not change (same lesson and
   * section position, same term and meaning) keep their ids, and so the
   * players' progress; entries no longer in the file are removed with their
   * progress. Other books are not touched. All in one transaction.
   *
   * Refused (ImportRefused, nothing changed) unless `replace` is set, when the
   * file would overwrite another book: same id but another language (a German
   * book labelled as the Spanish one), or more than a fifth of the book's
   * entries removed while players have progress on some of them.
   */
  async import(file: VocabFile, options: { replace?: boolean; images?: VocabImage[]; sounds?: VocabImage[] } = {}): Promise<ImportReport> {
    this.letterCache.clear();
    if (!options.replace) await this.checkImport(file);
    return this.db.transaction(async (tx) => {
      const { book } = file;
      const report: ImportReport = { book: book.id, lessons: 0, sections: 0, entries: 0, added: 0, removed: 0, changed: 0, images: 0 };

      // 0. Pictures (their entries' "image" is the hash): only those not yet stored, a re-import sends none again.
      // A hash the file names that is already stored stays good without its bytes.
      const images = options.images ?? [];
      const named = [...new Set([
        ...images.map((i) => i.hash),
        ...file.lessons.flatMap((l) => l.sections.flatMap((s) => s.entries.map((e) => e.image ?? ""))).filter((h) => /^[0-9a-f]{64}$/.test(h)),
      ])];
      const known = new Set<string>();
      for (let start = 0; start < named.length; start += 200) {
        const chunk = named.slice(start, start + 200);
        const rows = await tx.query(`SELECT hash FROM vocab_images WHERE hash IN (${chunk.map((_, i) => `$${i + 1}`).join(", ")})`, chunk);
        for (const row of rows) known.add(String(row.hash));
      }
      for (const image of images) {
        if (known.has(image.hash)) continue;
        known.add(image.hash);
        await tx.query("INSERT INTO vocab_images (hash, mime, data) VALUES ($1, $2, $3) ON CONFLICT (hash) DO NOTHING", [image.hash, image.mime, image.data]);
        report.images++;
      }

      // 0b. Recordings of a sound book, the same way.
      const sounds = options.sounds ?? [];
      const namedSounds = [...new Set([
        ...sounds.map((i) => i.hash),
        ...file.lessons.flatMap((l) => l.sections.flatMap((s) => s.entries.map((e) => e.audio ?? ""))).filter((h) => /^[0-9a-f]{64}$/.test(h)),
      ])];
      const knownSounds = new Set<string>();
      for (let start = 0; start < namedSounds.length; start += 200) {
        const chunk = namedSounds.slice(start, start + 200);
        const rows = await tx.query(`SELECT hash FROM vocab_sounds WHERE hash IN (${chunk.map((_, i) => `$${i + 1}`).join(", ")})`, chunk);
        for (const row of rows) knownSounds.add(String(row.hash));
      }
      for (const sound of sounds) {
        if (knownSounds.has(sound.hash)) continue;
        knownSounds.add(sound.hash);
        await tx.query("INSERT INTO vocab_sounds (hash, mime, data) VALUES ($1, $2, $3) ON CONFLICT (hash) DO NOTHING", [sound.hash, sound.mime, sound.data]);
        report.sounds = (report.sounds ?? 0) + 1;
      }

      const found = await tx.query("SELECT id FROM vocab_books WHERE slug = $1", [book.id]);
      let bookId: number;
      if (found[0]) {
        bookId = n(found[0].id);
        await tx.query(
          "UPDATE vocab_books SET title = $1, kind = $2, term_lang = $3, meaning_lang = $4, ordering = $5, credit = $6 WHERE id = $7",
          [book.title, book.kind, book.term, book.meaning, book.order ?? "book", book.credit ?? "", bookId],
        );
      } else {
        const last = await tx.query("SELECT COALESCE(MAX(position), -1) AS p FROM vocab_books");
        const inserted = await tx.query(
          `INSERT INTO vocab_books (slug, position, title, kind, term_lang, meaning_lang, ordering, credit, visibility, from_book)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
          // A new book is protected and in no type's line of the grid (docs/access.md), except Luma's own books and
          // the characters (open licences), which follow their area.
          [
            book.id, n(last[0]?.p) + 1, book.title, book.kind, book.term, book.meaning, book.order ?? "book", book.credit ?? "",
            book.kind === "characters" ? "shared" : "private",
            builtInBook(book.id) || book.kind === "characters" ? 0 : 1,
          ],
        );
        bookId = n(inserted[0]!.id);
      }

      // 1. Lessons and sections, by their place in the book.
      const sectionIds: number[][] = [];
      for (const [l, lesson] of file.lessons.entries()) {
        const existing = await tx.query("SELECT id FROM vocab_lessons WHERE book_id = $1 AND position = $2", [bookId, l]);
        let lessonId: number;
        if (existing[0]) {
          lessonId = n(existing[0].id);
          await tx.query("UPDATE vocab_lessons SET title = $1, subtitle = $2 WHERE id = $3", [lesson.title, lesson.subtitle, lessonId]);
        } else {
          const inserted = await tx.query(
            "INSERT INTO vocab_lessons (book_id, position, title, subtitle) VALUES ($1, $2, $3, $4) RETURNING id",
            [bookId, l, lesson.title, lesson.subtitle],
          );
          lessonId = n(inserted[0]!.id);
        }
        report.lessons++;
        const ids: number[] = [];
        for (const [s, section] of lesson.sections.entries()) {
          const present = await tx.query("SELECT id FROM vocab_sections WHERE lesson_id = $1 AND position = $2", [lessonId, s]);
          if (present[0]) {
            ids.push(n(present[0].id));
            await tx.query("UPDATE vocab_sections SET title = $1, subtitle = $2 WHERE id = $3", [section.title, section.subtitle, n(present[0].id)]);
          } else {
            const inserted = await tx.query(
              "INSERT INTO vocab_sections (lesson_id, position, title, subtitle) VALUES ($1, $2, $3, $4) RETURNING id",
              [lessonId, s, section.title, section.subtitle],
            );
            ids.push(n(inserted[0]!.id));
          }
          report.sections++;
        }
        sectionIds.push(ids);
      }

      // 2. Entries, matched across the whole book (matchEntries): a word keeps
      // its id, and so the players' progress and skips, wherever it moved.
      const old = await this.bookEntries(tx, bookId);
      const placed = file.lessons.flatMap((lesson, l) =>
        lesson.sections.flatMap((section, s) => section.entries.map((entry, e) => ({ entry, lesson: l, section: s, position: e }))),
      );
      const { matches, unmatched } = matchEntries(old, placed);
      const fresh: Param[][] = [];
      for (const [i, item] of placed.entries()) {
        const { entry } = item;
        const sectionId = sectionIds[item.lesson]![item.section]!;
        const values = [
          sectionId, item.position, entry.term, entry.meaning, entry.group ?? "", entry.feminine ? 1 : 0, entry.note ?? "",
          entry.reading ?? "", entry.readings ?? "", storedTranslations(entry.translations),
          // A path the import did not turn into a stored picture's hash counts as none.
          entry.image && known.has(entry.image) ? entry.image : "", entry.part ?? 0, storedInfo(entry.info),
          entry.audio && knownSounds.has(entry.audio) ? entry.audio : "",
        ] as const;
        const row = matches[i];
        if (!row) {
          fresh.push([...values]);
          continue;
        }
        if (row.term !== entry.term || row.meaning !== entry.meaning) report.changed++;
        const same =
          row.sectionId === sectionId &&
          row.position === item.position &&
          row.term === entry.term &&
          row.meaning === entry.meaning &&
          row.group === values[4] &&
          row.feminine === values[5] &&
          row.note === values[6] &&
          row.reading === values[7] &&
          row.readings === values[8] &&
          row.translations === values[9] &&
          row.image === values[10] &&
          row.part === values[11] &&
          row.info === values[12] &&
          row.audio === values[13];
        if (!same) {
          await tx.query(
            `UPDATE vocab_entries SET section_id = $1, position = $2, term = $3, meaning = $4, grp = $5, feminine = $6, note = $7,
                    reading = $8, readings = $9, translations = $10, image = $11, part = $12, info = $13, audio = $14
              WHERE id = $15`,
            [...values, row.id],
          );
        }
      }
      report.entries = placed.length;
      // New entries: one statement per hundred, a few round trips for a whole book (matters on Neon).
      const width = 14;
      for (let start = 0; start < fresh.length; start += 100) {
        const rows = fresh.slice(start, start + 100);
        const placeholders = rows.map((_, i) => `(${Array.from({ length: width }, (_, k) => `$${i * width + k + 1}`).join(", ")})`);
        await tx.query(
          `INSERT INTO vocab_entries (section_id, position, term, meaning, grp, feminine, note, reading, readings, translations, image, part, info, audio)
           VALUES ${placeholders.join(", ")}`,
          rows.flat(),
        );
      }
      report.added = fresh.length;
      for (const row of unmatched) await tx.query("DELETE FROM vocab_entries WHERE id = $1", [row.id]);
      report.removed = unmatched.length;

      // 3. Sections and lessons past the file's end, now empty.
      for (const [l, lesson] of file.lessons.entries()) {
        await tx.query(
          "DELETE FROM vocab_sections WHERE position >= $1 AND lesson_id = (SELECT id FROM vocab_lessons WHERE book_id = $2 AND position = $3)",
          [lesson.sections.length, bookId, l],
        );
      }
      await tx.query("DELETE FROM vocab_lessons WHERE book_id = $1 AND position >= $2", [bookId, file.lessons.length]);
      // 4. Pictures no entry shows any more (a corrected extraction, a book replaced).
      await tx.query("DELETE FROM vocab_images WHERE NOT EXISTS (SELECT 1 FROM vocab_entries e WHERE e.image = vocab_images.hash)");
      await tx.query("DELETE FROM vocab_sounds WHERE NOT EXISTS (SELECT 1 FROM vocab_entries e WHERE e.audio = vocab_sounds.hash)");
      return report;
    });
  }

  /** A book's entries as stored, with their place in the book. */
  private async bookEntries(db: Pick<Database, "query">, bookId: number): Promise<StoredEntry[]> {
    const rows = await db.query(
      `SELECT e.id, e.term, e.meaning, e.section_id, e.position, e.grp, e.feminine, e.note, e.reading, e.readings, e.translations, e.image, e.part, e.info, e.audio,
              l.position AS lesson_position, s.position AS section_position
         ${ENTRY_JOINS} WHERE b.id = $1 ORDER BY l.position, s.position, e.position`,
      [bookId],
    );
    return rows.map((row) => ({
      id: n(row.id),
      term: String(row.term),
      meaning: String(row.meaning),
      lesson: n(row.lesson_position),
      section: n(row.section_position),
      sectionId: n(row.section_id),
      position: n(row.position),
      group: String(row.grp ?? ""),
      feminine: n(row.feminine),
      note: String(row.note ?? ""),
      reading: String(row.reading ?? ""),
      readings: String(row.readings ?? ""),
      translations: String(row.translations ?? ""),
      image: String(row.image ?? ""),
      part: n(row.part ?? 0),
      info: String(row.info ?? ""),
      audio: String(row.audio ?? ""),
    }));
  }

  private async checkImport(file: VocabFile): Promise<void> {
    const { book } = file;
    const found = await this.db.query("SELECT id, title, term_lang, meaning_lang FROM vocab_books WHERE slug = $1", [book.id]);
    if (!found[0]) return;
    const known = found[0];
    if (known.term_lang !== book.term || known.meaning_lang !== book.meaning) {
      throw new ImportRefused(
        `the book "${book.id}" on the server is ${known.term_lang} → ${known.meaning_lang}, this file is ${book.term} → ${book.meaning}: ` +
          `not imported. Check the file's book id; to replace the book anyway, add --replace.`,
      );
    }
    const rows = await this.bookEntries(this.db, n(known.id));
    const placed = file.lessons.flatMap((lesson, l) =>
      lesson.sections.flatMap((section, s) => section.entries.map((entry, e) => ({ entry, lesson: l, section: s, position: e }))),
    );
    const gone = matchEntries(rows, placed).unmatched;
    const started = new Set(
      (await this.db.query(
        `SELECT DISTINCT p.entry_id ${ENTRY_JOINS.replace("FROM vocab_entries e", "FROM vocab_progress p JOIN vocab_entries e ON e.id = p.entry_id")} WHERE b.id = $1`,
        [n(known.id)],
      )).map((r) => n(r.entry_id)),
    );
    const withProgress = gone.filter((r) => started.has(r.id)).length;
    if (rows.length > 0 && gone.length > rows.length * MAX_REMOVED_SHARE && withProgress > 0) {
      throw new ImportRefused(
        `importing this file would remove ${gone.length} of the ${rows.length} entries of "${book.id}", ` +
          `${withProgress} of them with players' progress: not imported. Is it the right file? To replace the book anyway, add --replace.`,
      );
    }
  }

  /** The books an account sees: all for the owner, those its type may open for the others (docs/access.md). */
  async books(rules: AccessRules = OWNER_RULES): Promise<VocabBookInfo[]> {
    const books = (
      await this.db.query(`SELECT id, slug, title, kind, term_lang, meaning_lang, ordering, credit, from_book FROM vocab_books ORDER BY position`)
    ).filter((b) => canBook(rules, { slug: String(b.slug), kind: String(b.kind), fromBook: n(b.from_book) !== 0 }));
    const lessons = await this.db.query("SELECT id, book_id, title, subtitle FROM vocab_lessons ORDER BY position");
    const sections = await this.db.query(
      `SELECT s.id, s.lesson_id, s.title, s.subtitle, COUNT(e.id) AS entries,
              SUM(CASE WHEN e.image <> '' THEN 1 ELSE 0 END) AS pictures,
              SUM(CASE WHEN e.reading <> '' THEN 1 ELSE 0 END) AS readings
         FROM vocab_sections s LEFT JOIN vocab_entries e ON e.section_id = s.id
        GROUP BY s.id, s.lesson_id, s.title, s.subtitle, s.position
        ORDER BY s.position`,
    );
    return books
      .map((b) => {
        const own = lessons
          .filter((l) => n(l.book_id) === n(b.id))
          .map((l) => ({
            id: n(l.id),
            title: String(l.title),
            subtitle: String(l.subtitle ?? ""),
            sections: sections
              .filter((s) => n(s.lesson_id) === n(l.id))
              .map((s) => ({ id: n(s.id), title: String(s.title), subtitle: String(s.subtitle ?? ""), entries: n(s.entries), pictures: n(s.pictures ?? 0), readings: n(s.readings ?? 0) })),
          }));
        return {
          id: n(b.id),
          slug: String(b.slug),
          title: String(b.title),
          kind: bookKind(b.kind),
          term: String(b.term_lang),
          meaning: String(b.meaning_lang),
          order: (b.ordering === "alphabetical" ? "alphabetical" : "book") as VocabBookInfo["order"],
          credit: String(b.credit ?? ""),
          protected: n(b.from_book) !== 0,
          entries: own.reduce((sum, l) => sum + l.sections.reduce((t, s) => t + s.entries, 0), 0),
          pictures: own.reduce((sum, l) => sum + l.sections.reduce((t, s) => t + s.pictures, 0), 0),
          readings: own.reduce((sum, l) => sum + l.sections.reduce((t, s) => t + s.readings, 0), 0),
          lessons: own.map((l) => ({ ...l, sections: l.sections.map(({ pictures: _p, readings: _r, ...s }) => s) })),
        };
      })
      .filter((b) => b.entries > 0);
  }

  /**
   * Whether an account may see what belongs to this book, lesson, section or
   * entry: the owner always; another account when its type may open the book.
   */
  async visible(kind: "book" | "lesson" | "section" | "entry", id: number, rules: AccessRules): Promise<boolean> {
    if (rules.owner) return true;
    const from = {
      book: "vocab_books b WHERE b.id = $1",
      lesson: "vocab_lessons l JOIN vocab_books b ON b.id = l.book_id WHERE l.id = $1",
      section: "vocab_sections s JOIN vocab_lessons l ON l.id = s.lesson_id JOIN vocab_books b ON b.id = l.book_id WHERE s.id = $1",
      entry: `vocab_entries e JOIN vocab_sections s ON s.id = e.section_id JOIN vocab_lessons l ON l.id = s.lesson_id
              JOIN vocab_books b ON b.id = l.book_id WHERE e.id = $1`,
    }[kind];
    const b = (await this.db.query(`SELECT b.slug, b.kind, b.from_book FROM ${from}`, [id]))[0];
    return b !== undefined && canBook(rules, { slug: String(b.slug), kind: String(b.kind), fromBook: n(b.from_book) !== 0 });
  }

  /** A book's slug and whether it is protected, for the owner's grid. */
  async bookRef(id: number): Promise<{ slug: string; kind: string; fromBook: boolean } | null> {
    const rows = await this.db.query("SELECT slug, kind, from_book FROM vocab_books WHERE id = $1", [id]);
    return rows[0] ? { slug: String(rows[0].slug), kind: String(rows[0].kind), fromBook: n(rows[0].from_book) !== 0 } : null;
  }

  /** Marks a book protected (from a book, or a licence that forbids commercial use) or not. */
  async setProtected(id: number, value: boolean): Promise<boolean> {
    return (await this.db.query("UPDATE vocab_books SET from_book = $1 WHERE id = $2 RETURNING id", [value ? 1 : 0, id])).length > 0;
  }

  /** A picture, if an entry the player may see shows it. */
  /**
   * A book as a format-3 vocabulary file (docs/vocabulary.md#listing-and-exporting): what
   * vocab:import reads, so an export imported again gives the same book.
   * With pictures, they are named images/<hash>.<ext>, to be written beside
   * the file (vocab:export --images); without, an entry keeps its words and
   * loses its picture, so the file imports on its own. Null for a book not seen.
   */
  async exportBook(slugOrId: string | number, rules: AccessRules = OWNER_RULES, withImages = false): Promise<VocabExport | null> {
    const books = await this.db.query(
      `SELECT id, slug, title, kind, term_lang, meaning_lang, ordering, credit, from_book FROM vocab_books
        WHERE ${typeof slugOrId === "number" ? "id" : "slug"} = $1`,
      [slugOrId],
    );
    const b = books[0];
    if (!b || !canBook(rules, { slug: String(b.slug), kind: String(b.kind), fromBook: n(b.from_book) !== 0 })) return null;
    const bookId = n(b.id);
    const lessons = await this.db.query("SELECT id, title, subtitle FROM vocab_lessons WHERE book_id = $1 ORDER BY position", [bookId]);
    const sections = await this.db.query(
      `SELECT s.id, s.lesson_id, s.title, s.subtitle FROM vocab_sections s JOIN vocab_lessons l ON l.id = s.lesson_id
        WHERE l.book_id = $1 ORDER BY l.position, s.position`,
      [bookId],
    );
    const entries = await this.db.query(
      `SELECT e.section_id, e.term, e.meaning, e.grp, e.feminine, e.note, e.reading, e.readings, e.translations, e.image, e.part, e.info,
              e.audio, COALESCE(i.mime, '') AS mime, COALESCE(a.mime, '') AS audio_mime
         ${ENTRY_JOINS} LEFT JOIN vocab_images i ON i.hash = e.image LEFT JOIN vocab_sounds a ON a.hash = e.audio
        WHERE b.id = $1 ORDER BY l.position, s.position, e.position`,
      [bookId],
    );
    const images = new Map<string, string>();
    const sounds = new Map<string, string>();
    const bySection = new Map<number, Record<string, unknown>[]>();
    for (const e of entries) {
      const out: Record<string, unknown> = { term: String(e.term), meaning: String(e.meaning) };
      if (e.grp) out.group = String(e.grp);
      if (n(e.feminine)) out.feminine = true;
      if (e.note) out.note = String(e.note);
      if (e.reading) out.reading = String(e.reading);
      const info = infoOf(e.info);
      // A list of readings (format 3) or the kanji's readings as one text.
      if (info?.readings?.length) out.readings = info.readings;
      else if (e.readings) out.readings = String(e.readings);
      const translations = translationsOf(e.translations);
      if (Object.keys(translations).length) out.translations = translations;
      if (info?.type) out.type = info.type;
      if (info?.gender) out.gender = info.gender;
      if (info?.genitive) out.genitive = info.genitive;
      if (info?.principalParts?.length) out.principal_parts = info.principalParts;
      if (info?.forms?.length) out.forms = info.forms;
      if (info?.functions?.length) out.functions = info.functions;
      const ext = IMAGE_EXT[String(e.mime)];
      if (withImages && e.image && ext) {
        out.image = `images/${String(e.image)}.${ext}`;
        if (n(e.part)) out.part = n(e.part);
        images.set(String(e.image), String(e.mime));
      }
      // A sound book's recording: always named, its file written with --images (the book needs it to import again).
      const audioExt = AUDIO_EXT[String(e.audio_mime)];
      if (e.audio && audioExt) {
        out.audio = `sounds/${String(e.audio)}.${audioExt}`;
        sounds.set(String(e.audio), String(e.audio_mime));
      }
      const list = bySection.get(n(e.section_id)) ?? [];
      list.push(out);
      bySection.set(n(e.section_id), list);
    }
    const file = {
      format: 3 as const,
      book: {
        id: String(b.slug),
        title: String(b.title),
        kind: bookKind(b.kind),
        term: String(b.term_lang),
        meaning: String(b.meaning_lang),
        order: b.ordering === "alphabetical" ? "alphabetical" : "book",
        ...(b.credit ? { credit: String(b.credit) } : {}),
      },
      lessons: lessons
        .map((l) => ({
          title: String(l.title),
          subtitle: String(l.subtitle ?? ""),
          sections: sections
            .filter((s) => n(s.lesson_id) === n(l.id))
            .map((s) => ({ title: String(s.title), subtitle: String(s.subtitle ?? ""), entries: bySection.get(n(s.id)) ?? [] }))
            .filter((s) => s.entries.length > 0),
        }))
        .filter((l) => l.sections.length > 0),
    };
    return {
      file,
      images: [...images].map(([hash, mime]) => ({ hash, mime, path: `images/${hash}.${IMAGE_EXT[mime]}` })),
      sounds: [...sounds].map(([hash, mime]) => ({ hash, mime, path: `sounds/${hash}.${AUDIO_EXT[mime]}` })),
    };
  }

  async image(hash: string, rules: AccessRules): Promise<{ mime: string; data: string } | null> {
    if (!(await this.seenIn("image", hash, rules))) return null;
    const rows = await this.db.query("SELECT mime, data FROM vocab_images WHERE hash = $1", [hash]);
    return rows[0] ? { mime: String(rows[0].mime), data: String(rows[0].data) } : null;
  }

  /** Whether a picture or a recording is in a book the account may open. */
  private async seenIn(column: "image" | "audio", hash: string, rules: AccessRules): Promise<boolean> {
    const books = await this.db.query(`SELECT DISTINCT b.slug, b.kind, b.from_book ${ENTRY_JOINS} WHERE e.${column} = $1`, [hash]);
    return books.some((b) => canBook(rules, { slug: String(b.slug), kind: String(b.kind), fromBook: n(b.from_book) !== 0 }));
  }

  /** A sound book's recording, for an account that sees the book. */
  async sound(hash: string, rules: AccessRules): Promise<{ mime: string; data: string } | null> {
    if (!(await this.seenIn("audio", hash, rules))) return null;
    const rows = await this.db.query("SELECT mime, data FROM vocab_sounds WHERE hash = $1", [hash]);
    return rows[0] ? { mime: String(rows[0].mime), data: String(rows[0].data) } : null;
  }

  async setVisibility(bookId: number, visibility: "private" | "shared"): Promise<boolean> {
    return (await this.db.query("UPDATE vocab_books SET visibility = $1 WHERE id = $2 RETURNING id", [visibility, bookId])).length > 0;
  }

  private async entries(where: string, params: Param[]): Promise<SessionEntry[]> {
    // In the book's order; across books (a shelf), book after book.
    const rows = await this.db.query(`SELECT ${ENTRY_COLUMNS} ${ENTRY_JOINS} WHERE ${where} ORDER BY b.position, l.position, s.position, e.position`, params);
    return rows.map(toEntry);
  }

  async getEntry(id: number): Promise<(SessionEntry & { bookId: number }) | null> {
    const rows = await this.db.query(`SELECT ${ENTRY_COLUMNS}, b.id AS book_id ${ENTRY_JOINS} WHERE e.id = $1`, [id]);
    return rows[0] ? { ...toEntry(rows[0]), bookId: n(rows[0].book_id) } : null;
  }

  private async progress(userId: number): Promise<ProgressMap> {
    const rows = await this.db.query("SELECT entry_id, direction, box, due_at, last_at, wrong_count FROM vocab_progress WHERE user_id = $1", [userId]);
    const map: ProgressMap = new Map();
    for (const row of rows) {
      map.set(progressKey(n(row.entry_id), row.direction as Direction), {
        box: n(row.box),
        dueAt: n(row.due_at),
        lastAt: n(row.last_at),
        wrong: n(row.wrong_count),
      });
    }
    return map;
  }

  /**
   * The words a player has started in the books other than a characters book,
   * in a language that has one (Japanese, Malayalam), as one text: a character
   * is "met" when it is in it.
   */
  private async wordsStarted(userId: number): Promise<string> {
    const rows = await this.db.query(
      `SELECT DISTINCT e.term ${ENTRY_JOINS}
        WHERE b.kind <> 'characters' AND b.term_lang IN (SELECT term_lang FROM vocab_books WHERE kind = 'characters')
          AND e.id IN (SELECT entry_id FROM vocab_progress WHERE user_id = $1)`,
      [userId],
    );
    return rows.map((r) => String(r.term)).join("\n");
  }

  /** The entries a player skipped. */
  private async skipped(userId: number): Promise<Set<number>> {
    const rows = await this.db.query("SELECT entry_id FROM vocab_skips WHERE user_id = $1", [userId]);
    return new Set(rows.map((r) => n(r.entry_id)));
  }

  /** Skips a word for a player, or puts it back; false for an unknown entry. */
  async setSkipped(userId: number, entryId: number, skipped: boolean, now: number): Promise<boolean> {
    if (!(await this.getEntry(entryId))) return false;
    if (skipped) {
      await this.db.query(
        "INSERT INTO vocab_skips (user_id, entry_id, at) VALUES ($1, $2, $3) ON CONFLICT (user_id, entry_id) DO NOTHING",
        [userId, entryId, now],
      );
    } else {
      await this.db.query("DELETE FROM vocab_skips WHERE user_id = $1 AND entry_id = $2", [userId, entryId]);
    }
    return true;
  }

  /** Skips several words, or puts them back (a whole section): false if one is unknown, and then nothing changes. */
  async setSkippedMany(userId: number, entryIds: number[], skipped: boolean, now: number): Promise<boolean> {
    const ids = [...new Set(entryIds.map(Number))];
    const found = await this.db.query(`SELECT COUNT(*) AS n FROM vocab_entries WHERE id IN (${ids.join(",") || "0"})`);
    if (n(found[0]?.n) !== ids.length) return false;
    await this.db.transaction(async (tx) => {
      for (const id of ids) {
        if (skipped) {
          await tx.query(
            "INSERT INTO vocab_skips (user_id, entry_id, at) VALUES ($1, $2, $3) ON CONFLICT (user_id, entry_id) DO NOTHING",
            [userId, id, now],
          );
        } else {
          await tx.query("DELETE FROM vocab_skips WHERE user_id = $1 AND entry_id = $2", [userId, id]);
        }
      }
    });
    return true;
  }

  /** The books these entries belong to (to check each is visible). */
  async booksOf(entryIds: number[]): Promise<number[]> {
    const rows = await this.db.query(
      `SELECT DISTINCT l.book_id FROM vocab_entries e JOIN vocab_sections s ON s.id = e.section_id JOIN vocab_lessons l ON l.id = s.lesson_id
        WHERE e.id IN (${entryIds.map(Number).join(",") || "0"})`,
    );
    return rows.map((r) => n(r.book_id));
  }

  /**
   * The words a player has started in a book, with each card's box and their wrong answers:
   * what the statistics page lists under a level or a box. Skipped words are left out.
   */
  async bookWords(userId: number, bookId: number, lang?: TranslationLang): Promise<VocabLevelWord[]> {
    const progress = await this.progress(userId);
    const skipped = await this.skipped(userId);
    const words: VocabLevelWord[] = [];
    for (const e of (await this.entries("l.book_id = $1", [bookId])).map((x) => localise(x, lang))) {
      if (skipped.has(e.id)) continue;
      const directions = directionsOf(e);
      const cards = directions.map((d) => [d, progress.get(progressKey(e.id, d))] as const);
      if (cards.every(([, card]) => !card)) continue;
      const box = (d: Direction): number => progress.get(progressKey(e.id, d))?.box ?? 0;
      const status = entryStatus(box("recognise"), box("recall"), directions.length > 2 ? box("read") : null);
      if (status === "new") continue;
      words.push({
        id: e.id,
        term: display(e.term),
        reading: e.reading || e.readings,
        meaning: display(e.meaning),
        status,
        boxes: Object.fromEntries(cards.filter(([, card]) => card).map(([d, card]) => [d, card!.box])),
        wrong: cards.reduce((sum, [, card]) => sum + (card?.wrong ?? 0), 0),
      });
    }
    return words;
  }

  /** A lesson's words for a player: what each is, how far it is learnt, whether it is skipped. */
  async lessonWords(userId: number, lessonId: number, lang?: TranslationLang): Promise<VocabLessonWords | null> {
    const lessons = await this.db.query("SELECT id, title, subtitle FROM vocab_lessons WHERE id = $1", [lessonId]);
    if (!lessons[0]) return null;
    const sections = await this.db.query("SELECT id, title, subtitle FROM vocab_sections WHERE lesson_id = $1 ORDER BY position", [lessonId]);
    const entries = (await this.entries("l.id = $1", [lessonId])).map((e) => localise(e, lang));
    const progress = await this.progress(userId);
    const skipped = await this.skipped(userId);
    return {
      lesson: { id: n(lessons[0].id), title: String(lessons[0].title), subtitle: String(lessons[0].subtitle ?? "") },
      sections: sections.map((s) => ({
        id: n(s.id),
        title: String(s.title),
        subtitle: String(s.subtitle ?? ""),
        words: entries
          .filter((e) => e.sectionId === n(s.id))
          .map((e) => {
            const directions = directionsOf(e);
            const [recognise, recall, read] = directions.map((d) => progress.get(progressKey(e.id, d))?.box ?? 0);
            return {
              id: e.id,
              term: display(e.term),
              reading: e.reading || e.readings,
              meaning: display(e.meaning),
              note: e.note,
              status: entryStatus(recognise ?? 0, recall ?? 0, directions.length > 2 ? (read ?? 0) : null),
              skipped: skipped.has(e.id),
            };
          }),
      })),
    };
  }

  async summary(userId: number, now: number, since: number): Promise<VocabProgress> {
    const progress = await this.progress(userId);
    const skipped = await this.skipped(userId);
    const rows = await this.db.query(
      `SELECT e.id, e.section_id, l.book_id, b.kind, CASE WHEN e.readings = '' THEN 0 ELSE 1 END AS kanji,
              CASE WHEN b.kind = 'characters' THEN e.term ELSE '' END AS term
         FROM vocab_entries e JOIN vocab_sections s ON s.id = e.section_id JOIN vocab_lessons l ON l.id = s.lesson_id
         JOIN vocab_books b ON b.id = l.book_id`,
    );
    const words = rows.some((r) => r.kind === "characters") ? await this.wordsStarted(userId) : "";
    const sections: Record<number, VocabSectionProgress> = {};
    const books: VocabProgress["books"] = {};
    let due = 0;
    for (const row of rows) {
      const id = n(row.id);
      const section = (sections[n(row.section_id)] ??= { new: 0, learning: 0, known: 0, mastered: 0, due: 0, skipped: 0 });
      const book = (books[n(row.book_id)] ??= row.kind === "characters" ? { due: 0, started: 0, met: 0 } : { due: 0, started: 0 });
      // A skipped word is out of the lessons: counted apart, never due.
      if (skipped.has(id)) {
        section.skipped++;
        continue;
      }
      const directions = directionsOf({ readings: n(row.kanji) === 1 ? "x" : "" });
      const cards = directions.map((d) => progress.get(progressKey(id, d)));
      const [recognise, recall, read] = cards;
      const status = entryStatus(recognise?.box ?? 0, recall?.box ?? 0, directions.length > 2 ? (read?.box ?? 0) : null);
      section[status]++;
      if (status !== "new") book.started++;
      if (cards.some((card) => (card?.wrong ?? 0) > 0)) book.hard = (book.hard ?? 0) + 1;
      else if (book.met !== undefined && row.term && words.includes(String(row.term))) book.met++;
      for (const card of cards) {
        if (card && card.dueAt <= now) {
          section.due++;
          book.due++;
          due++;
        }
      }
    }
    const today = await this.db.query(
      "SELECT COUNT(*) AS answers, COALESCE(SUM(correct), 0) AS right_answers FROM vocab_answers WHERE user_id = $1 AND at >= $2",
      [userId, since],
    );
    return { sections, books, due, today: { answers: n(today[0]?.answers), right: n(today[0]?.right_answers) } };
  }

  /** A player's statistics on one book; null for an unknown book. */
  async stats(userId: number, bookId: number, now: number, offsetMinutes: number): Promise<VocabStats | null> {
    const lessons = await this.db.query("SELECT id, title FROM vocab_lessons WHERE book_id = $1 ORDER BY position", [bookId]);
    if (lessons.length === 0) return null;
    const entries = await this.db.query(
      `SELECT e.id, e.term, e.meaning, e.reading, e.readings, l.id AS lesson_id ${ENTRY_JOINS} WHERE l.book_id = $1 ORDER BY l.position, s.position, e.position`,
      [bookId],
    );
    const cards = await this.db.query(
      `SELECT p.entry_id, p.direction, p.box, p.due_at, p.last_at, p.wrong_count
         FROM vocab_progress p JOIN vocab_entries e ON e.id = p.entry_id
         JOIN vocab_sections s ON s.id = e.section_id JOIN vocab_lessons l ON l.id = s.lesson_id
        WHERE p.user_id = $1 AND l.book_id = $2`,
      [userId, bookId],
    );
    const answers = await this.db.query(
      `SELECT a.entry_id, a.direction, a.mode, a.at, a.verdict, a.correct
         FROM vocab_answers a JOIN vocab_entries e ON e.id = a.entry_id
         JOIN vocab_sections s ON s.id = e.section_id JOIN vocab_lessons l ON l.id = s.lesson_id
        WHERE a.user_id = $1 AND l.book_id = $2`,
      [userId, bookId],
    );
    const progress: StatsInput["progress"] = new Map();
    for (const row of cards) {
      const own = progress.get(n(row.entry_id)) ?? {};
      own[row.direction as Direction] = { box: n(row.box), dueAt: n(row.due_at), lastAt: n(row.last_at), wrong: n(row.wrong_count) };
      progress.set(n(row.entry_id), own);
    }
    return computeStats({
      entries: entries.map((row) => ({
        id: n(row.id),
        lessonId: n(row.lesson_id),
        term: display(String(row.term)),
        meaning: display(String(row.meaning)),
        reading: String(row.reading ?? ""),
        readings: String(row.readings ?? ""),
      })),
      lessons: lessons.map((row) => ({ id: n(row.id), title: String(row.title) })),
      progress,
      answers: answers.map(
        (row): StatsAnswer => ({
          entryId: n(row.entry_id),
          direction: DIRECTIONS.includes(row.direction as Direction) ? (row.direction as Direction) : "recognise",
          mode: row.mode === "written" ? "written" : "choice",
          at: n(row.at),
          verdict: String(row.verdict),
          correct: n(row.correct) === 1,
        }),
      ),
      now,
      offsetMinutes,
    });
  }

  async session(
    userId: number,
    target: { kind: "section" | "lesson" | "all"; id: number } | { kind: "books"; ids: number[] },
    purpose: SessionPurpose,
    size: number,
    preference: ModePreference,
    now: number,
    newOrder: NewOrder = "book",
    lang?: TranslationLang,
  ) {
    // The whole book, or several books of a shelf: only the entries the session can use, not all 4,000.
    const books = target.kind === "books" ? target.ids.filter((id) => Number.isInteger(id)) : target.kind === "all" ? [target.id] : [];
    const inBooks = `l.book_id IN (${books.map(Number).join(",") || "0"})`;
    const entries =
      target.kind === "section"
        ? await this.entries("e.section_id = $1", [target.id])
        : target.kind === "lesson"
          ? await this.entries("l.id = $1", [target.id])
          : purpose === "learn"
            ? await this.entries(inBooks, [])
            : await this.entries(
                `${inBooks} AND e.id IN (SELECT entry_id FROM vocab_progress WHERE user_id = $1${purpose === "due" ? " AND due_at <= $2" : purpose === "hard" ? " AND wrong_count > 0" : ""})`,
                purpose === "due" ? [userId, now] : [userId],
              );
    // Wrong options come from the same lessons; for an alphabetical list, from
    // the whole book (neighbouring words look alike but mean unrelated things).
    const alphabetical = [...new Set(
      (await this.db.query(
        `SELECT DISTINCT l.book_id FROM vocab_sections s JOIN vocab_lessons l ON l.id = s.lesson_id JOIN vocab_books b ON b.id = l.book_id
          WHERE b.ordering = 'alphabetical' AND s.id IN (${[...new Set(entries.map((e) => e.sectionId))].map(Number).join(",") || "0"})`,
      )).map((r) => n(r.book_id)),
    )];
    const lessonIds = [
      ...new Set(
        (
          await this.db.query(
            `SELECT DISTINCT lesson_id FROM vocab_sections WHERE id IN (${[...new Set(entries.map((e) => e.sectionId))].map(Number).join(",") || "0"})`,
          )
        ).map((r) => n(r.lesson_id)),
      ),
    ];
    const pool = alphabetical.length
      ? await this.entries(`l.book_id IN (${alphabetical.join(",")}) OR l.id IN (${lessonIds.map(Number).join(",") || "0"})`, [])
      : lessonIds.length
        ? await this.entries(`l.id IN (${lessonIds.map(Number).join(",")})`, [])
        : [];
    // Characters: those met in the player's words come first among the new ones.
    const characters = entries.filter((e) => e.book.kind === "characters");
    let met: Set<number> | undefined;
    if (characters.length > 0 && purpose === "learn") {
      const words = await this.wordsStarted(userId);
      met = new Set(characters.filter((e) => words.includes(e.term)).map((e) => e.id));
    }
    // Skipped words stay out of practice (they may still serve as wrong options).
    const skipped = await this.skipped(userId);
    const cards = buildSession({
      entries: entries.filter((e) => !skipped.has(e.id)).map((e) => localise(e, lang)),
      pool: pool.map((e) => localise(e, lang)),
      met,
      progress: await this.progress(userId),
      now,
      size,
      preference,
      purpose,
      newOrder,
      random: Math.random,
    });
    // Across a shelf's books: each card says which book its word is from.
    if (target.kind === "books" && books.length > 1) {
      const titles = new Map(
        (await this.db.query(`SELECT id, title FROM vocab_books WHERE id IN (${books.map(Number).join(",")})`)).map((r) => [n(r.id), String(r.title)]),
      );
      const bookOf = new Map(entries.map((e) => [e.id, e.book.id ?? 0]));
      for (const card of cards) {
        const id = bookOf.get(card.entryId) ?? 0;
        const title = titles.get(id);
        if (title) card.source = title;
        if (id) card.sourceBook = id;
      }
    }
    // A typed answer: the letters its book's answers use that a keyboard lacks, as buttons.
    for (const card of cards) {
      if (card.mode !== "written") continue;
      const entry = entries.find((e) => e.id === card.entryId);
      const bookId = entry?.book.id;
      if (!bookId) continue;
      const letters = await this.lettersOf(bookId, card.direction, lang);
      if (letters.length) card.letters = letters;
    }
    return cards;
  }

  /** The letters off the keyboard in a book's answers in one direction (shared/vocab/letters.ts), kept ten minutes. */
  private async lettersOf(bookId: number, direction: Direction, lang?: TranslationLang): Promise<string[]> {
    const key = `${bookId}:${direction}:${lang ?? ""}`;
    const cached = this.letterCache.get(key);
    if (cached && Date.now() - cached.at < 10 * 60_000) return cached.letters;
    const answers: string[] = [];
    for (const e of (await this.entries("l.book_id = $1", [bookId])).map((x) => localise(x, lang))) {
      if (!directionsOf(e).includes(direction)) continue;
      answers.push(sides(e, direction).answer);
      if (direction === "recall" && e.reading) answers.push(e.reading);
    }
    const letters = missingLetters(answers);
    this.letterCache.set(key, { at: Date.now(), letters });
    return letters;
  }

  async answer(answer: VocabAnswer, now: number): Promise<VocabAnswerResult | null> {
    const found = await this.getEntry(answer.entryId);
    // Only a kanji is read.
    if (!found || !directionsOf(found).includes(answer.direction)) return null;
    const entry = { ...localise(found, answer.lang), bookId: found.bookId };
    const characters = entry.book.kind === "characters";
    const { answer: expected, lang } = sides(entry, answer.direction);
    // Rōmaji accepted: a word's reading when it is asked, a kanji's readings (any one).
    const reading = answer.direction === "recall" ? entry.reading : answer.direction === "read" ? kanaToRomaji(entry.readings) : "";
    // A multiple-choice answer is one of the printed options: compare as printed.
    let verdict =
      answer.mode === "choice"
        ? normalise(answer.given) === normalise(display(expected)) ? "right" : "wrong"
        : grade(answer.given, expected, answerLang(lang), reading);
    if (verdict === "wrong" && answer.mode === "written" && answer.direction !== "read") {
      // Another entry of the book with the same prompt is just as right
      // ("large": macro or magn; two Spanish words for one English one).
      const twins = await this.db.query(
        `SELECT e.term, e.meaning, e.reading ${ENTRY_JOINS} WHERE l.book_id = $1 AND e.id <> $2 AND ${answer.direction === "recall" ? "e.meaning" : "e.term"} = $3`,
        [entry.bookId, entry.id, answer.direction === "recall" ? entry.meaning : entry.term],
      );
      for (const twin of twins) {
        const other = answer.direction === "recall" ? String(twin.term) : String(twin.meaning);
        const v = grade(answer.given, other, answerLang(lang), answer.direction === "recall" ? String(twin.reading ?? "") : "");
        if (COUNTS_AS_RIGHT.has(v)) {
          verdict = v;
          break;
        }
      }
    }
    if (verdict === "wrong" && answer.mode === "written" && found.book.kind === "sounds") {
      // A bird heard: its scientific name, or its name in another of the app's languages, is right too.
      // A note: its name in any of the three, and C#, D♭, Db, do#, ré♭ for the words (docs/notes.md).
      search: for (const given of musicSpellings(answer.given)) {
        for (const other of [found.term, found.meaning, ...Object.values(found.translations)]) {
          const v = grade(given, other, answerLang(found.book.meaningLang));
          if (COUNTS_AS_RIGHT.has(v)) {
            verdict = v;
            break search;
          }
        }
      }
    }
    // The word's other side typed (its sound for its meaning, its meaning in another language, its
    // meaning for its sound): not a mistake. Nothing is recorded; the player is warned and answers again.
    if (verdict === "wrong" && answer.mode === "written") {
      const other = otherSide(found, answer.direction, answer.given, lang);
      if (other) return { verdict: "other", other, correct: false, expected: "", feminine: false, reading: "", note: "", box: 0, dueAt: 0 };
    }
    const correct = COUNTS_AS_RIGHT.has(verdict);

    const rows = await this.db.query(
      "SELECT box, due_at FROM vocab_progress WHERE user_id = $1 AND entry_id = $2 AND direction = $3",
      [answer.userId, entry.id, answer.direction],
    );
    const previous: CardState | null = rows[0] ? { box: n(rows[0].box), dueAt: n(rows[0].due_at) } : null;
    const next = nextState(previous, correct, now);
    if (previous) {
      await this.db.query(
        `UPDATE vocab_progress SET box = $1, due_at = $2, last_at = $3,
                right_count = right_count + $4, wrong_count = wrong_count + $5
          WHERE user_id = $6 AND entry_id = $7 AND direction = $8`,
        [next.box, next.dueAt, now, correct ? 1 : 0, correct ? 0 : 1, answer.userId, entry.id, answer.direction],
      );
    } else {
      await this.db.query(
        `INSERT INTO vocab_progress (user_id, entry_id, direction, box, due_at, last_at, right_count, wrong_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [answer.userId, entry.id, answer.direction, next.box, next.dueAt, now, correct ? 1 : 0, correct ? 0 : 1],
      );
    }
    await this.db.query(
      "INSERT INTO vocab_answers (user_id, entry_id, direction, mode, at, given, verdict, correct) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
      [answer.userId, entry.id, answer.direction, answer.mode, now, answer.given.slice(0, 300), verdict, correct ? 1 : 0],
    );
    const result: VocabAnswerResult = {
      verdict: verdict as VocabAnswerResult["verdict"],
      correct,
      expected: display(expected),
      feminine: answer.direction === "recall" && entry.feminine,
      reading: entry.reading,
      note: entry.note,
      box: next.box,
      dueAt: next.dueAt,
      ...(entry.info ? { info: entry.info } : {}),
    };
    if (characters) {
      if (entry.readings) {
        result.meaning = display(entry.meaning);
        result.readings = entry.readings;
      }
      const words = await this.wordsWith(answer.userId, entry.term, entry.book.termLang, answer.lang);
      if (words.length) result.inWords = words;
    } else if (entry.book.termLang === "ja") {
      const kanji = await this.charactersOf(answer.userId, entry.term, answer.lang);
      if (kanji.length) result.characters = kanji;
    }
    return result;
  }

  /** Up to three words the player has started (other books of the language) that use a kanji or a letter. */
  private async wordsWith(userId: number, kanji: string, termLang: string, lang: string | undefined): Promise<VocabRelated[]> {
    if (termLang === "ja" && kanjiOf(kanji).length === 0) return [];
    const rows = await this.db.query(
      `SELECT ${ENTRY_COLUMNS} ${ENTRY_JOINS}
        WHERE b.term_lang = $3 AND b.kind <> 'characters' AND e.term LIKE $2
          AND e.id IN (SELECT entry_id FROM vocab_progress WHERE user_id = $1)
        ORDER BY e.id LIMIT 3`,
      [userId, `%${kanji}%`, termLang],
    );
    return rows.map((row) => {
      const word = localise(toEntry(row), lang);
      return { term: display(word.term), reading: word.reading, meaning: display(word.meaning) };
    });
  }

  /** A word's kanji, as the Characters book has them: meaning, readings, started or not. */
  private async charactersOf(userId: number, term: string, lang: string | undefined): Promise<VocabRelated[]> {
    const kanji = kanjiOf(term).slice(0, 8);
    if (kanji.length === 0) return [];
    const rows = await this.db.query(
      `SELECT ${ENTRY_COLUMNS},
              (SELECT COUNT(*) FROM vocab_progress p WHERE p.user_id = $1 AND p.entry_id = e.id) AS cards
         ${ENTRY_JOINS}
        WHERE b.kind = 'characters' AND e.term IN (${kanji.map((_, i) => `$${i + 2}`).join(", ")})`,
      [userId, ...kanji],
    );
    const byTerm = new Map(rows.map((row) => [String(row.term), row]));
    return kanji.flatMap((k) => {
      const row = byTerm.get(k);
      if (!row) return [];
      const entry = localise(toEntry(row), lang);
      return [{ term: k, reading: entry.readings, meaning: display(entry.meaning), started: n(row.cards) > 0 }];
    });
  }
}

// ------------------------------------------------------------------- routes

const isId = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0;
const PREFERENCES: ModePreference[] = ["mixed", "choice", "written"];
export const MAX_SESSION = 60;
/** Words skipped or put back in one request: a section's. */
export const MAX_SKIPS = 500;
/** Books in one shelf session. */
const MAX_SHELF = 12;
const PURPOSES: SessionPurpose[] = ["learn", "review", "due", "hard"];

export function vocabRoutes(store: VocabStore, repository: Repository, scope: (c: never) => Scope, access: AccessStore): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  const allowed = async (c: unknown, userId: number): Promise<boolean> =>
    Boolean(await repository.getUser(userId, scope(c as never)));

  // What an account sees follows its type's line of the owner's grid (docs/access.md).
  const rules = (c: Context<AppEnv>): Promise<AccessRules> => rulesOf(c, access);
  const hidden = async (c: Context<AppEnv>, kind: "book" | "lesson" | "section" | "entry", id: number) =>
    !(await store.visible(kind, id, await rules(c)));

  routes.get("/books", async (c) => c.json(await store.books(await rules(c))));

  // A picture of a picture dictionary, by its SHA-256: the same bytes forever.
  routes.get("/images/:hash", async (c) => {
    const hash = c.req.param("hash");
    if (!/^[0-9a-f]{64}$/.test(hash)) return c.json({ error: "unknown image" }, 404);
    const image = await store.image(hash, await rules(c));
    if (!image) return c.json({ error: "unknown image" }, 404);
    return c.body(new Uint8Array(Buffer.from(image.data, "base64")), 200, {
      "Content-Type": image.mime,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
  });

  // A recording of a sound book, by its SHA-256.
  routes.get("/sounds/:hash", async (c) => {
    const hash = c.req.param("hash");
    if (!/^[0-9a-f]{64}$/.test(hash)) return c.json({ error: "unknown sound" }, 404);
    const sound = await store.sound(hash, await rules(c));
    if (!sound) return c.json({ error: "unknown sound" }, 404);
    return c.body(new Uint8Array(Buffer.from(sound.data, "base64")), 200, {
      "Content-Type": sound.mime,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
  });

  routes.get("/progress", async (c) => {
    const userId = Number(c.req.query("userId"));
    const since = Number(c.req.query("since") ?? 0);
    if (!isId(userId) || !Number.isFinite(since) || since < 0) return c.json({ error: "invalid query" }, 400);
    if (!(await allowed(c, userId))) return c.json({ error: "unknown user" }, 404);
    return c.json(await store.summary(userId, Date.now(), Math.trunc(since)));
  });

  routes.get("/stats", async (c) => {
    const userId = Number(c.req.query("userId"));
    const bookId = Number(c.req.query("book"));
    // The browser's offset from UTC in minutes, so days end at the player's midnight.
    const tz = Number(c.req.query("tz") ?? 0);
    if (!isId(userId) || !isId(bookId) || !Number.isInteger(tz) || Math.abs(tz) > 14 * 60) {
      return c.json({ error: "invalid query" }, 400);
    }
    if (!(await allowed(c, userId))) return c.json({ error: "unknown user" }, 404);
    if (await hidden(c, "book", bookId)) return c.json({ error: "unknown book" }, 404);
    const stats = await store.stats(userId, bookId, Date.now(), tz);
    return stats ? c.json(stats) : c.json({ error: "unknown book" }, 404);
  });

  routes.get("/books/:id/words", async (c) => {
    const userId = Number(c.req.query("userId"));
    const bookId = Number(c.req.param("id"));
    const lang = c.req.query("lang");
    if (!isId(userId) || !isId(bookId) || (lang !== undefined && !isLang(lang))) return c.json({ error: "invalid query" }, 400);
    if (!(await allowed(c, userId))) return c.json({ error: "unknown user" }, 404);
    if (await hidden(c, "book", bookId)) return c.json({ error: "unknown book" }, 404);
    return c.json(await store.bookWords(userId, bookId, lang as TranslationLang | undefined));
  });

  routes.get("/lessons/:id/words", async (c) => {
    const userId = Number(c.req.query("userId"));
    const lessonId = Number(c.req.param("id"));
    const lang = c.req.query("lang");
    if (!isId(userId) || !isId(lessonId) || (lang !== undefined && !isLang(lang))) return c.json({ error: "invalid query" }, 400);
    if (!(await allowed(c, userId))) return c.json({ error: "unknown user" }, 404);
    if (await hidden(c, "lesson", lessonId)) return c.json({ error: "unknown lesson" }, 404);
    const words = await store.lessonWords(userId, lessonId, lang as TranslationLang | undefined);
    return words ? c.json(words) : c.json({ error: "unknown lesson" }, 404);
  });

  routes.put("/skips", async (c) => {
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const { userId, entryId, entryIds, skipped } = body;
    // Several at once: a section's words (at most MAX_SKIPS).
    if (Array.isArray(entryIds)) {
      if (!isId(userId) || entryIds.length === 0 || entryIds.length > MAX_SKIPS || !entryIds.every(isId) || typeof skipped !== "boolean") {
        return c.json({ error: "invalid skip" }, 400);
      }
      if (!(await allowed(c, userId))) return c.json({ error: "unknown user" }, 404);
      for (const book of await store.booksOf(entryIds)) if (await hidden(c, "book", book)) return c.json({ error: "unknown entry" }, 404);
      return (await store.setSkippedMany(userId, entryIds, skipped, Date.now())) ? c.body(null, 204) : c.json({ error: "unknown entry" }, 404);
    }
    if (!isId(userId) || !isId(entryId) || typeof skipped !== "boolean") return c.json({ error: "invalid skip" }, 400);
    if (!(await allowed(c, userId))) return c.json({ error: "unknown user" }, 404);
    if (await hidden(c, "entry", entryId)) return c.json({ error: "unknown entry" }, 404);
    return (await store.setSkipped(userId, entryId, skipped, Date.now())) ? c.body(null, 204) : c.json({ error: "unknown entry" }, 404);
  });

  routes.get("/session", async (c) => {
    const userId = Number(c.req.query("userId"));
    const kind = c.req.query("kind");
    const purpose = (c.req.query("purpose") ?? "learn") as SessionPurpose;
    // section or lesson id; for "all", the book id; for "books" (a shelf), the books' ids in "books".
    const id = Number(c.req.query("id") ?? 0);
    const books = (c.req.query("books") ?? "").split(",").filter(Boolean).map(Number);
    const size = Number(c.req.query("size") ?? 20);
    const mode = (c.req.query("mode") ?? "mixed") as ModePreference;
    const order = (c.req.query("order") ?? "book") as NewOrder;
    const lang = c.req.query("lang");
    if (
      (lang !== undefined && !isLang(lang)) ||
      !isId(userId) ||
      (order !== "book" && order !== "random") ||
      (kind !== "section" && kind !== "lesson" && kind !== "all" && kind !== "books") ||
      (kind === "books" ? books.length === 0 || books.length > MAX_SHELF || !books.every(isId) : !isId(id)) ||
      !PURPOSES.includes(purpose) ||
      !Number.isInteger(size) || size < 1 || size > MAX_SESSION ||
      !PREFERENCES.includes(mode)
    ) {
      return c.json({ error: "invalid session" }, 400);
    }
    if (!(await allowed(c, userId))) return c.json({ error: "unknown user" }, 404);
    if (kind === "books") {
      for (const book of books) if (await hidden(c, "book", book)) return c.json({ error: "unknown book" }, 404);
    } else if (await hidden(c, kind === "all" ? "book" : kind, id)) return c.json({ error: "unknown book" }, 404);
    const target = kind === "books" ? { kind: "books" as const, ids: books } : { kind: kind as "section" | "lesson" | "all", id };
    return c.json(await store.session(userId, target, purpose, size, mode, Date.now(), order, lang as TranslationLang | undefined));
  });

  routes.post("/answers", async (c) => {
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const answer: VocabAnswer = {
      userId: body.userId as number,
      entryId: body.entryId as number,
      direction: body.direction as VocabAnswer["direction"],
      mode: body.mode as VocabAnswer["mode"],
      given: typeof body.given === "string" ? body.given : "",
      ...(body.lang !== undefined ? { lang: body.lang as string } : {}),
    };
    if (
      !isId(answer.userId) || !isId(answer.entryId) ||
      !DIRECTIONS.includes(answer.direction) ||
      (answer.lang !== undefined && !isLang(answer.lang)) ||
      (answer.mode !== "choice" && answer.mode !== "written") ||
      answer.given.length > 300
    ) {
      return c.json({ error: "invalid answer" }, 400);
    }
    if (!(await allowed(c, answer.userId))) return c.json({ error: "unknown user" }, 404);
    if (await hidden(c, "entry", answer.entryId)) return c.json({ error: "unknown entry" }, 404);
    const result = await store.answer(answer, Date.now());
    return result ? c.json(result, 201) : c.json({ error: "unknown entry" }, 404);
  });

  return routes;
}
