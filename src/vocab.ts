/**
 * A vocabulary book: its lessons and sections, practice sessions with
 * multiple-choice and written answers, spaced repetition by Leitner boxes.
 * One screen per book (Spanish translations, English definitions…).
 *
 * The session in progress lives here, outside the render, so a language
 * change or another re-render does not lose it.
 */
import { COUNTS_AS_RIGHT, SCRIPT_LANGS, type Verdict } from "../shared/vocab/grade";
import { DAY, TOP_BOX, type ModePreference } from "../shared/vocab/schedule";
import { courseSounds, soundButton } from "./sound";
import { soundKey } from "./sound-targets";
import { button, el } from "./dom";
import { currentLang } from "./i18n";
import {
  SignedOutError,
  store,
  vocab,
  type User,
  type VocabAnswerResult,
  type VocabBookInfo,
  type VocabCard,
  type VocabProgress,
} from "./store";
import { readingCourse } from "../shared/reading";
import type { ReadingMode, UserPrefs, VocabRelated, VocabWord } from "../shared/types";
import { infoLabel, langName, readingLanguage, vt, type VocabKey } from "./vocab-i18n";
import type { EntryInfo } from "../shared/vocab/format";
import { statsView } from "./vocab-stats";
import { renderTex } from "./tex";
import { FORMULA_LANG } from "../shared/vocab/formula";

// ------------------------------------------------------------ preferences

interface Preferences {
  mode: ModePreference;
  /** Cards per session. */
  size: number;
  /** Lesson unfolded on the home screen. */
  open: number | null;
  /** Order of new words, per book id; absent: random for an alphabetical list, the book's order otherwise. */
  order: Record<number, "book" | "random">;
  /**
   * Before 8.9: the reading choice kept on this device (every book, per book id). Now kept with the player on the
   * server (User.prefs); what is still here moves there once, the first time the player opens the book or shelf.
   */
  romajiAll?: ReadingMode;
  romaji: Record<number, ReadingMode>;
  /** Picture dictionary, per book id: the picture with its word, or the picture alone when it says which word. */
  pictures: Record<number, "with" | "alone">;
  /** Per shelf (language studied): books left out of its sessions, its cards apart on the home page, order of new words. */
  shelves: Record<string, ShelfPreferences>;
}

interface ShelfPreferences {
  /** Books not in the shelf's sessions. */
  off: number[];
  /** Each book its own card on the home page, rather than one card for the shelf. */
  apart: boolean;
  order?: "book" | "random";
}

const READING_MODES: readonly ReadingMode[] = ["always", "after", "never"];
const isReadingMode = (v: unknown): v is ReadingMode => READING_MODES.includes(v as ReadingMode);

const PREFERENCES_KEY = "calcul-colonnes.vocab";
const SIZES = [15, 30, 50];

function loadPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? "{}") as Partial<Preferences>;
    return {
      mode: saved.mode === "choice" || saved.mode === "written" ? saved.mode : "mixed",
      size: SIZES.includes(saved.size as number) ? (saved.size as number) : SIZES[0]!,
      open: typeof saved.open === "number" ? saved.open : null,
      order: Object.fromEntries(
        Object.entries(typeof saved.order === "object" && saved.order ? saved.order : {}).filter(
          ([, v]) => v === "book" || v === "random",
        ),
      ) as Preferences["order"],
      ...(isReadingMode(saved.romajiAll) ? { romajiAll: saved.romajiAll } : {}),
      romaji: Object.fromEntries(
        Object.entries(typeof saved.romaji === "object" && saved.romaji ? saved.romaji : {}).filter(([, v]) => isReadingMode(v)),
      ) as Preferences["romaji"],
      pictures: Object.fromEntries(
        Object.entries(typeof saved.pictures === "object" && saved.pictures ? saved.pictures : {}).filter(
          ([, v]) => v === "with" || v === "alone",
        ),
      ) as Preferences["pictures"],
      shelves: Object.fromEntries(
        Object.entries(typeof saved.shelves === "object" && saved.shelves ? saved.shelves : {}).map(([lang, v]) => {
          const raw = (v ?? {}) as Partial<ShelfPreferences>;
          return [lang, {
            off: Array.isArray(raw.off) ? raw.off.filter((id): id is number => typeof id === "number") : [],
            apart: raw.apart === true,
            ...(raw.order === "book" || raw.order === "random" ? { order: raw.order } : {}),
          }];
        }),
      ),
    };
  } catch {
    return { mode: "mixed", size: SIZES[0]!, open: null, order: {}, romaji: {}, pictures: {}, shelves: {} };
  }
}

function savePreferences(): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // not remembered: defaults next time
  }
}

const prefs = loadPreferences();

// ---------------------------------------------------------------- session

/** What a session covers (a section, a lesson, a book, books of a shelf) and what for. */
type Target =
  | { kind: "section" | "lesson" | "all"; id: number; purpose: "learn" | "review" | "due" | "hard"; label: string }
  | { kind: "books"; ids: number[]; purpose: "learn" | "review" | "due" | "hard"; label: string };

interface Session {
  userId: number;
  /** "book:12", or "shelf:de" for a session across a shelf's books. */
  scope: string;
  target: Target;
  cards: VocabCard[];
  index: number;
  /** Cards answered wrong, asked again once at the end. */
  retried: Set<string>;
  result: (VocabAnswerResult & { given: string }) | null;
  /** The word's other side typed (its sound for its meaning…): a warning, the same card answered again. */
  warning: { other: NonNullable<VocabAnswerResult["other"]>; given: string } | null;
  right: number;
  answered: number;
  missed: Map<string, { prompt: string; expected: string; promptTex?: boolean; expectedTex?: boolean }>;
  saveFailed: boolean;
}

let session: Session | null = null;
let finished: Session | null = null;
/** The book whose statistics page is open, if any. */
let statsOf: number | null = null;
/** The lesson whose word list is open, if any (with its book). */
let wordsOf: { book: number; lesson: number } | null = null;

/** The books of one language studied, shown together (docs/vocabulary.md#shelves). */
export interface Shelf {
  lang: string;
  books: VocabBookInfo[];
}

export interface VocabContext {
  user: User;
  /** The book open; null on its shelf's page. */
  book: VocabBookInfo | null;
  /** The shelf of the book's language, when there is one (two books or more). */
  shelf: Shelf | null;
  /** Opens a book of the shelf, or its page (null). */
  openBook(id: number | null): void;
  openShelf(lang: string): void;
  rerender(): void;
}

/**
 * Shelves: the books of a language studied, when it has two or more (Collins,
 * Lernwortschatz and Nietzsche for German). The Characters book stays apart.
 */
export function shelvesOf(books: VocabBookInfo[]): Shelf[] {
  const byLang = new Map<string, VocabBookInfo[]>();
  for (const book of books) {
    if (book.kind === "characters" || book.kind === "sounds" || book.kind === "formulas") continue;
    byLang.set(book.term, [...(byLang.get(book.term) ?? []), book]);
  }
  return [...byLang].filter(([, list]) => list.length > 1).map(([lang, list]) => ({ lang, books: list }));
}

/** A shelf's preferences, created on first use. */
const shelfPrefs = (lang: string): ShelfPreferences => (prefs.shelves[lang] ??= { off: [], apart: false });

/** On the home page, a shelf's books each have their own card. */
export const shelfApart = (lang: string): boolean => prefs.shelves[lang]?.apart === true;

/** The books of the shelf in its sessions: all but those unticked (at least one). */
const shelfChosen = (shelf: Shelf): VocabBookInfo[] => shelf.books.filter((b) => !shelfPrefs(shelf.lang).off.includes(b.id));

const scopeOf = (ctx: VocabContext): string => (ctx.book ? `book:${ctx.book.id}` : `shelf:${ctx.shelf?.lang ?? ""}`);

/** Order of new words for this book: the player's choice, or the book's default. */
const newOrder = (book: VocabBookInfo): "book" | "random" =>
  prefs.order[book.id] ?? (book.order === "alphabetical" ? "random" : "book");

/** "Vocabulaire espagnol", "Vocabulaire anglais": the book's language studied; "Kanji et kana", "Lettres malayalam". */
/** A sound book's groups, said in the interface's language: a bird's song or call, a note's clef or reference. */
const SOUND_GROUPS: Record<string, "song" | "call" | "clefTreble" | "clefBass" | "afterC" | "noReference"> = {
  song: "song",
  call: "call",
  treble: "clefTreble",
  bass: "clefBass",
  reference: "afterC",
  alone: "noReference",
};

/** The bird books the fetch script makes (docs/birds.md), titled in the interface's language. */
const SOUND_BOOKS: Record<string, "birdsEurope" | "birdsMediterranean" | "birdsAlps" | "notesEar" | "notesStaff"> = {
  "notes-ear": "notesEar",
  "notes-staff": "notesStaff",
  "birds-europe": "birdsEurope",
  "birds-mediterranean": "birdsMediterranean",
  "birds-alps": "birdsAlps",
};

/** A sound book's card line: where its recordings come from. */
export const soundsCredit = (book: VocabBookInfo): string =>
  /xeno-canto/i.test(book.credit ?? "") ? vt("soundsCreditShort") : book.slug.startsWith("notes-") ? vt(book.slug === "notes-ear" ? "notesEarLine" : "notesStaffLine") : (book.credit ?? "");

export const bookTitle = (book: VocabBookInfo): string =>
  book.kind === "formulas"
    ? book.slug === "physics-formulas" ? vt("formulasTitle") : book.title
    : book.kind === "sounds"
    ? SOUND_BOOKS[book.slug] ? vt(SOUND_BOOKS[book.slug]!) : vt("soundsTitle", { name: book.title })
    : book.kind === "characters"
    ? book.term === "ja" ? vt("charactersTitle") : vt("lettersTitle", { lang: langName(book.term) })
    : vt("title", { lang: langName(book.term) });

/** "12 mots", or "12 caractères" in the Characters book. */
const countOf = (book: VocabBookInfo, count: number): string =>
  vt(book.kind === "characters" ? "characters" : book.kind === "sounds" ? "recordings" : book.kind === "formulas" ? "formulas" : "words", { count });

/** The recording of the card on screen: kept across the card's redraws, stopped when another card or page comes. */
let birdAudio: { key: string; audio: HTMLAudioElement } | null = null;
export function stopSound(): void {
  birdAudio?.audio.pause();
  birdAudio = null;
}

export async function vocabView(ctx: VocabContext): Promise<HTMLElement> {
  // Another player, another book or shelf: not the previous session.
  const other = (s: Session | null) => s && (s.userId !== ctx.user.id || s.scope !== scopeOf(ctx));
  if (other(session)) session = null;
  if (other(finished)) finished = null;
  adoptDeviceReading(ctx);
  if (session) return cardView(ctx, session);
  if (finished) return doneView(ctx, finished);
  if (!ctx.book) return shelfView(ctx);
  if (statsOf === ctx.book.id) {
    return statsView({
      user: ctx.user,
      book: ctx.book!,
      onBack: () => {
        statsOf = null;
        ctx.rerender();
      },
    });
  }
  if (wordsOf?.book === ctx.book.id) return wordsView(ctx, wordsOf.lesson);
  return homeView(ctx);
}

/** Opens a book on its statistics page (from the progress overview). */
export function showVocabStats(bookId: number): void {
  session = null;
  finished = null;
  wordsOf = null;
  statsOf = bookId;
}

/** True while a session is under way: the app must not reload under it. */
export function vocabBusy(): boolean {
  return session !== null;
}

/** Japanese rōmaji with the question, or only after the answer. */
const picturesAlone = (book: VocabBookInfo | null): boolean => book !== null && prefs.pictures[book.id] === "alone";
/** The reading in Latin letters: the player's choice for the book's course (a shelf session: the card's own book). */
export const readingMode = (user: User, book: VocabBookInfo | null | undefined): ReadingMode =>
  (book ? user.prefs?.readings?.[readingCourse(book.slug)] : undefined) ?? user.prefs?.reading ?? "always";

/** The book a card's word is from: the open one, or in a shelf session the one the server names. */
const cardBook = (ctx: VocabContext, card: VocabCard): VocabBookInfo | null =>
  ctx.book ?? ctx.shelf?.books.find((b) => b.id === card.sourceBook) ?? null;

/** Keeps the player's display choices on the server, so they follow it on every device (docs/vocabulary.md#the-reading-in-latin-letters). */
function savePrefs(user: User, change: (p: UserPrefs) => void): void {
  const next: UserPrefs = structuredClone(user.prefs ?? {});
  change(next);
  if (next.readings && Object.keys(next.readings).length === 0) delete next.readings;
  user.prefs = next;
  void store.setPrefs(user.id, next).catch(() => undefined);
}

/** A choice made on this device before 8.9 moves to the player's course, unless the course already has one. */
function adoptDeviceReading(ctx: VocabContext): void {
  const user = ctx.user;
  const books = [ctx.book, ...(ctx.shelf?.books ?? [])].filter((b): b is VocabBookInfo => b !== null);
  const moves = new Map<string, ReadingMode>();
  for (const b of books) {
    const old = prefs.romaji[b.id] ?? prefs.romajiAll;
    if (old !== undefined && user.prefs?.readings?.[readingCourse(b.slug)] === undefined && old !== "always") moves.set(readingCourse(b.slug), old);
    delete prefs.romaji[b.id];
  }
  if (!books.length) return;
  savePreferences();
  if (moves.size) savePrefs(user, (p) => {
    for (const [course, mode] of moves) (p.readings ??= {})[course] = mode;
  });
}

/** The choice of the reading on a book's page: it is the course's, for its words and its letters alike. */
function readingControl(ctx: VocabContext, book: VocabBookInfo, japanese: boolean): HTMLElement[] {
  const current = readingMode(ctx.user, book);
  const box = el("fieldset", "segmented vocab-romaji");
  box.append(el("legend", "field-label", vt(japanese ? "romajiTitle" : "transcriptionTitle")));
  for (const [value, key] of [["always", "romajiShow"], ["after", "romajiHide"], ["never", "romajiNever"]] as const) {
    const on = current === value;
    const option = button(on ? "segment on" : "segment", vt(key), () => {
      savePrefs(ctx.user, (p) => {
        (p.readings ??= {})[readingCourse(book.slug)] = value;
      });
      ctx.rerender();
    });
    option.setAttribute("aria-pressed", String(on));
    option.dataset.reading = value;
    box.append(option);
  }
  return [
    box,
    el("p", "hint left", vt(book.kind === "characters" ? "romajiCharactersHint" : japanese ? "romajiHint" : "transcriptionHint")),
    el("p", "hint left", vt(book.slug.startsWith("course-") ? "romajiCourse" : "romajiSynced")),
  ];
}

async function start(ctx: VocabContext, target: Target): Promise<void> {
  // The whole book: the server takes the book's id. A shelf: the books ticked.
  const query = target.kind === "all" && ctx.book ? { ...target, id: ctx.book.id } : target;
  const order = ctx.book ? newOrder(ctx.book) : (shelfPrefs(ctx.shelf!.lang).order ?? "random");
  const cards = await vocab.session(ctx.user.id, query, prefs.size, prefs.mode, order, currentLang());
  finished = null;
  const fresh: Session = {
    userId: ctx.user.id, scope: scopeOf(ctx), target, cards, index: 0, retried: new Set(), warning: null,
    result: null, right: 0, answered: 0, missed: new Map(), saveFailed: false,
  };
  // Nothing left to practise there: the summary says so.
  if (cards.length === 0) finished = fresh;
  else session = fresh;
  ctx.rerender();
}

// ------------------------------------------------------------ home screen

/** Lesson and section titles: in the language studied, the other below when the book has it. */
/** A formula book's lesson and section titles in the interface's language: "Motion", with "Mouvement · Movimiento". */
function localTitle<T extends { title: string; subtitle: string }>(book: VocabBookInfo, item: T): T {
  if (book.kind !== "formulas") return item;
  const [fr, es] = item.subtitle.split(" · ");
  const lang = currentLang();
  const title = lang === "fr" ? fr : lang === "es" ? es : item.title;
  return title ? { ...item, title, subtitle: "" } : item;
}

function titleBlock(title: string, subtitle: string, cls: string): HTMLElement {
  const block = el("span", cls);
  const main = el("span", `${cls}-es`, title);
  main.dir = "auto"; // Arabic titles read right to left
  block.append(main);
  if (subtitle && subtitle.toLowerCase() !== title.toLowerCase()) block.append(el("span", `${cls}-en`, subtitle));
  return block;
}

/** A thin bar: mastered, known, learning, new. */
export function statusBar(p: { new: number; learning: number; known: number; mastered: number }): HTMLElement {
  const total = p.new + p.learning + p.known + p.mastered || 1;
  const bar = el("span", "vocab-bar");
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", vt("progressLabel", p));
  for (const part of ["mastered", "known", "learning"] as const) {
    const seg = el("span", `vocab-bar-${part}`);
    seg.style.width = `${(100 * p[part]) / total}%`;
    bar.append(seg);
  }
  return bar;
}

/** "Difficult words (12)": a session of the cards missed most often, as many as a session holds. */
function hardButton(count: number, onClick: () => void): HTMLButtonElement {
  const b = button("ghost vocab-hard", vt("hardWords", { count }), onClick);
  b.title = vt("hardHint", { size: Math.min(count, prefs.size) });
  return b;
}

/** Cards per session and how questions are asked: the same for every book. */
function sessionSettings(ctx: VocabContext): HTMLElement[] {
  // Cards per session.
  const size = el("fieldset", "segmented vocab-size");
  size.append(el("legend", "field-label", vt("sizeTitle")));
  for (const value of SIZES) {
    const on = prefs.size === value;
    const option = button(on ? "segment on" : "segment", String(value), () => {
      prefs.size = value;
      savePreferences();
      ctx.rerender();
    });
    option.setAttribute("aria-pressed", String(on));
    size.append(option);
  }

  // How questions are asked.
  const how = el("fieldset", "segmented vocab-how");
  how.append(el("legend", "field-label", vt("howTitle")));
  for (const [mode, key] of [["mixed", "howMixed"], ["choice", "howChoice"], ["written", "howWritten"]] as const) {
    const on = prefs.mode === mode;
    const option = button(on ? "segment on" : "segment", vt(key), () => {
      prefs.mode = mode;
      savePreferences();
      ctx.rerender();
    });
    option.setAttribute("aria-pressed", String(on));
    how.append(option);
  }
  return [size, how, el("p", "hint left", vt("howHint"))];
}

async function homeView(ctx: VocabContext): Promise<HTMLElement> {
  const book = ctx.book!;
  const wrap = el("section", "sheet vocab-home");
  // The book is one of its language's: the way to the others, and to sessions across them.
  if (ctx.shelf) {
    const shelf = ctx.shelf;
    const link = button("ghost small vocab-shelf-link", vt("shelfLink", { lang: langName(shelf.lang), count: shelf.books.length }), () => ctx.openShelf(shelf.lang));
    wrap.append(link);
  }
  wrap.append(
    el("h1", "title", bookTitle(book)),
    el("p", "vocab-source", `${book.title} · ${countOf(book, book.entries)}`),
  );
  if (book.credit) wrap.append(el("p", "vocab-credit", book.credit));
  const statsLink = button("ghost small vocab-stats-link", vt("stats"), () => {
    statsOf = book.id;
    ctx.rerender();
  });
  wrap.append(statsLink);
  const lessons = book.lessons;
  const progress: VocabProgress = await vocab.progress(ctx.user.id);
  const mine = progress.books[book.id] ?? { due: 0, started: 0 };

  // Reviews due: the main action when there are any.
  const due = el("div", "vocab-due");
  if (mine.due > 0) {
    due.append(
      el("p", "vocab-due-count", mine.due === 1 ? vt("dueOne") : vt("dueNow", { count: mine.due })),
      button("primary", vt("reviewNow"), () =>
        void start(ctx, { kind: "all", id: 0, purpose: "due", label: vt("reviewNow") }),
      ),
    );
  } else {
    due.append(el("p", "vocab-due-count quiet", vt("nothingDue")));
  }
  // Every word started, due or not: before a test, or to go further.
  // New words from anywhere in the book: at random, or in the book's order.
  const random = newOrder(book) === "random";
  due.append(
    button(mine.due > 0 || mine.started > 0 ? "ghost" : "primary", vt(random ? "learnRandom" : "learnBook"), () =>
      void start(ctx, { kind: "all", id: 0, purpose: "learn", label: vt("allVocabulary") }),
    ),
  );
  if (mine.started > 0) {
    due.append(
      button(mine.due > 0 ? "ghost" : "primary", vt("reviewAll"), () =>
        void start(ctx, { kind: "all", id: 0, purpose: "review", label: vt("allVocabulary") }),
      ),
    );
  }
  // The difficult words: the cards per session chosen, the most missed first.
  if (mine.hard) due.append(hardButton(mine.hard, () => void start(ctx, { kind: "all", id: 0, purpose: "hard", label: vt("hardLabel") })));
  if (progress.today.answers > 0) due.append(el("p", "hint", vt("today", progress.today)));
  // Characters met in the player's words: they come first among the new ones.
  if (mine.met) due.append(el("p", "hint vocab-met-count", mine.met === 1 ? vt("metOne") : vt("metMany", { count: mine.met })));
  // The reviews and the settings: a column of their own beside the lessons on a large screen, above them on a phone.
  const side = el("div", "vocab-home-side");
  wrap.append(side);
  side.append(due);

  side.append(...sessionSettings(ctx));


  // Which new words come first.
  const order = el("fieldset", "segmented vocab-order");
  order.append(el("legend", "field-label", vt("orderTitle")));
  for (const [value, key] of [["random", "orderRandom"], ["book", "orderBook"]] as const) {
    const on = newOrder(book) === value;
    const option = button(on ? "segment on" : "segment", vt(key), () => {
      prefs.order[book.id] = value;
      savePreferences();
      ctx.rerender();
    });
    option.setAttribute("aria-pressed", String(on));
    order.append(option);
  }
  side.append(order);

  // The reading in Latin letters (rōmaji, a transliteration): with the question, once answered, or never.
  // A book of characters: its words' readings, shown under a character once answered (a kana's sound stays: it is the answer).
  if (book.readings > 0 || book.kind === "characters") side.append(...readingControl(ctx, book, book.term === "ja"));

  // Picture dictionary: the picture with its word, or alone (a diagram's part, a picture of its own).
  if (book.pictures > 0) {
    const pictures = el("fieldset", "segmented vocab-pictures");
    pictures.append(el("legend", "field-label", vt("picturesTitle")));
    for (const [value, key] of [["with", "picturesWith"], ["alone", "picturesAlone"]] as const) {
      const on = (prefs.pictures[book.id] ?? "with") === value;
      const option = button(on ? "segment on" : "segment", vt(key), () => {
        prefs.pictures[book.id] = value;
        savePreferences();
        ctx.rerender();
      });
      option.setAttribute("aria-pressed", String(on));
      pictures.append(option);
    }
    side.append(pictures, el("p", "hint left", vt("picturesHint")));
  }

  // Lessons, one open at a time.
  const list = el("div", "vocab-lessons");
  for (const lesson of lessons.map((l) => ({ ...localTitle(book, l), sections: l.sections.map((x) => localTitle(book, x)) }))) {
    const sum = { new: 0, learning: 0, known: 0, mastered: 0, due: 0 };
    for (const s of lesson.sections) {
      const p = progress.sections[s.id];
      if (p) for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += p[k];
    }
    const details = el("details", "vocab-lesson");
    details.open = prefs.open === lesson.id;
    details.addEventListener("toggle", () => {
      if (details.open) {
        prefs.open = lesson.id;
        for (const other of list.querySelectorAll<HTMLDetailsElement>("details")) if (other !== details) other.open = false;
      } else if (prefs.open === lesson.id) prefs.open = null;
      savePreferences();
    });
    const summary = el("summary", "vocab-lesson-head");
    summary.append(titleBlock(lesson.title, lesson.subtitle, "vocab-lesson-title"), statusBar(sum));
    if (sum.due > 0) summary.append(el("span", "vocab-badge", String(sum.due)));
    details.append(summary);

    const sections = el("ul", "vocab-sections");
    for (const section of lesson.sections) {
      const p = progress.sections[section.id] ?? { new: section.entries, learning: 0, known: 0, mastered: 0, due: 0, skipped: 0 };
      const item = el("li", "vocab-section");
      const text = el("div", "vocab-section-text");
      text.append(titleBlock(section.title, section.subtitle, "vocab-section-title"));
      const meta = el("span", "vocab-section-meta", countOf(book, section.entries));
      if (p.due > 0) meta.append(" · ", el("span", "vocab-section-due", vt("sectionDue", { count: p.due })));
      if (p.skipped) meta.append(" · ", el("span", "vocab-section-skipped", vt("sectionSkipped", { count: p.skipped })));
      text.append(meta, statusBar(p));
      const begun = p.learning + p.known + p.mastered > 0;
      const buttons = el("div", "vocab-section-actions");
      const go = button(begun ? "ghost small" : "primary small", vt(begun ? "continue" : "learn"), () =>
        void start(ctx, { kind: "section", id: section.id, purpose: "learn", label: section.title }),
      );
      go.setAttribute("aria-label", `${vt(begun ? "continue" : "learn")} : ${section.title}`);
      buttons.append(go);
      if (begun) {
        const again = button("ghost small", vt("review"), () =>
          void start(ctx, { kind: "section", id: section.id, purpose: "review", label: vt("reviewOf", { name: section.title }) }),
        );
        again.setAttribute("aria-label", `${vt("review")} : ${section.title}`);
        buttons.append(again);
      }
      item.append(text, buttons);
      sections.append(item);
    }
    const whole = el("div", "vocab-whole");
    const words = button("ghost small vocab-words-link", vt("wordList"), () => {
      wordsOf = { book: book.id, lesson: lesson.id };
      ctx.rerender();
    });
    words.setAttribute("aria-label", `${vt("wordList")} : ${lesson.title}`);
    whole.append(
      words,
      button("ghost small", vt("wholeLesson"), () =>
        void start(ctx, { kind: "lesson", id: lesson.id, purpose: "learn", label: lesson.title }),
      ),
    );
    if (sum.learning + sum.known + sum.mastered > 0) {
      whole.append(
        button("ghost small", vt("reviewLesson"), () =>
          void start(ctx, { kind: "lesson", id: lesson.id, purpose: "review", label: vt("reviewOf", { name: lesson.title }) }),
        ),
      );
    }
    details.append(sections, whole);
    list.append(details);
  }
  wrap.append(list);
  return wrap;
}

// ----------------------------------------------------------------- shelves

/** A shelf's page: sessions across the books ticked, and each book to open on its own. */
async function shelfView(ctx: VocabContext): Promise<HTMLElement> {
  const shelf = ctx.shelf!;
  const own = shelfPrefs(shelf.lang);
  const chosen = shelfChosen(shelf);
  const progress: VocabProgress = await vocab.progress(ctx.user.id);
  const words = shelf.books.reduce((sum, b) => sum + b.entries, 0);
  const wrap = el("section", "sheet vocab-home vocab-shelf");
  wrap.append(
    el("h1", "title", vt("title", { lang: langName(shelf.lang) })),
    el("p", "vocab-source", vt("shelfSource", { books: shelf.books.length, words: vt("words", { count: words }) })),
  );

  // Sessions across the books ticked.
  const due = chosen.reduce((sum, b) => sum + (progress.books[b.id]?.due ?? 0), 0);
  const started = chosen.reduce((sum, b) => sum + (progress.books[b.id]?.started ?? 0), 0);
  const ids = chosen.map((b) => b.id);
  const label = chosen.length === shelf.books.length ? vt("shelfAll") : chosen.map((b) => b.title).join(" · ");
  const actions = el("div", "vocab-due");
  if (chosen.length === 0) {
    actions.append(el("p", "vocab-due-count quiet", vt("shelfNone")));
  } else {
    if (due > 0) {
      actions.append(
        el("p", "vocab-due-count", due === 1 ? vt("dueOne") : vt("dueNow", { count: due })),
        button("primary", vt("reviewNow"), () => void start(ctx, { kind: "books", ids, purpose: "due", label: vt("reviewNow") })),
      );
    } else actions.append(el("p", "vocab-due-count quiet", vt("nothingDue")));
    actions.append(
      button(due > 0 || started > 0 ? "ghost" : "primary", vt("learnShelf"), () => void start(ctx, { kind: "books", ids, purpose: "learn", label })),
    );
    if (started > 0) {
      actions.append(button(due > 0 ? "ghost" : "primary", vt("reviewAll"), () => void start(ctx, { kind: "books", ids, purpose: "review", label })));
    }
    const hard = chosen.reduce((sum, b) => sum + (progress.books[b.id]?.hard ?? 0), 0);
    if (hard) actions.append(hardButton(hard, () => void start(ctx, { kind: "books", ids, purpose: "hard", label: vt("hardLabel") })));
    if (progress.today.answers > 0) actions.append(el("p", "hint", vt("today", progress.today)));
  }
  wrap.append(actions);

  // The books: ticked for the sessions above, and each opened on its own.
  const list = el("fieldset", "vocab-shelf-books");
  list.append(el("legend", "field-label", vt("shelfBooks")));
  for (const book of shelf.books) {
    const mine = progress.books[book.id] ?? { due: 0, started: 0 };
    const sum = { new: 0, learning: 0, known: 0, mastered: 0 };
    for (const lesson of book.lessons) {
      for (const section of lesson.sections) {
        const p = progress.sections[section.id];
        if (p) for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += p[k];
        else sum.new += section.entries;
      }
    }
    const row = el("div", "vocab-shelf-book");
    row.dataset.book = book.slug;
    const tick = el("label", "vocab-shelf-tick");
    const box = el("input");
    box.type = "checkbox";
    box.checked = !own.off.includes(book.id);
    box.setAttribute("aria-label", vt("shelfInclude", { title: book.title }));
    box.addEventListener("change", () => {
      own.off = box.checked ? own.off.filter((id) => id !== book.id) : [...own.off, book.id];
      savePreferences();
      ctx.rerender();
    });
    const text = el("span", "vocab-shelf-book-text");
    text.append(el("span", "vocab-shelf-book-title", book.title), el("span", "vocab-section-meta", countOf(book, book.entries)));
    if (mine.due > 0) text.append(el("span", "vocab-section-due", vt("sectionDue", { count: mine.due })));
    text.append(statusBar(sum));
    tick.append(box, text);
    const openIt = button("ghost small", vt("shelfOpen"), () => ctx.openBook(book.id));
    openIt.setAttribute("aria-label", vt("shelfOpenAria", { title: book.title }));
    row.append(tick, openIt);
    list.append(row);
  }
  wrap.append(list, el("p", "hint left", vt("shelfHint")));

  wrap.append(...sessionSettings(ctx));

  // New words: mixed across the books, or book after book.
  const order = el("fieldset", "segmented vocab-order");
  order.append(el("legend", "field-label", vt("orderTitle")));
  for (const [value, key] of [["random", "orderRandom"], ["book", "shelfOrderBook"]] as const) {
    const on = (own.order ?? "random") === value;
    const option = button(on ? "segment on" : "segment", vt(key), () => {
      own.order = value;
      savePreferences();
      ctx.rerender();
    });
    option.setAttribute("aria-pressed", String(on));
    order.append(option);
  }
  wrap.append(order);

  // The reading in Latin letters, for every book (a shelf session mixes them).
  if (shelf.books.some((b) => b.readings > 0 || b.kind === "characters")) wrap.append(el("p", "hint left vocab-romaji-shelf", vt("romajiShelfHint")));

  // The home page: one card for the shelf, or one per book.
  const home = el("fieldset", "segmented vocab-shelf-home");
  home.append(el("legend", "field-label", vt("shelfHomeTitle")));
  for (const [apart, key] of [[false, "shelfTogether"], [true, "shelfApart"]] as const) {
    const on = own.apart === apart;
    const option = button(on ? "segment on" : "segment", vt(key), () => {
      own.apart = apart;
      savePreferences();
      ctx.rerender();
    });
    option.setAttribute("aria-pressed", String(on));
    home.append(option);
  }
  wrap.append(home, el("p", "hint left", vt("shelfHomeHint", { lang: langName(shelf.lang) })));
  return wrap;
}

// ------------------------------------------------------------ word lists

const WORD_STATUS: Record<VocabWord["status"], VocabKey> = { new: "wordNew", learning: "wordLearning", known: "wordKnown", mastered: "wordMastered" };

/** One word of the list: the word, how it reads, what it means, how far it is learnt, and skip or put back. */
function wordRow(ctx: VocabContext, word: VocabWord): HTMLElement {
  const row = el("li", `vocab-word is-${word.status}${word.skipped ? " is-skipped" : ""}`);
  row.dataset.entry = String(word.id);
  const text = el("div", "vocab-word-text");
  const term = el("span", "vocab-word-term", word.term);
  if (ctx.book?.kind === "formulas") renderTex(term, word.term, false);
  term.lang = ctx.book?.term ?? "";
  term.dir = "auto";
  text.append(term);
  if (word.reading && readingMode(ctx.user, ctx.book) !== "never") text.append(el("span", "vocab-word-reading", word.reading));
  const meaning = el("span", "vocab-word-meaning", word.meaning);
  meaning.dir = "auto";
  text.append(meaning);
  const side = el("div", "vocab-word-side");
  const badge = el("span", `vocab-word-status is-${word.skipped ? "skipped" : word.status}`, vt(word.skipped ? "wordSkipped" : WORD_STATUS[word.status]));
  const toggle = button(`ghost small vocab-skip${word.skipped ? " on" : ""}`, vt(word.skipped ? "unskip" : "skip"), async () => {
    const next = !word.skipped;
    toggle.disabled = true;
    try {
      await vocab.setSkipped(ctx.user.id, word.id, next);
      word.skipped = next;
      // In place: the list keeps its scroll and the focus stays on the button.
      const fresh = wordRow(ctx, word);
      row.replaceWith(fresh);
      fresh.querySelector<HTMLButtonElement>(".vocab-skip")?.focus();
    } catch (error) {
      if (error instanceof SignedOutError) throw error;
      toggle.disabled = false;
      row.querySelector(".vocab-skip-failed")?.remove();
      row.append(el("p", "vocab-skip-failed", vt("skipFailed")));
    }
  });
  toggle.setAttribute("aria-pressed", String(word.skipped));
  toggle.setAttribute("aria-label", vt(word.skipped ? "unskipAria" : "skipAria", { term: word.term }));
  side.append(badge, toggle);
  row.append(text, side);
  return row;
}

async function wordsView(ctx: VocabContext, lessonId: number): Promise<HTMLElement> {
  const book = ctx.book!;
  const raw = await vocab.lessonWords(ctx.user.id, lessonId, currentLang());
  const data = { ...raw, lesson: localTitle(book, raw.lesson), sections: raw.sections.map((x) => localTitle(book, x)) };
  const wrap = el("section", "sheet vocab-words-page");
  const back = (): void => {
    wordsOf = null;
    ctx.rerender();
  };
  wrap.append(button("ghost small vocab-back", vt("backToBook", { title: bookTitle(book) }), back));
  wrap.append(el("h1", "title", vt("wordsTitle")), titleBlock(data.lesson.title, data.lesson.subtitle, "vocab-lesson-title"));
  wrap.append(el("p", "hint left", vt("skipHint")));
  for (const section of data.sections) {
    const block = el("div", "vocab-words-section");
    const head = el("h2", "vocab-words-section-title");
    head.append(titleBlock(section.title, section.subtitle, "vocab-section-title"));
    block.append(head);
    // A whole section at once: homework covers some sections, not others.
    const all = section.words.length > 0 && section.words.every((w) => w.skipped);
    const bulk = button(`ghost small vocab-skip-section${all ? " on" : ""}`, vt(all ? "unskipSection" : "skipSection"), async () => {
      bulk.disabled = true;
      try {
        await vocab.setSkippedMany(ctx.user.id, section.words.map((w) => w.id), !all);
        ctx.rerender();
      } catch (error) {
        if (error instanceof SignedOutError) throw error;
        bulk.disabled = false;
        block.querySelector(".vocab-skip-failed")?.remove();
        bulk.after(el("p", "vocab-skip-failed", vt("skipFailed")));
      }
    });
    bulk.setAttribute("aria-label", vt(all ? "unskipSectionAria" : "skipSectionAria", { name: section.title }));
    block.append(bulk);
    const list = el("ul", "vocab-words");
    list.append(...section.words.map((w) => wordRow(ctx, w)));
    block.append(list);
    wrap.append(block);
  }
  wrap.append(button("primary", vt("backToBook", { title: bookTitle(book) }), back));
  return wrap;
}

// ------------------------------------------------------------------ cards

/** A phone or tablet: its keyboard opens only for a focus given by a tap. */
const touchScreen = (): boolean => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches;

/** The view is built before it is placed in the page: focus on the next frame. */
const afterRender = (fn: () => void): void => void requestAnimationFrame(fn);

/** The card on screen and its keyboard handler (one card at a time). */
let currentCard: { wrap: HTMLElement; keys: (event: KeyboardEvent) => void } | null = null;
let cardKeysInstalled = false;

/**
 * One document listener for the cards' keys, so a key counts whether the
 * card already has the focus, still has not (the focus moves on the next
 * frame), or the page has it. Keys typed into another field, or while the card
 * is no longer on screen, are left alone.
 */
function installCardKeys(): void {
  if (cardKeysInstalled) return;
  cardKeysInstalled = true;
  document.addEventListener("keydown", (event) => {
    const card = currentCard;
    if (!card || !card.wrap.isConnected) return;
    const target = event.target;
    const inCard = target instanceof Node && card.wrap.contains(target);
    const onPage = target === document.body || target === document.documentElement;
    if (!inCard && !onPage) return;
    card.keys(event);
  });
}

/** Letters missing from most keyboards outside the country, per language answered. */
/** Formula answers: the symbols a keyboard lacks; each is read like its LaTeX (λ as \\lambda, ² as ^2, ₀ as _0). */
const FORMULA_KEYS = ["λ", "μ", "ε", "ω", "θ", "ρ", "σ", "τ", "φ", "π", "Δ", "∂", "∇", "√", "ħ", "·", "×", "²", "³", "⁻¹", "₀"];

const LETTERS: Record<string, string[]> = {
  es: ["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"],
  de: ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"],
  fr: ["é", "è", "ê", "à", "â", "ç", "ô", "î", "û", "ù", "œ"],
  pt: ["ã", "õ", "ç", "á", "â", "à", "é", "ê", "í", "ó", "ô", "ú"],
  egy: ["ꜣ", "ꜥ", "ḥ", "ḫ", "ẖ", "š", "ḳ", "ṯ", "ḏ"],
  sux: ["ĝ", "š", "ḫ", "₂", "₃", "₄", "₅"],
  akk: ["š", "ṣ", "ṭ", "ḫ", "ā", "ē", "ī", "ū", "â", "ê", "î", "û"],
  ar: ["ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ي", "ء", "ة", "ى", "أ", "إ"],
  he: ["א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט", "י", "כ", "ך", "ל", "מ", "ם", "נ", "ן", "ס", "ע", "פ", "ף", "צ", "ץ", "ק", "ר", "ש", "ת"],
  fa: ["ا", "آ", "ب", "پ", "ت", "ث", "ج", "چ", "ح", "خ", "د", "ذ", "ر", "ز", "ژ", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ک", "گ", "ل", "م", "ن", "و", "ه", "ی"],
  grc: ["α", "β", "γ", "δ", "ε", "ζ", "η", "θ", "ι", "κ", "λ", "μ", "ν", "ξ", "ο", "π", "ρ", "σ", "ς", "τ", "υ", "φ", "χ", "ψ", "ω"],
};

function boxDots(box: number): HTMLElement {
  const dots = el("span", "vocab-box");
  dots.setAttribute("role", "img");
  dots.setAttribute("aria-label", vt("boxLabel", { box: Math.max(box, 0) }));
  for (let i = 1; i <= TOP_BOX; i++) dots.append(el("span", i <= box ? "on" : ""));
  return dots;
}

function verdictText(verdict: Verdict, expected: string): string {
  return vt(verdict as VocabKey, { expected });
}

function whenBack(result: VocabAnswerResult): string {
  const days = Math.round((result.dueAt - Date.now()) / DAY);
  if (days <= 0) return vt("backSoon");
  if (days === 1) return vt("backTomorrow");
  return vt("backIn", { days });
}

/** On'yomi (katakana) and kun'yomi (hiragana) apart: "On ニチ · ジツ  Kun ひ · か". */
export function splitReadings(readings: string): { on: string[]; kun: string[] } {
  const all = readings.split("/").map((r) => r.trim()).filter(Boolean);
  return { on: all.filter((r) => /^[ァ-ヺー]/.test(r)), kun: all.filter((r) => !/^[ァ-ヺー]/.test(r)) };
}

function kanjiFacts(meaning: string, readings: string, direction: VocabCard["direction"]): HTMLElement {
  const box = el("span", "vocab-kanji-facts");
  if (direction !== "recognise" && meaning) box.append(el("span", "vocab-kanji-meaning", meaning));
  const { on, kun } = splitReadings(readings);
  for (const [label, list] of [[vt("onyomi"), on], [vt("kunyomi"), kun]] as const) {
    if (!list.length) continue;
    const line = el("span", "vocab-kanji-readings");
    const value = el("span", "", list.join(" · "));
    value.lang = "ja";
    line.append(el("span", "vocab-kanji-label", label), value);
    box.append(line);
  }
  return box;
}

/**
 * Format 3: what the entry is and does ("sign · logogram · determinative"),
 * then its readings by language ("Sumerian an · diĝir", "Akkadian ilum").
 */
function infoFacts(info: EntryInfo): HTMLElement {
  const box = el("span", "vocab-info");
  const tags = [info.type, info.gender, ...(info.functions ?? [])].filter((t): t is string => Boolean(t));
  if (tags.length) {
    const line = el("span", "vocab-info-tags");
    for (const tag of tags) line.append(el("span", "vocab-info-tag", infoLabel(tag)));
    box.append(line);
  }
  // Forms: a noun's genitive, a verb's principal parts, any other the file gives.
  const forms: [string, string][] = [
    ...(info.genitive ? [[vt("infoGenitive"), info.genitive] as [string, string]] : []),
    ...(info.principalParts?.length ? [[vt("infoPrincipalParts"), info.principalParts.join(" · ")] as [string, string]] : []),
    ...(info.forms ?? []).map((f): [string, string] => [infoLabel(f.label), f.value]),
  ];
  for (const [name, value] of forms) {
    const line = el("span", "vocab-info-readings vocab-info-form");
    line.append(el("span", "vocab-info-label", name), el("span", "vocab-info-value", value));
    box.append(line);
  }
  const groups = new Map<string, NonNullable<EntryInfo["readings"]>>();
  for (const r of info.readings ?? []) groups.set(r.language ?? "", [...(groups.get(r.language ?? "") ?? []), r]);
  for (const [language, readings] of groups) {
    const line = el("span", "vocab-info-readings");
    line.append(el("span", "vocab-info-label", language ? readingLanguage(language) : vt("infoReadings")));
    const values = el("span", "vocab-info-values");
    readings.forEach((r, i) => {
      if (i > 0) values.append(" · ");
      const value = el("span", "vocab-info-value", r.value);
      value.lang = "und-Latn";
      values.append(value);
      if (r.note) values.append(el("span", "vocab-info-note", ` (${r.note})`));
    });
    line.append(values);
    box.append(line);
  }
  return box;
}

/** Words of the player that use this character, or a word's kanji. */
function related(title: string, items: VocabRelated[], kind: "words" | "kanji", showReading = true): HTMLElement {
  const box = el("span", `vocab-related is-${kind}`);
  box.append(el("span", "vocab-related-title", title));
  const list = el("span", "vocab-related-list");
  for (const item of items) {
    const one = el("span", item.started === false ? "vocab-related-item is-new" : "vocab-related-item");
    const term = el("span", "vocab-related-term", item.term);
    term.lang = "ja";
    one.append(term);
    // A word: its rōmaji (unless the player chose never); a kanji: no readings here, they come with its own card.
    if (kind === "words" && item.reading && showReading) one.append(el("span", "vocab-related-reading", item.reading));
    one.append(el("span", "vocab-related-meaning", item.meaning));
    list.append(one);
  }
  box.append(list);
  return box;
}

/** A picture-dictionary card's picture, with the word's number on it when it is a part of a diagram. */
function picture(card: VocabCard): HTMLElement {
  const figure = el("figure", "vocab-picture");
  const img = el("img", "vocab-picture-img");
  img.src = `/api/vocab/images/${card.image}`;
  // The word is what is asked: the picture is described by its place, not its caption.
  img.alt = card.part ? vt("pictureAltPart", { part: card.part }) : vt("pictureAlt");
  img.decoding = "async";
  img.addEventListener("error", () => figure.remove());
  figure.append(img);
  if (card.part) figure.append(el("figcaption", "vocab-picture-part", vt("picturePart", { part: card.part })));
  return figure;
}

function cardView(ctx: VocabContext, s: Session): HTMLElement {
  const card = s.cards[s.index]!;
  const wrap = el("section", "sheet vocab-card");
  wrap.tabIndex = -1;

  const head = el("div", "quiz-head");
  head.append(
    el("span", "quiz-count", vt("progress", { index: s.index + 1, total: s.cards.length })),
    el("span", "quiz-topic", s.target.label),
  );
  const bar = el("div", "progress");
  const fill = el("div", "progress-bar");
  fill.style.width = `${(100 * s.index) / s.cards.length}%`;
  bar.append(fill);
  wrap.append(head, bar);

  const recognise = card.direction === "recognise";
  // The character itself is shown (recognise, read) or chosen (recall): large.
  const glyphShown = card.script !== undefined && card.direction !== "recall";
  const glyphChosen = card.script !== undefined && card.direction === "recall";
  if (card.script) wrap.classList.add("is-characters");
  // Kana and kanji, or the letters of another script (Malayalam): "Which kana?" or "Which letter?".
  const letters = card.script !== undefined && (card.direction === "recall" ? card.answerLang : card.promptLang) !== "ja";
  const ask = card.script
    ? vt(
        card.direction === "read" ? "askReading"
          : card.direction === "recall" ? (letters ? "askLetter" : card.script === "kana" ? "askKana" : "askKanji")
          : card.script === "kana" ? "askSound" : "askMeaning",
      )
    : card.formula ? vt(recognise ? "askFormulaName" : card.formula === "constant" ? "askConstant" : "askEquation")
    : recognise ? vt("askMeaning") : card.promptLang === card.answerLang ? vt("askWord") : vt("askIn", { lang: langName(card.answerLang) });
  // Picture dictionary: the picture with the meaning asked, and after the answer
  // when the word was shown (before, it would give the meaning away). Alone, if
  // chosen and it says which word: the caption comes with the answer.
  const alone = !s.result && card.pictureAlone === true && picturesAlone(ctx.book);
  const question = el("div", "vocab-question");
  const heard = card.audio !== undefined;
  // A sound book: a bird, or a note; heard first, or (a note on the staff) heard with the answer.
  const noteBook = ctx.book?.slug.startsWith("notes-") === true;
  const seen = heard && card.image !== undefined;
  question.append(el("p", "vocab-ask", heard ? vt(noteBook ? "askNote" : "askBird") : alone ? vt("askPicture", { lang: langName(card.answerLang) }) : ask));
  if (heard && (!seen || s.result)) question.append(birdPlayer(`${s.index}:${card.entryId}`, card.audio!));
  // A note on the staff: the picture is the question (its sound comes with the answer).
  if (card.image && (!recognise || s.result || card.audio)) question.append(picture(card));
  const prompt = el("p", glyphShown ? "vocab-prompt vocab-glyph" : "vocab-prompt", card.prompt);
  prompt.lang = card.promptLang;
  prompt.dir = "auto";
  // A formula: drawn by KaTeX; asked back, the constant with a box for its value, or the equation's symbols.
  if (card.promptLang === FORMULA_LANG) {
    prompt.className = "vocab-prompt vocab-formula";
    renderTex(prompt, card.prompt, true);
  }
  // A recording: its scientific name comes with the answer (before, it would give the bird away).
  if (!alone && (!heard || s.result)) question.append(prompt);
  if (card.hint) {
    const hint = el("div", "vocab-formula-hint");
    if (card.formula === "equation") hint.append(el("span", "vocab-formula-hint-label", vt("formulaSymbols")));
    const tex = el("span", "vocab-formula-hint-tex");
    renderTex(tex, card.hint, card.formula === "constant");
    hint.append(tex);
    question.append(hint);
  }
  // The reading: with the question, once answered, or never, as the player chose.
  const reads = readingMode(ctx.user, cardBook(ctx, card));
  const showReading = reads === "always" || (reads === "after" && s.result !== null);
  if (card.promptReading && showReading) {
    const reading = el("p", "vocab-reading", card.promptReading);
    reading.lang = `${card.promptLang}-Latn`;
    question.append(reading);
  }
  const notes = el("p", "vocab-notes");
  if (card.feminine) notes.append(el("span", "vocab-fem", `f · ${vt("feminine")}`));
  if (card.met && !s.result) notes.append(el("span", "vocab-met", vt("metBadge")));
  if (card.group) notes.append(el("span", "vocab-group", heard && card.group in SOUND_GROUPS ? vt(SOUND_GROUPS[card.group]!) : card.group));
  // A shelf session: the book the word comes from.
  if (card.source) notes.append(el("span", "vocab-source-tag", card.source));
  notes.append(boxDots(s.result ? s.result.box : card.box));
  question.append(notes);
  wrap.append(question);

  const feedback = el("p", "vocab-feedback");
  feedback.setAttribute("role", "status");
  const answerLang = card.answerLang;

  const submit = async (given: string): Promise<void> => {
    if (s.result) return;
    // The server grades (shared/vocab/grade.ts) and moves the card between boxes.
    try {
      const result = await vocab.answer({
        userId: s.userId, entryId: card.entryId, direction: card.direction, mode: card.mode, given, lang: currentLang(),
      });
      // Not the side asked: no mistake, the card stays open.
      if (result.verdict === "other" && result.other) {
        s.warning = { other: result.other, given };
        ctx.rerender();
        return;
      }
      s.warning = null;
      s.result = { ...result, given };
      s.answered++;
      if (result.correct) s.right++;
      else {
        const key = `${card.entryId}:${card.direction}`;
        s.missed.set(key, {
          prompt: card.prompt,
          expected: card.direction === "recall" && result.reading && reads !== "never" ? `${result.expected} (${result.reading})` : result.expected,
          promptTex: card.promptLang === FORMULA_LANG,
          expectedTex: card.answerLang === FORMULA_LANG,
        });
        // Asked again at the end, once: the box has gone back to 1.
        if (!s.retried.has(key)) {
          s.retried.add(key);
          s.cards.push({ ...card, box: result.box });
        }
      }
    } catch (error) {
      if (error instanceof SignedOutError) {
        // The home screen's next request reports it, and the app goes back to sign-in.
        session = null;
        ctx.rerender();
        return;
      }
      s.saveFailed = true;
      feedback.className = "vocab-feedback bad";
      feedback.textContent = vt("offline");
      return;
    }
    ctx.rerender();
  };

  const advance = (): void => {
    s.result = null;
    s.warning = null;
    if (s.index + 1 >= s.cards.length) {
      finished = s;
      session = null;
    } else s.index++;
    ctx.rerender();
  };

  if (card.mode === "choice") {
    const choices = el("div", "choices");
    (card.options ?? []).forEach((option, i) => {
      const b = button(glyphChosen ? "choice is-glyph" : "choice", "", () => void submit(option));
      const text = el("span", "choice-text", option);
      if (answerLang === FORMULA_LANG) renderTex(text, option, false);
      text.lang = answerLang;
      text.dir = "auto";
      const reading = card.optionReadings?.[i];
      if (reading && showReading) {
        const r = el("span", "choice-reading", reading);
        r.lang = `${answerLang}-Latn`;
        text.append(r);
      }
      b.append(el("span", "letter", "ABCD"[i] ?? ""), text);
      if (s.result) {
        b.disabled = true;
        if (option === s.result.expected) b.classList.add("is-right");
        else if (option === s.result.given) b.classList.add("is-wrong");
      }
      choices.append(b);
    });
    wrap.append(choices);
  } else {
    const form = el("form", "vocab-write");
    const label = el("label", "field");
    label.append(
      el(
        "span",
        "field-label",
        answerLang === FORMULA_LANG ? vt(card.formula === "constant" ? "answerConstant" : "answerEquation")
          : card.direction === "read" ? vt("answerReading")
          : card.script === "kana" ? vt(card.promptLang === "ja" ? "answerSound" : "answerSoundLatin")
          : answerLang === "ja" ? vt("answerJa")
          : answerLang === "ar" ? vt("answerAr")
          : SCRIPT_LANGS.has(answerLang) ? vt("answerScript", { lang: langName(answerLang) }) : vt("answerIn", { lang: langName(answerLang) }),
      ),
    );
    const input = el("input", "vocab-input");
    input.type = "text";
    input.lang = answerLang;
    input.dir = "auto";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    if (s.result) {
      input.value = s.result.given;
      input.disabled = true;
      input.classList.add(s.result.correct ? "is-right" : "is-wrong");
    } else if (s.warning) {
      // The other side typed: kept, selected, to be replaced.
      input.value = s.warning.given;
      input.classList.add("is-other");
      afterRender(() => input.select());
    }
    label.append(input);
    form.append(label);
    // A formula typed: drawn as it is typed, so a missing brace shows before it is checked.
    if (answerLang === FORMULA_LANG) {
      const preview = el("div", "vocab-formula-preview");
      preview.setAttribute("aria-hidden", "true");
      const draw = (): void => {
        if (input.value.trim()) renderTex(preview, input.value, true);
        else preview.textContent = "";
      };
      input.addEventListener("input", draw);
      draw();
      form.append(preview);
    }
    // The language's own letters, then those of its book's answers that a keyboard lacks (ł, š, ḥ, ʿ…).
    const own = answerLang === FORMULA_LANG ? FORMULA_KEYS : (LETTERS[answerLang] ?? []);
    const letterKeys = [...own, ...(card.letters ?? []).filter((l) => !own.includes(l))];
    if (letterKeys.length && !s.result) {
      const letters = el("div", "vocab-letters");
      letters.setAttribute("aria-label", vt("accents"));
      for (const letter of letterKeys) {
        const key = button("ghost vocab-letter", letter, () => {
          const at = input.selectionStart ?? input.value.length;
          input.setRangeText(letter, at, input.selectionEnd ?? at, "end");
          input.focus();
        });
        key.type = "button";
        key.tabIndex = -1;
        letters.append(key);
      }
      form.append(letters);
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (s.result) advance();
      else if (input.value.trim()) void submit(input.value);
    });
    const check = el("button", "primary", vt("check"));
    check.type = "submit";
    if (!s.result) form.append(check);
    wrap.append(form);
    // On a computer the field takes the focus, to type at once. Not on a touch screen: iOS opens no keyboard
    // for a focus given outside a tap, and a field that already has the focus then opens none when tapped either.
    if (!s.result && !touchScreen()) afterRender(() => input.focus());
    // A field that has the focus anyway (from a key, or the system's own restore): a tap opens the keyboard.
    input.addEventListener("touchend", () => {
      if (document.activeElement === input && touchScreen()) {
        input.blur();
        input.focus();
      }
    });
  }

  if (s.warning && !s.result) {
    feedback.className = "vocab-feedback warn";
    feedback.append(el("span", "vocab-verdict", vt(s.warning.other === "sound" ? "otherSound" : s.warning.other === "language" ? "otherLanguage" : "otherMeaning", { lang: langName(answerLang) })));
  }
  if (s.result) {
    const r = s.result;
    feedback.className = `vocab-feedback ${COUNTS_AS_RIGHT.has(r.verdict) ? "good" : "bad"}`;
    const line = el("span", "vocab-verdict", r.verdict === "right" ? vt("right") : verdictText(r.verdict, r.expected));
    feedback.append(line);
    // A formula: the expected one drawn, whether the answer was right or not (another form may have been typed).
    if (answerLang === FORMULA_LANG) {
      line.textContent = r.verdict === "right" ? vt("right") : vt("formulaWrong");
      const tex = el("span", "vocab-formula-answer");
      renderTex(tex, r.expected, true);
      feedback.append(tex);
    }
    // Japanese: the word as printed and how it reads, whatever was typed.
    if (card.direction === "recall" && r.reading && reads !== "never") {
      const reading = el("span", "vocab-verdict-reading", r.verdict === "right" ? `${r.expected} · ${r.reading}` : r.reading);
      reading.lang = card.answerLang;
      reading.dir = "auto";
      feedback.append(reading);
    }
    if (r.feminine) feedback.append(el("span", "vocab-fem", ` (f)`));
    // A kanji: its meaning and readings, whichever way it was asked.
    if (r.readings) feedback.append(kanjiFacts(r.meaning ?? "", r.readings, card.direction));
    if (r.info) feedback.append(infoFacts(r.info));
    if (r.note && !card.formula) feedback.append(el("span", "vocab-note", vt(heard ? "recordingCredit" : card.script ? "exampleWords" : "example", { note: r.note })));
    // A course's letter card: the letter said, once answered (before, it would give the sound away).
    const course = /^course-(.+)-letters$/.exec(ctx.book?.slug ?? "")?.[1];
    if (course && card.script) {
      const letter = soundKey(card.promptLang === ctx.book!.term ? card.prompt : r.expected);
      const slot = el("span", "vocab-sound");
      feedback.append(slot);
      void courseSounds(course).then((sounds) => {
        const item = sounds[letter];
        if (item) slot.append(soundButton(course, letter, item));
      });
    }
    if (r.inWords?.length) feedback.append(related(vt("inYourWords"), r.inWords, "words", reads !== "never"));
    if (r.characters?.length) feedback.append(related(vt("itsKanji"), r.characters, "kanji"));
    feedback.append(el("span", "vocab-when", r.correct ? whenBack(r) : vt("again")));
  }
  wrap.append(feedback);

  const actions = el("div", "actions wrap");
  if (s.result) {
    const next = button("primary", s.index + 1 >= s.cards.length ? vt("finish") : vt("next"), advance);
    actions.append(next);
    afterRender(() => next.focus());
    // Not to be learnt (not in the homework): out of this session and the next ones.
    const skip = button("ghost small vocab-skip-card", vt("skipCard"), async () => {
      skip.disabled = true;
      try {
        await vocab.setSkipped(s.userId, card.entryId, true);
        s.cards = s.cards.filter((c, i) => i <= s.index || c.entryId !== card.entryId);
        skip.replaceWith(el("p", "hint vocab-skipped-note", vt("skipCardDone")));
      } catch (error) {
        if (error instanceof SignedOutError) throw error;
        skip.disabled = false;
        skip.after(el("p", "vocab-skip-failed", vt("skipFailed")));
      }
    });
    actions.append(skip);
  }
  actions.append(
    button("ghost small", vt("quit"), () => {
      finished = s.answered > 0 ? s : null;
      session = null;
      ctx.rerender();
    }),
  );
  wrap.append(actions);

  // Keyboard: 1–4 or A–D to choose; Enter to go on. Read at document level
  // (installCardKeys): the card takes the focus on the next frame, and a key
  // pressed before that goes to the page, not to the card.
  currentCard = { wrap, keys: (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    // R: the recording again (not while typing an answer).
    if (heard && event.key.toLowerCase() === "r" && !(event.target instanceof HTMLInputElement) && birdAudio) {
      event.preventDefault();
      birdAudio.audio.currentTime = 0;
      void birdAudio.audio.play().catch(() => {});
      return;
    }
    if (event.key === "Enter" && s.result && !(event.target instanceof HTMLButtonElement) && !(event.target instanceof HTMLInputElement)) {
      event.preventDefault();
      advance();
      return;
    }
    if (card.mode === "choice" && !s.result) {
      const key = event.key.toLowerCase();
      const pick = "1234".includes(key) ? "1234".indexOf(key) : "abcd".indexOf(key);
      const option = card.options?.[pick];
      if (pick >= 0 && option !== undefined) {
        event.preventDefault();
        void submit(option);
      }
    }
  } };
  installCardKeys();
  if (card.mode === "choice" && !s.result) afterRender(() => wrap.focus());
  return wrap;
}

/**
 * A sound card's recording: a large ▶ (again from the start) and the player's own controls. It starts by itself
 * when the card comes (the click on Next or Start allows it), and keeps playing while the card is redrawn.
 */
function birdPlayer(key: string, hash: string): HTMLElement {
  const box = el("div", "vocab-sound-player");
  let audio: HTMLAudioElement;
  if (birdAudio?.key === key) audio = birdAudio.audio;
  else {
    stopSound();
    audio = document.createElement("audio");
    audio.preload = "auto";
    audio.src = `/api/vocab/sounds/${hash}`;
    birdAudio = { key, audio };
    afterRender(() => void audio.play().catch(() => {}));
  }
  audio.controls = true;
  audio.className = "vocab-sound-audio";
  const again = button("primary vocab-sound-play", `▶\uFE0E ${vt("play")}`, () => {
    audio.currentTime = 0;
    void audio.play().catch(() => {});
  });
  again.title = vt("replay");
  box.append(again, audio);
  return box;
}

// ---------------------------------------------------------------- summary

function doneView(ctx: VocabContext, s: Session): HTMLElement {
  stopSound();
  const wrap = el("section", "sheet vocab-done");
  wrap.append(el("h1", "title", vt("doneTitle")));
  if (s.answered === 0) {
    wrap.append(el("p", "empty", vt("doneNothing")));
  } else {
    wrap.append(el("p", "big-score", vt("doneScore", { right: s.right, total: s.answered })));
    if (s.missed.size > 0) {
      wrap.append(el("h2", "subtitle", vt("doneMissed")));
      const list = el("ul", "vocab-missed");
      for (const m of s.missed.values()) {
        const item = el("li");
        const prompt = el("span", "vocab-missed-prompt", m.prompt);
        const answer = el("span", "vocab-missed-answer", m.expected);
        if (m.promptTex) renderTex(prompt, m.prompt, false);
        if (m.expectedTex) renderTex(answer, m.expected, false);
        prompt.dir = answer.dir = "auto";
        item.append(prompt, answer);
        list.append(item);
      }
      wrap.append(list);
    }
  }
  const actions = el("div", "actions wrap");
  if (s.answered > 0) actions.append(button("primary", vt("anotherSession"), () => void start(ctx, s.target)));
  actions.append(
    button(s.answered > 0 ? "ghost" : "primary", vt("backToLessons"), () => {
      finished = null;
      ctx.rerender();
    }),
  );
  wrap.append(actions);
  return wrap;
}
