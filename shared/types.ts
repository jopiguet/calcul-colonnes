/** Types shared by the browser app and the API server. */
import type { AccountType, Area } from "./access";
import type { EntryInfo } from "./vocab/format";

export type Operator = "+" | "−" | "×" | "÷";

export interface User {
  id: number;
  name: string;
  createdAt: number; // epoch milliseconds
  /** Activities hidden from the player's home page ("columns", "vocab-collins-spanish"…). */
  hidden?: string[];
  /** How the player arranged its home page (docs/home.md#arranging). */
  layout?: HomeLayout;
  /** The player's display choices, kept on the server so they follow it on every device. */
  prefs?: UserPrefs;
  /** Set when another account owns the player and shares it with this one: that account's name. */
  sharedBy?: string;
}

/** Whether a reading (romaji, transliteration) shows: always, after the answer, or never. */
export type ReadingMode = "always" | "after" | "never";

/** A player's display choices (docs/vocabulary.md#the-reading-in-latin-letters). */
export interface UserPrefs {
  /** Per course (readingCourse(): a language course's books share one key, any other book is its own). */
  readings?: Record<string, ReadingMode>;
  /** 8.9.0: one choice for every book, still the default of a course without its own until one is set. */
  reading?: ReadingMode;
}

/** The home page as a player arranged it: what is not listed keeps its place after what is. */
export interface HomeLayout {
  /** Group ids in order ("maths", "languages"…). */
  groups?: string[];
  /** Per group, its cards' activity ids in order. */
  cards?: Record<string, string[]>;
  /** Groups shown whole rather than on one line. */
  open?: string[];
  /** The welcome page (docs/home.md#welcome) answered: not shown again. */
  welcomed?: boolean;
}

/** An account a player is shared with (seen by the player's own account). */
export interface PlayerShare {
  accountId: number;
  name: string;
  email: string | null;
  since: number;
}

/**
 * What the app sends for each answered operation; the server decides if it is correct.
 * For a division, `top` is the dividend, `bottom` the divisor, `given` the quotient
 * and `givenRemainder` the remainder. It is null for the other operations.
 */
export interface NewAttempt {
  userId: number;
  maximum: number;
  operator: Operator;
  top: number;
  bottom: number;
  given: number;
  givenRemainder: number | null;
}

export interface UserStats {
  user: User;
  total: number;
  correct: number;
  todayTotal: number;
  todayCorrect: number;
  /** Multiple-choice tests: number of tests, right answers, questions. */
  quizTests: number;
  quizCorrect: number;
  quizQuestions: number;
}

/** A finished multiple-choice test. The server regenerates it from the seed and grades it. */
export interface NewQuizResult {
  userId: number;
  seed: number;
  level: string;
  topics: string[];
  count: number;
  /**
   * For each question: the option index chosen (−1 when left blank), or in a
   * typed test the text typed for a question whose answer is a number.
   */
  answers: (number | string)[];
  /** "typed" when numbers were typed where possible; "choices" when omitted. */
  mode?: "choices" | "typed";
  /** Kinds of question brought back for review (see generateQuiz). */
  focus?: string[];
  /** Physical chemistry: the question bank revision the test drew from. */
  bank?: number | null;
  /** Generator version used by the browser; must be the server's. */
  version?: number;
}

export interface SkillProgress {
  /** Kind of question, e.g. "derivatives.product". */
  skill: string;
  topic: string;
  total: number;
  correct: number;
  /** Latest answers, newest first (at most five). */
  recent: boolean[];
  lastAt: number;
  status: "review" | "learning" | "mastered";
}

export interface MistakeProgress {
  /** Mistake type, e.g. "chainRuleForgotten" (MISTAKES in shared/quiz/types.ts). */
  mistake: string;
  count: number;
  lastAt: number;
  /** Kinds of question where it was made, most recent first. */
  skills: string[];
}

export interface OperatorProgress {
  operator: Operator;
  total: number;
  correct: number;
  todayTotal: number;
  todayCorrect: number;
}

/**
 * A test taken, as stored: everything needed to rebuild it exactly (the
 * seed, the kinds brought back, the generator version and the bank revision)
 * and the answers as given (an option index, −1 blank, or the text typed).
 */
export interface PastTest {
  id: number;
  at: number;
  level: string;
  topics: string[];
  seed: number;
  count: number;
  correct: number;
  answers: (number | string)[];
  focus: string[];
  version: number;
  mode: "choices" | "typed";
  bank: number | null;
}

/** A player's statistics on one test subject (GET /api/users/:id/quiz-stats, shared/quiz/stats.ts). */
export interface QuizStats {
  totals: { tests: number; questions: number; right: number; activeDays: number; streak: number; first: number | null };
  /** The last 30 days, oldest first, in the player's time zone. */
  days: { day: string; tests: number; answers: number; right: number }[];
  /** The last tests, oldest first. */
  scores: { at: number; level: string; count: number; correct: number }[];
  /** Every topic answered, all time and the last 30 days. */
  topics: { topic: string; answers: number; right: number; recentAnswers: number; recentRight: number; last: number }[];
  /** Every level taken; best: the best score of one test, in %. */
  levels: { level: string; tests: number; questions: number; right: number; best: number }[];
}

/** The owner's dashboard for one week (GET /api/admin/metrics, shared/metrics.ts, docs/metrics.md). */
export interface Metrics {
  /** The week shown: its Monday and its Sunday (the owner's days), and the weeks there is data for, newest first. */
  week: { start: string; end: string };
  weeks: string[];
  /** Gate 1: families past their 8th week, and how many were active in it; learners measured for accuracy, and rising. */
  gate: { reached: number; active: number; measured: number; rising: number };
  use: {
    learners: number;
    activeLearners: number;
    families: number;
    activeFamilies: number;
    /** Days with at least one answer, per active learner. */
    activeDays: number | null;
    /** Active families whose account opened a progress page in the week. */
    parentViews: number;
    /** Learners created in the week, and those who answered within 24 hours. */
    newLearners: number;
    firstSession: number;
    /** Quiz flags and feedback per 1,000 answers in the week. */
    flagsPer1000: number | null;
    flags: number;
    feedback: number;
    answers: number;
    /** Accounts other than the owner's, and those that joined by invitation. */
    accounts: number;
    invited: number;
  };
  /** Families by the week of their first answer, the last 12 cohorts, newest first: share active in weeks 1, 2, 4, 8 (null: not yet). */
  cohorts: { start: string; families: number; shares: (number | null)[] }[];
  learning: {
    /** Learners with 8 weeks of answers: the median change of first-try accuracy, in points, last 4 weeks against first 4. */
    accuracy: { measured: number; rising: number; median: number | null };
    /** Vocabulary answers in the week to a card last seen 7 or more days before. */
    recall: { answers: number; right: number };
    /** Words newly known in the week, per active learner with snapshots on both sides. */
    words: { learners: number; gained: number };
    /** Column arithmetic, the last 28 days and the 28 before: answers and mistakes by operator, and the mistakes recognised. */
    arithmetic: { operator: Operator; answers: number; wrong: number; carry: number; borrow: number; remainder: number; previousAnswers: number; previousWrong: number }[];
    /** Levels passed (a first test at 80% or more) in the last 28 days, and the learners active then. */
    levels: { passed: number; learners: number };
  };
}

export interface Profile {
  user: User;
  skills: SkillProgress[];
  /** Mistakes made in tests, most frequent first. */
  mistakes: MistakeProgress[];
  operators: OperatorProgress[];
  /** Test answers since the `since` given (the start of the player's day). */
  quizToday: { answers: number; right: number };
}

// ------------------------------------------------------------- authentication

/** Who is signed in. A player session (own login of a child) is limited to that player. */
export interface AuthState {
  authenticated: boolean;
  /**
   * `owner`: the account that runs the server (the management page). `type`: family, friends or investors, and
   * `areas`, the areas of the app that type may open (docs/access.md); every area for the owner.
   */
  account?: { id: number; name: string; email: string | null; owner?: boolean; type?: AccountType; areas?: Area[] };
  player?: { id: number; name: string } | null;
  /** The guided tour was seen by this account (or, on a player's own login, this player). */
  onboarded?: boolean;
}

/** How one can sign in on this server. */
export interface AuthOptions {
  providers: { id: string; name: string }[];
  /** New accounts may be created (always true while there is no account yet). */
  registration: boolean;
  /** New accounts need an invitation from the owner. */
  invite?: boolean;
  /**
   * For the privacy page: who is responsible (name and address), where the server and database run and with which
   * providers, and whom to ask (PRIVACY_CONTROLLER, PRIVACY_HOSTING, PRIVACY_CONTACT).
   */
  controller?: string;
  hosting?: string;
  contact?: string;
  /** PUBLIC_URL: the address the app expects to be opened at. */
  publicUrl: string;
}

/** A way to sign in, attached to the account or to one of its players. */
export interface SignInMethod {
  id: number;
  type: "password" | "oauth" | "passkey" | "email_link";
  /** Provider id for "oauth" ("google", "github"…); empty otherwise. */
  provider: string;
  /** Email or username for a password, name or email at the provider. */
  label: string | null;
  /** Set for a player's own login. */
  playerId: number | null;
  createdAt: number;
  lastUsedAt: number | null;
}

// ---------------------------------------------------------------- vocabulary

/** One card of a vocabulary session (see shared/vocab/session.ts). */
export interface VocabCard {
  entryId: number;
  /** recognise: Spanish shown, meaning asked; recall: meaning shown, Spanish asked; read: a kanji shown, a reading asked. */
  direction: "recognise" | "recall" | "read";
  mode: "choice" | "written";
  /** Leitner box before this answer; 0 for a card never asked. */
  box: number;
  prompt: string;
  /** Languages of the prompt and of the answer ("es", "en"). */
  promptLang: string;
  answerLang: string;
  /** Heading inside the section ("Interior"), as a hint. */
  group?: string;
  /** Feminine noun taking "el" ("el agua"), shown with the prompt. */
  feminine?: boolean;
  /** Multiple choice only: four options, one right. */
  options?: string[];
  /** How the prompt reads (Japanese: its rōmaji), shown under it. */
  promptReading?: string;
  /** Multiple choice: how each option reads, in the order of `options` ("" when none). */
  optionReadings?: string[];
  /** Characters book: a kana ("kana") or a kanji ("kanji") card. */
  script?: "kana" | "kanji";
  /** Characters book: met in a word the player has started in another Japanese book. */
  met?: boolean;
  /** A session across a shelf's books: the title of the word's book. */
  source?: string;
  /** A session across a shelf's books: the word's book (its reading follows that book's course). */
  sourceBook?: number;
  /** Picture dictionary: the picture's hash (GET /api/vocab/images/:hash). */
  image?: string;
  /** The word's number on the picture (a labelled diagram). */
  part?: number;
  /** Recall: the picture alone says which word (the entry's own picture, or a numbered part). */
  pictureAlone?: boolean;
  /**
   * Sound book: the recording's hash (GET /api/vocab/sounds/:hash). The recording is the question: the prompt
   * (the scientific name) is shown only with the answer.
   */
  audio?: string;
  /** A typed answer: the letters its book's answers use that a usual keyboard lacks (ł, š, ḥ, ʿ…), as buttons. */
  letters?: string[];
  /** Formula book: a constant's value or an equation (docs/formulas.md). */
  formula?: "constant" | "equation";
  /** Formula book, recall: the constant with a box for its value, or the equation's symbols (LaTeX). */
  hint?: string;
}

export interface VocabSectionInfo {
  id: number;
  /** Title in the language studied; subtitle in the other, when the book has one. */
  title: string;
  subtitle: string;
  entries: number;
}

export interface VocabLessonInfo {
  id: number;
  title: string;
  subtitle: string;
  sections: VocabSectionInfo[];
}

/** A vocabulary book and its lessons. */
export interface VocabBookInfo {
  id: number;
  slug: string;
  title: string;
  kind: "translation" | "definition" | "characters" | "sounds" | "formulas";
  /** Language studied, and language of the meanings ("es", "en"). */
  term: string;
  meaning: string;
  /** "alphabetical": a word list; new words come at random by default. */
  order: "book" | "alphabetical";
  /** Where the content comes from (a licence's attribution), "" when nothing to say. */
  credit: string;
  /** From a book, or under a licence that forbids commercial use: never opened to investors (docs/access.md). */
  protected: boolean;
  entries: number;
  /** Entries with a picture (a picture dictionary), 0 for most books. */
  pictures: number;
  /** Entries with a reading in Latin letters (rōmaji, a transliteration), 0 for a book in Latin letters. */
  readings: number;
  lessons: VocabLessonInfo[];
}

/** Counts of entries by status, for one section. */
export interface VocabSectionProgress {
  new: number;
  learning: number;
  known: number;
  mastered: number;
  /** Words the player skipped: counted apart from the others. */
  skipped: number;
  /** Cards whose review is due now. */
  due: number;
}

/** A word of a lesson, as its word list shows it. */
export interface VocabWord {
  id: number;
  term: string;
  /** How it reads (rōmaji, transliteration), "" if nothing to say. */
  reading: string;
  /** In the interface's language when the book has it. */
  meaning: string;
  note: string;
  status: "new" | "learning" | "known" | "mastered";
  skipped: boolean;
}

/** A word started in a book, with where each of its cards stands (GET /api/vocab/books/:id/words). */
export interface VocabLevelWord {
  id: number;
  term: string;
  reading: string;
  meaning: string;
  status: "learning" | "known" | "mastered";
  /** The Leitner box of each card started (a kanji also has "read"). */
  boxes: Partial<Record<"recognise" | "recall" | "read", number>>;
  /** Wrong answers, all cards together. */
  wrong: number;
}

/** A lesson's words, section by section. */
export interface VocabLessonWords {
  lesson: { id: number; title: string; subtitle: string };
  sections: { id: number; title: string; subtitle: string; words: VocabWord[] }[];
}

export interface VocabProgress {
  sections: Record<number, VocabSectionProgress>;
  /**
   * Per book: cards due, entries started; for a Characters book, characters met in the player's words and not started;
   * the difficult words (answered wrong at least once), when there are any.
   */
  books: Record<number, { due: number; started: number; met?: number; hard?: number }>;
  due: number;
  /** Answers since the `since` given. */
  today: { answers: number; right: number };
}

export interface VocabAnswer {
  userId: number;
  entryId: number;
  direction: "recognise" | "recall" | "read";
  mode: "choice" | "written";
  given: string;
  /** Interface language: a meaning given in it is graded against it ("fr", "es", "en"). */
  lang?: string;
}

/** A word or a character shown with an answer, to link the books together. */
export interface VocabRelated {
  term: string;
  /** How it reads (rōmaji of a word), "" if none. */
  reading: string;
  meaning: string;
  /** A character: already started in the Characters book. */
  started?: boolean;
}

export interface VocabAnswerResult {
  /**
   * "other": a written answer that is the word's other side, not the one asked (its sound when its
   * meaning is asked, its meaning in another language, its meaning when its sound is asked). Not graded,
   * not recorded: the player is warned and answers again; `other` says what was typed, nothing else is set.
   */
  verdict: "right" | "accent" | "typo" | "article" | "wrong" | "other";
  other?: "sound" | "meaning" | "language";
  correct: boolean;
  /** The answer as printed in the book. */
  expected: string;
  feminine: boolean;
  /** How the term reads (Japanese: its rōmaji), "" when the book gives none. */
  reading: string;
  /** Example or remark from the book, if any. */
  note: string;
  box: number;
  dueAt: number;
  /** Characters book, kanji: the meaning (in the interface's language) and the readings. */
  meaning?: string;
  readings?: string;
  /** Characters book: words the player has started that use this character. */
  inWords?: VocabRelated[];
  /** Japanese word: its kanji, as the Characters book gives them. */
  characters?: VocabRelated[];
  /** Format 3: what the entry is, its readings by language, what it does in writing. */
  info?: EntryInfo;
}

/** A share of answers: how many, how many right. */
export interface VocabTally {
  answers: number;
  right: number;
}

/** A player's statistics on one book (GET /api/vocab/stats). Days are the player's local days. */
export interface VocabStats {
  /** Entries of the book, by status (both directions considered, see entryStatus). */
  words: { total: number; new: number; learning: number; known: number; mastered: number };
  /** Cards per Leitner box, per direction: index 1–6; index 0 is unused. */
  boxes: { recognise: number[]; recall: number[]; read: number[] };
  /** Every answer on this book. */
  all: VocabTally;
  /** The last 30 days, oldest first: answers, right ones, and entries seen for the first time. */
  days: { day: string; answers: number; right: number; newWords: number }[];
  /** Days in a row with at least one answer, up to today (or yesterday, if nothing yet today); and the longest. */
  streak: { current: number; best: number };
  /** Cards due: index 0 is today, overdue included; then the next 13 days. */
  forecast: number[];
  /** Over every answer: by question kind and direction; written answers by verdict. */
  byMode: { choice: VocabTally; written: VocabTally };
  byDirection: { recognise: VocabTally; recall: VocabTally; read: VocabTally };
  verdicts: { right: number; accent: number; typo: number; article: number; wrong: number };
  lessons: { id: number; title: string; total: number; new: number; learning: number; known: number; mastered: number }[];
  /** The entries most often answered wrong, at most 12. */
  hardest: { entryId: number; term: string; meaning: string; reading: string; wrong: number; answers: number; box: number }[];
}
